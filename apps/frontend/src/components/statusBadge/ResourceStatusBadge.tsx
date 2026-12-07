import StatusBadge from './StatusBadge';
import {
  RESOURCE_STATUS_BADGE_LABEL,
  RESOURCE_STATUS_BADGE_TONE,
  ResourceStatusBadgeProps,
  UNKNOWN_STATUS_BADGE_TONE,
  UNKNOWN_STATUS_LABEL,
} from './types';

/**
 * A resource's status, shown as a badge with its short label in the color
 * mapped to that status. A status the frontend doesn't recognize (null) is
 * shown as "Unknown".
 *
 * @param props - The status to display, or null for an unrecognized status.
 * @returns The badge element.
 */
const ResourceStatusBadge = ({ status }: ResourceStatusBadgeProps) => (
  <StatusBadge
    label={
      status === null ? UNKNOWN_STATUS_LABEL : RESOURCE_STATUS_BADGE_LABEL[status]
    }
    tone={
      status === null
        ? UNKNOWN_STATUS_BADGE_TONE
        : RESOURCE_STATUS_BADGE_TONE[status]
    }
  />
);

export default ResourceStatusBadge;
