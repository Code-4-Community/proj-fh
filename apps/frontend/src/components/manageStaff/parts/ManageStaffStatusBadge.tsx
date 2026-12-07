import StatusBadge from '../../statusBadge/StatusBadge';
import { ManageStaffStatusBadgeProps, STAFF_STATUS_BADGE_TONE } from '../types';

/**
 * A staff user's status, shown as the shared status badge in the color mapped to that status.
 *
 * @param props - The status to display.
 * @returns The badge element.
 */
const ManageStaffStatusBadge = ({ status }: ManageStaffStatusBadgeProps) => (
  <StatusBadge label={status} tone={STAFF_STATUS_BADGE_TONE[status]} />
);

export default ManageStaffStatusBadge;
