import { Badge } from '@chakra-ui/react';
import { UNKNOWN_STATUS_LABEL } from '../../reviewQueue/types';
import {
  AdminHomeStatusBadgeProps,
  STATUS_BADGE_TONE,
  UNKNOWN_STATUS_BADGE_TONE,
} from '../types';

/**
 * A resource's status, shown as a badge outlined in the color mapped to that
 * status. A status the frontend doesn't recognize (null) is shown as "Unknown".
 * Display only, not clickable. `unstyled` leaves styling to adminHome.css.
 *
 * @param props - The status to display, or null for an unrecognized status.
 * @returns The badge element.
 */
const AdminHomeStatusBadge = ({ status }: AdminHomeStatusBadgeProps) => {
  const tone =
    status === null ? UNKNOWN_STATUS_BADGE_TONE : STATUS_BADGE_TONE[status];

  return (
    <Badge unstyled className={`admin-home-badge admin-home-badge-${tone}`}>
      {status ?? UNKNOWN_STATUS_LABEL}
    </Badge>
  );
};

export default AdminHomeStatusBadge;
