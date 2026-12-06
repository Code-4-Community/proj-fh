import { Flex, Image } from '@chakra-ui/react';
import { Link } from 'react-router-dom';
import logo from '../../../assets/logo.png';

/**
 * The Fenway Health logo, optionally linking to a page.
 *
 * @param to - Optional destination for the logo.
 * @returns The logo image.
 */
const NavbarLogo = ({ to }: { to?: string }) => (
  <Flex flexShrink={0} className="navbar-logo">
    {to ? (
      <Link
        to={to}
        className="navbar-logo-link"
        aria-label="Fenway Health landing page"
      >
        <Image src={logo} alt="Fenway Health" className="navbar-logo-img" />
      </Link>
    ) : (
      <Image src={logo} alt="Fenway Health" className="navbar-logo-img" />
    )}
  </Flex>
);

export default NavbarLogo;
