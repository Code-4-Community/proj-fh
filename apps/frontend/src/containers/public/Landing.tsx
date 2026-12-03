import { useState } from 'react';
import { Flex } from '@chakra-ui/react';
import AuthModal from '@components/authModal/AuthModal';
import Navbar from '@components/navbar/Navbar';
import NavbarLoginIcon from '@components/navbar/parts/NavbarLoginIcon';
import { NavbarItem } from '@components/navbar/types';
import LandingHero from '@components/landing/LandingHero';
import LandingFooter from '@components/landing/LandingFooter';
import AppleIcon from '@components/landing/parts/AppleIcon';
import BuildingIcon from '@components/landing/parts/BuildingIcon';
import { HeroButtonItem } from '@components/landing/types';
import { Category } from '../../types';
import heroImage from '../../assets/landing-hero.png';

// TODO: Replace with variable in the future
const HERO_HEADING = 'Find help near you';

// TODO: Replace with variable in the future
const HERO_DESCRIPTION =
  'Find food and housing support near you. Choose one below to see places that can help with free meals, shelters, rent assistance, and more.';

// TODO: Replace with variable in the future
const FOOTER_TEXT = 'Need help? Ask your Fenway health worker';

/**
 * The public landing page: the first thing a patient or visitor sees,
 * no login needed. It explains what the site is for and lets people pick
 * food or housing resources.
 *
 * This is the only place on the page with real content. Everything is hardcoded
 * for now and handed down as props, so swapping in real data later only touches this file.
 *
 * @returns The landing page.
 */
const Landing = () => {
  const [isLoginOpen, setIsLoginOpen] = useState(false);

  // TODO: Replace with variable in the future
  // "Log In" opens the login modal; its /login path is only the item's key, and the temporary login page still lives there.
  const navbarItems: NavbarItem[] = [
    { label: 'Resources', path: '/public-resources' },
    {
      label: 'Log In',
      path: '/login',
      icon: <NavbarLoginIcon />,
      onClick: () => setIsLoginOpen(true),
    },
  ];

  const handleHeroButtonClick = () => {
    // TODO: implement in the future
  };

  // TODO: Replace with variable in the future
  const heroButtons: HeroButtonItem[] = [
    {
      label: 'Food Resources',
      icon: <AppleIcon />,
      variant: 'filled-primary',
      category: Category.FOOD_ACCESS,
      onClick: handleHeroButtonClick,
    },
    {
      label: 'Housing Resources',
      icon: <BuildingIcon />,
      variant: 'filled-light',
      category: Category.HOUSING,
      onClick: handleHeroButtonClick,
    },
  ];

  return (
    <Flex direction="column" className="landing">
      <Navbar items={navbarItems} logoTo="/" />
      <LandingHero
        heading={HERO_HEADING}
        description={HERO_DESCRIPTION}
        imageSrc={heroImage}
        buttons={heroButtons}
      />
      <LandingFooter text={FOOTER_TEXT} />
      <AuthModal isOpen={isLoginOpen} onClose={() => setIsLoginOpen(false)} />
    </Flex>
  );
};

export default Landing;
