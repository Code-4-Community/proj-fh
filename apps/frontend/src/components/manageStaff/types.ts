/**
 * Whether a staff user is active or has only been invited.
 * Values are the text shown in the status badge.
 */
export enum StaffStatus {
  ACTIVE = 'Active',
  INVITED = 'Invited',
}

/**
 * CSS variant of the status badge, named by appearance rather than the status itself.
 */
export type StaffStatusBadgeVariant = 'filled-light' | 'outlined';

/**
 * Badge variant for each staff status.
 */
export const STAFF_STATUS_BADGE_VARIANT: Record<
  StaffStatus,
  StaffStatusBadgeVariant
> = {
  [StaffStatus.ACTIVE]: 'filled-light',
  [StaffStatus.INVITED]: 'outlined',
};

/**
 * A staff user's role. Local to this feature: the existing Status enum in
 * src/types.ts is not reused. Values match the role values in the users table.
 */
export type StaffRole = 'ADMIN' | 'COMMUNITY_STAFF';

/**
 * Label shown in the Role column for each role.
 */
export const STAFF_ROLE_LABEL: Record<StaffRole, string> = {
  ADMIN: 'Admin',
  COMMUNITY_STAFF: 'Staff',
};

/**
 * A staff user as displayed on the Manage Staff page.
 */
export interface StaffUser {
  /** Identifies this specific user. */
  id: number;
  /** First name, shown before the last name in the Name column. */
  firstName: string;
  /** Last name, shown after the first name in the Name column. */
  lastName: string;
  /** Email address, shown in the Email column. */
  email: string;
  /** Role, shown as its label in the Role column. */
  role: StaffRole;
  /** Date the user was added, shown as mm/dd/yyyy in the Date Added column. */
  dateAdded: Date;
  /** Status, shown as a badge in the Status column. */
  status: StaffStatus | null;
}

/**
 * Props for the page header.
 */
export interface ManageStaffHeaderProps {
  /** Called when the Add Staff button is clicked. */
  onAddStaffClick: () => void;
}

/**
 * Props for the search bar.
 */
export interface ManageStaffSearchBarProps {
  /** The current search text. */
  value: string;
  /** Called with the new text whenever the input changes. */
  onChange: (value: string) => void;
}

/**
 * Props for the staff table.
 */
export interface ManageStaffTableProps {
  /** Users to render, one per row, in order. */
  staffUsers: StaffUser[];
  /** Called with a user's id when their Remove button is clicked. */
  onRemoveClick: (id: number) => void;
}

/**
 * Props for a single row in the staff table.
 */
export interface ManageStaffTableRowProps {
  /** The user to render in this row. */
  staffUser: StaffUser;
  /** Called with this row's user id when its Remove button is clicked. */
  onRemoveClick: (id: number) => void;
}

/**
 * Props for the status badge.
 */
export interface ManageStaffStatusBadgeProps {
  /** The status to render. */
  status: StaffStatus;
}

// Body for POST /api/users.
export interface InviteStaffUserRequest {
  email: string;
  firstName: string;
  lastName: string;
  role: StaffRole;
}

// 201 response from POST /api/users
export interface InviteStaffUserResponse {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: StaffRole;
  createdAt: string;
  cognitoStatus: 'FORCE_CHANGE_PASSWORD';
}

// 200 response from DELETE /api/users/:id. There is no id because TypeORM clears it on removal, so callers should use the id they sent.
export interface RemoveStaffUserResponse {
  email: string;
  firstName: string;
  lastName: string;
  status: 'COMMUNITY_STAFF';
}

/**
 * Props for the add staff modal.
 */
export interface ManageStaffAddModalProps {
  /** Whether the modal is visible. The caller owns this state. */
  isOpen: boolean;
  /** Whether the invite request is in flight. Disables Send Invite to prevent double submits. */
  isSubmitting: boolean;
  /** Error from the last failed invite, shown under the fields, or null for none. */
  errorMessage: string | null;
  /** Called when the user cancels or dismisses the modal. */
  onCancel: () => void;
  /** Called with the trimmed form values when Send Invite is clicked. */
  onSendInvite: (request: InviteStaffUserRequest) => void;
}

/**
 * Props for the remove staff modal.
 */
export interface ManageStaffRemoveModalProps {
  /** Whether the modal is visible. The caller owns this state. */
  isOpen: boolean;
  /** The user whose Remove button was clicked. Admins get a notice instead of a confirm. */
  staffUser: StaffUser | null;
  /** Whether the remove request is in flight. Disables Remove to prevent double submits. */
  isSubmitting: boolean;
  /** Error from the last failed remove, shown in the modal, or null for none. */
  errorMessage: string | null;
  /** Called when the user cancels or dismisses the modal. */
  onCancel: () => void;
  /** Called when the user confirms removing a community staff user. */
  onRemove: () => void;
}

/**
 * One row from GET /api/users, as the backend sends it.
 */
export interface StaffMemberResponse {
  /** The user's database ID. */
  id: number;
  /** The user's email. */
  email: string;
  /** The user's first name. */
  firstName: string;
  /** The user's last name. */
  lastName: string;
  /** The user's role. */
  role: StaffRole;
  /** When the user was added, as an ISO timestamp. */
  createdAt: string;
  /**
   * "invited", "active", or null. Typed loosely because #126's review may
   * rename the null case; anything other than "invited" or "active" means no badge.
   */
  onboardingStage: string | null;
}

/**
 * Where the staff list request is: still loading, failed, or loaded.
 */
export type ManageStaffLoadState = 'loading' | 'error' | 'success';
