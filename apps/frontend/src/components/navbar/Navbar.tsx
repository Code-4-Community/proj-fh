import { Flex } from '@chakra-ui/react';
import NavbarLogo from './parts/NavbarLogo';
import NavbarLink from './parts/NavbarLink';
import NavbarUser from './parts/NavbarUser';
import { NavbarItem, NavbarUserInfo } from './types';
import './navbar.css';

interface NavbarProps {
  /** Links to render, in order. The navbar has no built-in items. */
  items: NavbarItem[];
  /**
   * The signed-in user, shown on the right. Leave it out for the anonymous variant
   * (logged-out pages), which has no user section and right-aligns the links.
   */
  user?: NavbarUserInfo;
  /** Optional destination for the logo. */
  logoTo?: string;
}

/**
 * Top navigation bar: logo, a list of links, and the current user.
 * Fully driven by props so pages decide what links appear.
 *
 * Two variants, chosen by whether `user` is passed:
 * - Signed in: logo, links next to the logo, user section on the right.
 * - Anonymous: logo on the left, links on the right, no user section.
 *
 * @param props - The links, optional logo destination, and signed-in user.
 * @returns The rendered navbar.
 */
const Navbar = ({ items, user, logoTo }: NavbarProps) => (
  <Flex as="nav" align="center" className="navbar" aria-label="Main">
    <NavbarLogo to={logoTo} />
    <Flex
      align="center"
      className={user ? 'navbar-links' : 'navbar-links navbar-links-end'}
    >
      {items.map((item) => (
        <NavbarLink key={item.path} {...item} />
      ))}
    </Flex>
    {user && (
      <NavbarUser
        firstName={user.firstName}
        lastName={user.lastName}
        to={user.profilePath}
      />
    )}
  </Flex>
);

export default Navbar;
