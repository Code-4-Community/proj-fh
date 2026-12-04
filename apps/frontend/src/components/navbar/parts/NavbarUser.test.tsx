import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { useAuth } from '../../../auth/AuthProvider';
import { signOutUser } from '../../../auth/cognito';
import NavbarUser from './NavbarUser';

jest.mock('../../../auth/AuthProvider', () => ({ useAuth: jest.fn() }));
jest.mock('../../../auth/cognito', () => ({ signOutUser: jest.fn() }));

const clear = jest.fn();
const mockUseAuth = jest.mocked(useAuth);
const mockSignOut = jest.mocked(signOutUser);
const originalResizeObserver = global.ResizeObserver;

beforeAll(() => {
  global.ResizeObserver = class {
    observe =
      jest.fn<(target: Element, options?: ResizeObserverOptions) => void>();
    unobserve = jest.fn<(target: Element) => void>();
    disconnect = jest.fn<() => void>();
  };
});

afterAll(() => {
  global.ResizeObserver = originalResizeObserver;
});

const selectItem = async (item: HTMLElement) => {
  await act(async () => {
    fireEvent.pointerDown(item);
    await Promise.resolve();
  });
  await waitFor(() => expect(item.hasAttribute('data-highlighted')).toBe(true));
  await act(async () => {
    fireEvent.click(item);
    await Promise.resolve();
  });
};

const openMenu = async () => {
  await act(async () => {
    fireEvent.click(
      screen.getByRole('button', { name: 'Account menu, Sam Staff' }),
    );
    await Promise.resolve();
  });
};

const renderMenu = () =>
  render(
    <ChakraProvider value={defaultSystem}>
      <MemoryRouter initialEntries={['/resources']}>
        <Routes>
          <Route
            path="/resources"
            element={
              <NavbarUser firstName="Sam" lastName="Staff" to="/profile" />
            }
          />
          <Route path="/profile" element={<p>Profile page</p>} />
          <Route path="/" element={<p>Landing page</p>} />
        </Routes>
      </MemoryRouter>
    </ChakraProvider>,
  );

describe('NavbarUser', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseAuth.mockReturnValue({
      authState: 'authenticated',
      user: null,
      refresh: jest.fn(),
      clear,
    });
  });

  it('opens the account menu and navigates to the profile', async () => {
    renderMenu();
    await openMenu();
    await selectItem(await screen.findByRole('menuitem', { name: 'Profile' }));
    expect(await screen.findByText('Profile page')).not.toBeNull();
  });

  it('signs out, clears authentication, and returns to the landing page', async () => {
    mockSignOut.mockResolvedValue();
    renderMenu();
    await openMenu();
    await selectItem(await screen.findByRole('menuitem', { name: 'Sign out' }));

    expect(await screen.findByText('Landing page')).not.toBeNull();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('disables sign-out while a request is pending', async () => {
    let finishSignOut!: () => void;
    mockSignOut.mockReturnValue(
      new Promise<void>((resolve) => {
        finishSignOut = resolve;
      }),
    );
    renderMenu();
    await openMenu();
    await selectItem(await screen.findByRole('menuitem', { name: 'Sign out' }));
    await openMenu();
    const pendingItem = await screen.findByRole('menuitem', {
      name: 'Signing out...',
    });
    expect(pendingItem.getAttribute('aria-disabled')).toBe('true');
    expect(clear).not.toHaveBeenCalled();

    await act(async () => finishSignOut());
    expect(await screen.findByText('Landing page')).not.toBeNull();
    expect(mockSignOut).toHaveBeenCalledTimes(1);
  });

  it('reports sign-out failure without clearing authentication or navigating', async () => {
    mockSignOut.mockRejectedValue(new Error('Sign-out failed'));
    renderMenu();
    await openMenu();
    await selectItem(await screen.findByRole('menuitem', { name: 'Sign out' }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      "Couldn't sign out. Please try again.",
    );
    expect(clear).not.toHaveBeenCalled();
    expect(screen.queryByText('Landing page')).toBeNull();

    mockSignOut.mockResolvedValue();
    await openMenu();
    expect(screen.queryByRole('alert')).toBeNull();
    await waitFor(() =>
      expect(screen.getByRole('menuitem', { name: 'Sign out' })).not.toBeNull(),
    );
    await selectItem(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(await screen.findByText('Landing page')).not.toBeNull();
  });
});
