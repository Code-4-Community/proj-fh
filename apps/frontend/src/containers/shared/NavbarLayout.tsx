import { Outlet } from 'react-router-dom';
import Navbar from '@components/navbar/Navbar';
import { NavbarItem } from '@components/navbar/types';
import { useAuth } from '../../auth/AuthProvider';
import '../page.css';

/**
 * Shared layout for authenticated pages: the navbar above the matched child route.
 * The user's first and last name come from the shared authentication state.
 * Must be rendered inside a RequireStatus guard for authenticated users.
 *
 * @param items - The navbar links for this role. Each path must match a route defined in app.tsx.
 * @returns The navbar followed by the active child route.
 */
const NavbarLayout = ({ items }: { items: NavbarItem[] }) => {
  const { user } = useAuth();

  if (!user) {
    throw new Error('NavbarLayout requires an authenticated user');
  }

  return (
    <>
      <Navbar items={items} user={{ ...user, profilePath: '/profile' }} />
      <main className="page-content">
        <Outlet />
      </main>
    </>
  );
};

export default NavbarLayout;
