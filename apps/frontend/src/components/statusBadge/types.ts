import { ResourceStatus } from '../../types';

/**
 * Color of a status badge, named by appearance rather than the status itself.
 */
export type StatusBadgeTone = 'orange' | 'red' | 'green' | 'neutral';

/**
 * Props for the generic status badge.
 */
export interface StatusBadgeProps {
  /** Text shown in the badge. */
  label: string;
  /** Color the badge is outlined and colored in. */
  tone: StatusBadgeTone;
}

/**
 * Props for the resource status badge.
 */
export interface ResourceStatusBadgeProps {
  /** The status to render, or null for a status the frontend doesn't recognize. */
  status: ResourceStatus | null;
}

/**
 * Badge color for each resource status.
 */
export const RESOURCE_STATUS_BADGE_TONE: Record<ResourceStatus, StatusBadgeTone> = {
  [ResourceStatus.PENDING_REVIEW]: 'orange',
  [ResourceStatus.APPROVED_PUBLISHED]: 'green',
  [ResourceStatus.NEEDS_CHANGES]: 'red',
  [ResourceStatus.REJECTED]: 'neutral',
  [ResourceStatus.ARCHIVED]: 'neutral',
};

/**
 * Text shown in the badge for each resource status. Shorter than the enum
 * values so the badges fit.
 */
export const RESOURCE_STATUS_BADGE_LABEL: Record<ResourceStatus, string> = {
  [ResourceStatus.PENDING_REVIEW]: 'Pending',
  [ResourceStatus.APPROVED_PUBLISHED]: 'Published',
  [ResourceStatus.NEEDS_CHANGES]: 'Needs Changes',
  [ResourceStatus.REJECTED]: 'Rejected',
  [ResourceStatus.ARCHIVED]: 'Archived',
};

/**
 * Text shown in the badge when the backend sends a status the frontend doesn't recognize.
 */
export const UNKNOWN_STATUS_LABEL = 'Unknown';

/**
 * Badge color for a status the frontend doesn't recognize.
 */
export const UNKNOWN_STATUS_BADGE_TONE: StatusBadgeTone = 'neutral';
