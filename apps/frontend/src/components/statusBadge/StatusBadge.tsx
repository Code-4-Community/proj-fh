import { Badge } from '@chakra-ui/react';
import { StatusBadgeProps } from './types';

/**
 * A status shown as a bold badge outlined in the given tone's color. Display
 * only, not clickable. `unstyled` leaves styling to statusBadge.css, which the
 * page's container imports.
 *
 * @param props - The text to show and the tone to color it.
 * @returns The badge element.
 */
const StatusBadge = ({ label, tone }: StatusBadgeProps) => (
  <Badge unstyled className={`status-badge status-badge-${tone}`}>
    {label}
  </Badge>
);

export default StatusBadge;
