import { Button } from '@chakra-ui/react';
import { QuickActionButtonProps } from '../types';

/**
 * A button styled by its variant that calls its handler when clicked. Used by
 * the Quick actions panel and the empty-state card. `unstyled` leaves styling
 * to adminHome.css.
 *
 * @param props - The action to render.
 * @returns The button element.
 */
const QuickActionButton = ({ action }: QuickActionButtonProps) => {
  const { label, variant, onClick } = action;

  return (
    <Button
      unstyled
      className={`admin-home-button admin-home-button-${variant}`}
      onClick={onClick}
    >
      {label}
    </Button>
  );
};

export default QuickActionButton;
