import { useState } from 'react';
import { Flex, Text } from '@chakra-ui/react';
import apiClient from '../../api/apiClient';
import ManageStaffAddModal from '../../components/manageStaff/ManageStaffAddModal';
import ManageStaffRemoveModal from '../../components/manageStaff/ManageStaffRemoveModal';
import ManageStaffTable from '../../components/manageStaff/ManageStaffTable';
import ManageStaffHeader from '../../components/manageStaff/parts/ManageStaffHeader';
import ManageStaffSearchBar from '../../components/manageStaff/parts/ManageStaffSearchBar';
import {
  StaffStatus,
  type InviteStaffUserRequest,
  type InviteStaffUserResponse,
  type StaffUser,
} from '../../components/manageStaff/types';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import '../../components/manageStaff/manageStaff.css';

/**
 * Hardcoded staff users that make the page match the design for now.
 * Their ids are negative so they can never match a real user in the
 * database: Remove deletes them from the page only, never through the API.
 * TODO: Replace with data from GET /api/users once that endpoint exists.
 */
const STAFF_USERS: StaffUser[] = [
  // TODO: Replace with variable in the future
  {
    id: -1,
    firstName: 'Maria',
    lastName: 'Santos',
    email: 'msantos@example.org',
    role: 'COMMUNITY_STAFF',
    dateAdded: new Date(2026, 8, 14),
    status: StaffStatus.ACTIVE,
  },
  // TODO: Replace with variable in the future
  {
    id: -2,
    firstName: 'James',
    lastName: 'Chen',
    email: 'jchen@example.org',
    role: 'COMMUNITY_STAFF',
    dateAdded: new Date(2026, 8, 14),
    status: StaffStatus.ACTIVE,
  },
  // TODO: Replace with variable in the future
  {
    id: -3,
    firstName: 'Aisha',
    lastName: 'Johnson',
    email: 'ajohnson@example.org',
    role: 'ADMIN',
    dateAdded: new Date(2026, 8, 2),
    status: StaffStatus.ACTIVE,
  },
  // TODO: Replace with variable in the future
  {
    id: -4,
    firstName: 'Daniel',
    lastName: 'Kim',
    email: 'dkim@example.org',
    role: 'COMMUNITY_STAFF',
    dateAdded: new Date(2026, 9, 27),
    status: StaffStatus.INVITED,
  },
  // TODO: Replace with variable in the future
  {
    id: -5,
    firstName: 'Elena',
    lastName: 'Rossi',
    email: 'erossi@example.org',
    role: 'COMMUNITY_STAFF',
    dateAdded: new Date(2026, 9, 5),
    status: StaffStatus.ACTIVE,
  },
  // TODO: Replace with variable in the future
  {
    id: -6,
    firstName: 'Marcus',
    lastName: 'Brown',
    email: 'mbrown@example.org',
    role: 'COMMUNITY_STAFF',
    dateAdded: new Date(2026, 9, 12),
    status: StaffStatus.ACTIVE,
  },
];

/** Text shown by the page outside its components. */
const MANAGE_STAFF_TEXT = {
  inviteErrorFallback: 'The invite could not be sent. Try again.', // TODO: Replace with variable in the future
  removeErrorFallback: 'The user could not be removed. Try again.', // TODO: Replace with variable in the future
};

/**
 * Builds a table row from the invite response. The response is used rather
 * than the form values because the backend trims and lowercases the email.
 *
 * @param invited - The user the backend just created.
 * @returns The new user as a table row.
 */
const toStaffUser = (invited: InviteStaffUserResponse): StaffUser => ({
  id: invited.id,
  firstName: invited.firstName,
  lastName: invited.lastName,
  email: invited.email,
  role: invited.role,
  // TODO: Replace with the user's created_at once the users table has it
  dateAdded: new Date(),
  // TODO: Remove hardcoding once Active/Invited data pulling is implemented
  status: StaffStatus.INVITED,
});

