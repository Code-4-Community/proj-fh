import { Category, ResourceStatus } from '../../types';
import { ReviewQueueResource } from '../reviewQueue/types';

/**
 * Where a stat card's action goes. An existing route is a link; a page that
 * doesn't exist yet gets a handler instead of an invented route.
 */
export type StatCardActionTarget =
  { kind: 'route'; path: string } | { kind: 'handler'; onClick: () => void };

/**
 * Color used by stat cards and status badges, named by appearance. Stat cards
 * ignore it when the count is 0, since zero-state cards are always gray.
 */
export type AdminHomeTone = 'orange' | 'red' | 'green' | 'neutral';

/**
 * One stat card in the row under the heading.
 */
export interface StatCardDefinition {
  /** Label shown above the count, such as "Pending review". */
  label: string;
  /** Number shown on the card. A count of 0 shows "Nothing yet" in place of the action link. */
  count: number;
  /** Color of the label and count. */
  tone: AdminHomeTone;
  /** Text of the action link, such as "Review now". */
  actionLabel: string;
  /** Where the action link goes. */
  actionTarget: StatCardActionTarget;
}

/**
 * A recently updated resource, shown as an item in the Recently updated panel.
 */
export interface RecentlyUpdatedResource {
  /** Identifies this specific resource. */
  resourceId: number;
  /** Resource name, truncated with an ellipsis if too long. */
  name: string;
  /** Date the resource was last updated, shown as "Updated Nov 4". */
  updatedAt: Date;
  /** Current status, shown as a badge. Null if the backend sent a status the frontend doesn't recognize. */
  status: ResourceStatus | null;
}

/**
 * CSS variant of a quick action button, named by appearance rather than purpose.
 */
export type QuickActionVariant = 'filled' | 'outlined';

/**
 * One button in the Quick actions panel or the empty-state card.
 */
export interface QuickAction {
  /** Button text. */
  label: string;
  /** Visual style of the button. */
  variant: QuickActionVariant;
  /** Called when the button is clicked. */
  onClick: () => void;
}

/**
 * Props for the page heading.
 */
export interface AdminHomeHeaderProps {
  /** Admin's name, shown after "Welcome back,". */
  adminName: string;
  /** Line under the heading. Differs between the filled and empty layouts. */
  subtitle: string;
}

/**
 * Props for the row of stat cards.
 */
export interface StatCardRowProps {
  /** Cards to render, in order. */
  cards: StatCardDefinition[];
}

/**
 * Props for a single stat card.
 */
export interface StatCardProps {
  /** The card to render. */
  card: StatCardDefinition;
}

/**
 * Props for the Pending submissions table. Rows use the Review Queue's row type,
 * so real data from getReviewQueueResources can be passed straight through later.
 */
export interface PendingSubmissionsTableProps {
  /** Rows to render, in order. */
  submissions: ReviewQueueResource[];
}

/**
 * Props for a single Pending submissions row.
 */
export interface PendingSubmissionRowProps {
  /** The submission to render. */
  submission: ReviewQueueResource;
}

/**
 * Props for the Quick actions panel.
 */
export interface QuickActionsPanelProps {
  /** Buttons to render, in order. */
  actions: QuickAction[];
}

/**
 * Props for a single quick action button.
 */
export interface QuickActionButtonProps {
  /** The action to render. */
  action: QuickAction;
}

/**
 * Props for the Recently updated panel.
 */
export interface RecentlyUpdatedPanelProps {
  /** Items to render, in order. */
  resources: RecentlyUpdatedResource[];
}

/**
 * Props for a single Recently updated item.
 */
export interface RecentlyUpdatedItemProps {
  /** The resource to render. */
  resource: RecentlyUpdatedResource;
}

/**
 * Props for the status badge used in the table and the Recently updated panel.
 */
export interface AdminHomeStatusBadgeProps {
  /** The status to render, or null for a status the frontend doesn't recognize. */
  status: ResourceStatus | null;
}

/**
 * Props for the card that replaces the three lower panels when there are no
 * resources and no pending submissions.
 */
export interface AdminHomeEmptyStateProps {
  /** Buttons to render under the message, in order. */
  actions: QuickAction[];
}

/**
 * Badge color for each resource status. The Review Queue's variant map is
 * grayscale, so Admin Home uses its own colors to match the design.
 */
export const STATUS_BADGE_TONE: Record<ResourceStatus, AdminHomeTone> = {
  [ResourceStatus.PENDING_REVIEW]: 'orange',
  [ResourceStatus.APPROVED_PUBLISHED]: 'green',
  [ResourceStatus.NEEDS_CHANGES]: 'red',
  [ResourceStatus.REJECTED]: 'neutral',
  [ResourceStatus.ARCHIVED]: 'neutral',
};

/**
 * Badge color for a status the frontend doesn't recognize.
 */
export const UNKNOWN_STATUS_BADGE_TONE: AdminHomeTone = 'neutral';

/**
 * Text shown in the status badge for each resource status. Shorter than the
 * enum values so the badges fit, matching the design.
 */
export const STATUS_BADGE_LABEL: Record<ResourceStatus, string> = {
  [ResourceStatus.PENDING_REVIEW]: 'Pending',
  [ResourceStatus.APPROVED_PUBLISHED]: 'Published',
  [ResourceStatus.NEEDS_CHANGES]: 'Needs Changes',
  [ResourceStatus.REJECTED]: 'Rejected',
  [ResourceStatus.ARCHIVED]: 'Archived',
};

/**
 * Text color of a category chip, named by appearance.
 */
export type CategoryChipTone = 'blue' | 'purple' | 'neutral';

/**
 * Chip color for each category. Other isn't in the design, so it stays neutral.
 */
export const CATEGORY_CHIP_TONE: Record<Category, CategoryChipTone> = {
  [Category.FOOD_ACCESS]: 'blue',
  [Category.HOUSING]: 'purple',
  [Category.OTHER]: 'neutral',
};
