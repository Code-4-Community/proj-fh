import { ReactNode, useState } from 'react';
import { Outlet } from 'react-router-dom';
import AuthModal from '@components/authModal/AuthModal';
import Navbar from '@components/navbar/Navbar';
import NavbarLoginIcon from '@components/navbar/parts/NavbarLoginIcon';
import { NavbarItem } from '@components/navbar/types';
import '../page.css';

interface AnonymousLayoutProps {
  /** Page content to show below the navbar. Defaults to the matched child route when used as a layout route. */
  children?: ReactNode;
}

/**
 * Layout for public pages: the anonymous navbar (Resources and Log In, no user section)
 * above the page content. Doesn't fetch the signed-in user.
 *
 * "Log In" opens the login modal instead of navigating. Its `/login` path is only the item's key;
 * the temporary login page is still served at that route in app.tsx.
 *
 * Use it as a layout route in app.tsx, or wrap content in it directly when a page only
 * shows the navbar some of the time (e.g. Root, which skips it while checking the session).
 *
 * @param props - Optional content to render instead of the matched child route.
 * @returns The anonymous navbar followed by the page content.
 */
const AnonymousLayout = ({ children }: AnonymousLayoutProps) => {
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  // Resources path must match a route defined in app.tsx.
  const items: NavbarItem[] = [
    { label: 'Resources', path: '/public-resources' },
    {
      label: 'Log In',
      path: '/login',
      icon: <NavbarLoginIcon />,
      onClick: () => setIsLoginOpen(true),
    },
  ];

  return (
    <>
      <Navbar items={items} logoTo="/" />
      <main className="page-content">{children ?? <Outlet />}</main>
      <AuthModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
    </>
  );
};

export default AnonymousLayout;
