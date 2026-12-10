import { Box, Flex, Heading, Image, Text } from '@chakra-ui/react';
import HeroButton from './parts/HeroButton';
import { HeroButtonItem } from './types';
import './landing.css';

interface LandingHeroProps {
  /** The big headline, like "Find help near you". It's the page's only h1. */
  heading: string;
  /** The sentence or two under the headline. */
  description: string;
  /** The photo behind the text. It's just decoration, so screen readers skip it. */
  imageSrc: string;
  /** The buttons under the description, in order. Add an item to add a button. */
  buttons: HeroButtonItem[];
}

/**
 * The big section in the middle of the landing page: a photo with a dark tint over it,
 * and the headline, description, and category buttons on top.
 * Everything it shows comes in through props, so the page decides what it says.
 *
 * @param props - The headline, description, background photo, and buttons to show.
 * @returns The hero section.
 */
const LandingHero = ({
  heading,
  description,
  imageSrc,
  buttons,
}: LandingHeroProps) => (
  <Box as="section" flex="1" className="landing-hero">
    <Image src={imageSrc} alt="" className="landing-hero-image" />
    <Box className="landing-hero-overlay" aria-hidden="true" />
    <Flex direction="column" align="flex-start" className="landing-hero-content">
      <Heading as="h1" className="landing-hero-heading">
        {heading}
      </Heading>
      <Text className="landing-hero-description">{description}</Text>
      <Flex wrap="wrap" className="landing-hero-buttons">
        {buttons.map((button) => (
          <HeroButton key={button.category} {...button} />
        ))}
      </Flex>
    </Flex>
  </Box>
);

export default LandingHero;