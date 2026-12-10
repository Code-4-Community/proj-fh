import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import apiClient from '../../api/apiClient';
import { AuthProvider } from '../../auth/AuthProvider';
import { getIdentityAfterSignIn } from '../../auth/backendIdentity';
import { RequireStatus } from '../../auth/RequireStatus';
import { Status, User } from '../../types';
import NavbarLayout from './NavbarLayout';

jest.mock('../../api/apiClient', () => ({
  __esModule: true,
  default: { getCurrentIdentity: jest.fn() },
}));

jest.mock('../../auth/backendIdentity', () => ({
  getIdentityAfterSignIn: jest.fn(),
}));

jest.mock(
  '@components/navbar/Navbar',
  () => ({
    __esModule: true,
    default: ({
      items,
      user,
    }: {
      items: { label: string; path: string }[];
      user: { firstName: string; lastName: string; profilePath: string };
    }) => (
      <nav>
        {items.map((item) => (
          <Link key={item.path} to={item.path}>
            {item.label}
          </Link>
        ))}
        <Link to={user.profilePath}>
          {user.firstName} {user.lastName}
        </Link>
      </nav>
    ),
  }),
  { virtual: true },
);

const getCurrentIdentity = jest.mocked(apiClient.getCurrentIdentity);
const getNavbarIdentity = jest.mocked(getIdentityAfterSignIn);
const items = [{ label: 'Resources', path: '/resources' }];

describe('NavbarLayout', () => {
  beforeEach(() => {
    getCurrentIdentity.mockReset();
    getNavbarIdentity.mockReset();
  });

  it.each([Status.ADMIN, Status.COMMUNITY_STAFF])(
    'keeps the profile name when navigating between %s pages and profile',
    async (status) => {
      const user: User = {
        id: 1,
        firstName: 'Sam',
        lastName: 'Staff',
        email: 'sam@example.com',
        status,
      };
      getCurrentIdentity.mockResolvedValue(user);

      render(
        <AuthProvider>
          <MemoryRouter initialEntries={['/resources']}>
            <Routes>
              <Route element={<RequireStatus allowed={[status]} />}>
                <Route element={<NavbarLayout items={items} />}>
                  <Route path="/resources" element={<p>Resources page</p>} />
                </Route>
              </Route>
              <Route
                element={
                  <RequireStatus
                    allowed={[Status.ADMIN, Status.COMMUNITY_STAFF]}
                  />
                }
              >
                <Route element={<NavbarLayout items={items} />}>
                  <Route path="/profile" element={<p>Profile page</p>} />
                </Route>
              </Route>
            </Routes>
          </MemoryRouter>
        </AuthProvider>,
      );

      fireEvent.click(await screen.findByRole('link', { name: 'Sam Staff' }));
      expect(screen.getByText('Profile page')).not.toBeNull();
      expect(screen.getByRole('link', { name: 'Sam Staff' })).not.toBeNull();

      fireEvent.click(screen.getByRole('link', { name: 'Resources' }));
      expect(screen.getByText('Resources page')).not.toBeNull();
      expect(screen.getByRole('link', { name: 'Sam Staff' })).not.toBeNull();
      expect(getCurrentIdentity).toHaveBeenCalledTimes(1);
      expect(getNavbarIdentity).not.toHaveBeenCalled();
    },
  );
});