/**
 * Manage Staff page: lists staff users with their role and status, lets
 * admins search them by name or email, invite new users, and remove community
 * staff. Owns the users, the search text, both modals' state, and the API
 * calls, and passes each component only the data it renders. Cancel is
 * ignored while a request is in flight, so a cancelled modal never hides a
 * request that still completes.
 *
 * @returns The Manage Staff page.
 */
const ManageStaff = () => {
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>(STAFF_USERS);
  const [searchText, setSearchText] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [userToRemove, setUserToRemove] = useState<StaffUser | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const query = searchText.trim().toLowerCase();
  const visibleStaffUsers = staffUsers.filter(
    ({ firstName, lastName, email }) =>
      `${firstName} ${lastName}`.toLowerCase().includes(query) ||
      email.toLowerCase().includes(query),
  );

  const handleAddStaffClick = () => {
    setInviteError(null);
    setSuccessMessage(null);
    setIsAddModalOpen(true);
  };

  const handleAddCancel = () => {
    if (isInviting) return;
    setIsAddModalOpen(false);
  };

  const handleSendInvite = async (request: InviteStaffUserRequest) => {
    // Ignore clicks that land during the close animation after a success.
    if (!isAddModalOpen) return;
    setIsInviting(true);
    setInviteError(null);
    try {
      const invited = await apiClient.inviteStaffUser(request);
      setStaffUsers((current) => [...current, toStaffUser(invited)]);
      setIsAddModalOpen(false);
      // TODO: Match the Figma success state (toast or banner)
      setSuccessMessage(`Invite sent to ${invited.email}.`);
    } catch (error) {
      setInviteError(
        getApiErrorMessage(error, MANAGE_STAFF_TEXT.inviteErrorFallback),
      );
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemoveClick = (id: number) => {
    setUserToRemove(staffUsers.find((user) => user.id === id) ?? null);
    setRemoveError(null);
    setSuccessMessage(null);
    setIsRemoveModalOpen(true);
  };

  const handleRemoveCancel = () => {
    if (isRemoving) return;
    setIsRemoveModalOpen(false);
  };

  const handleRemove = async () => {
    // Ignore clicks that land during the close animation after a success.
    if (!isRemoveModalOpen) return;
    // Captured before the request so a later click can't change which row is removed.
    const target = userToRemove;
    if (!target) return;

    /** Drops the row from the page and reports success. */
    const removeRow = () => {
      setStaffUsers((current) =>
        current.filter((user) => user.id !== target.id),
      );
      setIsRemoveModalOpen(false);
      // TODO: Match the Figma success state (toast or banner)
      setSuccessMessage(`${target.firstName} ${target.lastName} was removed.`);
    };

    // TODO: Remove once rows come from GET /api/users. Placeholder rows don't exist in the database.
    if (target.id < 0) {
      removeRow();
      return;
    }

    setIsRemoving(true);
    setRemoveError(null);
    try {
      await apiClient.removeStaffUser(target.id);
      removeRow();
    } catch (error) {
      setRemoveError(
        getApiErrorMessage(error, MANAGE_STAFF_TEXT.removeErrorFallback),
      );
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <Flex direction="column" className="manage-staff">
      <ManageStaffHeader onAddStaffClick={handleAddStaffClick} />
      <Flex direction="column" className="manage-staff-content">
        {successMessage && (
          <Text className="manage-staff-message-success" role="status">
            {successMessage}
          </Text>
        )}
        <ManageStaffSearchBar value={searchText} onChange={setSearchText} />
        <ManageStaffTable
          staffUsers={visibleStaffUsers}
          onRemoveClick={handleRemoveClick}
        />
      </Flex>
      <ManageStaffAddModal
        isOpen={isAddModalOpen}
        isSubmitting={isInviting}
        errorMessage={inviteError}
        onCancel={handleAddCancel}
        onSendInvite={handleSendInvite}
      />
      <ManageStaffRemoveModal
        isOpen={isRemoveModalOpen}
        staffUser={userToRemove}
        isSubmitting={isRemoving}
        errorMessage={removeError}
        onCancel={handleRemoveCancel}
        onRemove={handleRemove}
      />
    </Flex>
  );
};

export default ManageStaff;
