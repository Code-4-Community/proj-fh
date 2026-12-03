import { chakra } from '@chakra-ui/react';
import { HeroButtonItem } from '../types';

/**
 * One of the big buttons in the hero, like "Food Resources".
 * It doesn't know anything about food or housing; it just shows whatever
 * label, icon, and look it's handed, and tells the page which category was clicked.
 *
 * @param props - The button's label, icon, look, category, and click handler.
 * @returns The button.
 */
const HeroButton = ({
  label,
  icon,
  variant,
  category,
  onClick,
}: HeroButtonItem) => (
  <chakra.button
    type="button"
    display="inline-flex"
    alignItems="center"
    flexShrink={0}
    className={`landing-hero-button landing-hero-button-${variant}`}
    onClick={() => onClick(category)}
  >
    {icon}
    {label}
  </chakra.button>
);

export default HeroButton;