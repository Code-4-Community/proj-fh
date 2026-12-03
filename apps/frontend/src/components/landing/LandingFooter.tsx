import { Box, Text } from '@chakra-ui/react';
import './landing.css';

interface LandingFooterProps {
  /** The line of text in the footer, like "Need help? Ask your Fenway health worker". */
  text: string;
}

/**
 * The light gray strip at the bottom of the landing page.
 * It just shows the line of text it's given.
 *
 * @param props - The text to show in the footer.
 * @returns The footer.
 */
const LandingFooter = ({ text }: LandingFooterProps) => (
  <Box as="footer" className="landing-footer">
    <Text className="landing-footer-text">{text}</Text>
  </Box>
);

export default LandingFooter;