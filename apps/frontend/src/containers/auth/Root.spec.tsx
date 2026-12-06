import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import Root from './Root';
import { getSignedInEmail, signOutUser } from '../../auth/cognito';
import { getIdentityAfterSignIn } from '../../auth/backendIdentity';
import { Status, type User } from '../../types';

/**
 * Tests for the landing page's handling of a Cognito session left over in the browser.
 * Cognito, the backend identity lookup, the router and the layout/form children are mocked.
 */

const navigate = jest.fn();
const clear = jest.fn();

jest.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
}));
jest.mock('../../auth/cognito', () => ({
  getSignedInEmail: jest.fn(),
  signOutUser: jest.fn(),
}));
jest.mock('../../auth/backendIdentity', () => ({
  getIdentityAfterSignIn: jest.fn(),
}));
jest.mock('../../auth/AuthProvider', () => ({
  useAuth: () => ({ clear }),
}));
jest.mock('@components/LoginForm', () => ({
  __esModule: true,
  default: () => <p>login form</p>,
}));
jest.mock('@components/LoadingScreen', () => ({
  __esModule: true,
  default: () => <p>loading</p>,
}));
jest.mock('@containers/shared/AnonymousLayout', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const mockEmail = jest.mocked(getSignedInEmail);
const mockSignOut = jest.mocked(signOutUser);
const mockIdentity = jest.mocked(getIdentityAfterSignIn);

describe('Root', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('shows the plain login form when nobody is signed in', async () => {
    mockEmail.mockResolvedValue(undefined);

    render(<Root />);

    await screen.findByText('login form');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('redirects a signed-in admin to the admin home', async () => {
    mockEmail.mockResolvedValue('a@x.com');
    mockIdentity.mockResolvedValue({ status: Status.ADMIN } as User);

    render(<Root />);

    await waitFor(() =>
      expect(navigate).toHaveBeenCalledWith('/home', { replace: true }),
    );
  });

  it('warns about the leftover session when the identity cannot be loaded', async () => {
    mockEmail.mockResolvedValue('a@x.com');
    mockIdentity.mockRejectedValue(new Error('Network Error'));

    render(<Root />);

    expect((await screen.findByRole('alert')).textContent).toContain(
      'still signed in',
    );
    expect(screen.getByText('login form')).toBeTruthy();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('does not warn when the failed lookup already signed the user out', async () => {
    mockEmail
      .mockResolvedValueOnce('a@x.com')
      .mockResolvedValueOnce(undefined);
    mockIdentity.mockRejectedValue(new Error('You have been signed out.'));

    render(<Root />);

    await screen.findByText('login form');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('signs out of the leftover session and hides the warning', async () => {
    mockEmail.mockResolvedValue('a@x.com');
    mockIdentity.mockRejectedValue(new Error('Network Error'));
    mockSignOut.mockResolvedValue(undefined);

    render(<Root />);
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(mockSignOut).toHaveBeenCalled();
    expect(clear).toHaveBeenCalled();
  });

  it('keeps the warning and says so when signing out fails', async () => {
    mockEmail.mockResolvedValue('a@x.com');
    mockIdentity.mockRejectedValue(new Error('Network Error'));
    mockSignOut.mockRejectedValue(new Error('nope'));

    render(<Root />);
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(await screen.findByText('Signing out failed. Please try again.')).toBeTruthy();
    expect(clear).not.toHaveBeenCalled();
  });
});
