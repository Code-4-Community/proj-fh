import { useEffect, useState } from 'react';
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
  type ManageStaffLoadState,
  type StaffUser,
} from '../../components/manageStaff/types';
import { getApiErrorMessage } from '../../utils/getApiErrorMessage';
import '../../components/manageStaff/manageStaff.css';
import '../../components/statusBadge/statusBadge.css';

/** Text shown by the page outside its components. */
const MANAGE_STAFF_TEXT = {
  loadingMessage: 'Loading staff…', // TODO: Replace with variable in the future
  loadErrorMessage: "Couldn't load staff. Please try again later.", // TODO: Replace with variable in the future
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
  // createdAt arrives as an ISO string; formatDate needs a Date
  dateAdded: new Date(invited.createdAt),
  // A new invite is always on its temporary password (cognitoStatus FORCE_CHANGE_PASSWORD).
  status: StaffStatus.INVITED,
});

/**
 * Manage Staff page: loads staff users from the backend, lists them with their
 * role, date added, and status, lets admins search them by name or email,
 * invite new users, and remove community staff. Owns the loaded users, the
 * request's loading and error state, the search text, both modals' state, and
 * the API calls, and passes each component only the data it renders. Cancel is
 * ignored while a request is in flight, so a cancelled modal never hides a
 * request that still completes.
 *
 * @returns The Manage Staff page.
 */
const ManageStaff = () => {
  const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
  const [loadState, setLoadState] = useState<ManageStaffLoadState>('loading');
  const [searchText, setSearchText] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isInviting, setIsInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [isRemoveModalOpen, setIsRemoveModalOpen] = useState(false);
  const [userToRemove, setUserToRemove] = useState<StaffUser | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const MANAGE_STAFF_TEXT = {
    loadingMessage: 'Loading staff…', // TODO: Replace with variable in the future
    loadErrorMessage: "Couldn't load staff. Please try again later.", // TODO: Replace with variable in the future
    inviteSuccessPrefix: 'Invitation sent to', // TODO: Replace with variable in the future
    removeSuccessMessage: 'Staff user removed', // TODO: Replace with variable in the future
    inviteErrorFallback: 'The invite could not be sent. Try again.', // TODO: Replace with variable in the future
    removeErrorFallback: 'The user could not be removed. Try again.', // TODO: Replace with variable in the future
  };

  useEffect(() => {
    // Stops a response that arrives after the page unmounts from updating state.
    let ignore = false;
    apiClient
      .getStaffUsers()
      .then((loaded) => {
        if (ignore) return;
        setStaffUsers(loaded);
        setLoadState('success');
      })
      .catch(() => {
        if (!ignore) setLoadState('error');
      });
    return () => {
      ignore = true;
    };
  }, []);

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
      setSuccessMessage(
        `${MANAGE_STAFF_TEXT.inviteSuccessPrefix} ${invited.email}`,
      );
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
    setIsRemoving(true);
    setRemoveError(null);
    try {
      await apiClient.removeStaffUser(target.id);
      setStaffUsers((current) =>
        current.filter((user) => user.id !== target.id),
      );
      setIsRemoveModalOpen(false);
      setSuccessMessage(MANAGE_STAFF_TEXT.removeSuccessMessage);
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
      {successMessage && (
        <Text className="manage-staff-banner" role="status">
          {successMessage}
        </Text>
      )}
      <ManageStaffHeader onAddStaffClick={handleAddStaffClick} />
      <Flex direction="column" className="manage-staff-content">
        <ManageStaffSearchBar value={searchText} onChange={setSearchText} />
        {loadState === 'loading' && (
          <Text role="status" className="manage-staff-message">
            {MANAGE_STAFF_TEXT.loadingMessage}
          </Text>
        )}
        {loadState === 'error' && (
          <Text
            role="alert"
            className="manage-staff-message manage-staff-message-error"
          >
            {MANAGE_STAFF_TEXT.loadErrorMessage}
          </Text>
        )}
        {loadState === 'success' && (
          <ManageStaffTable
            staffUsers={visibleStaffUsers}
            onRemoveClick={handleRemoveClick}
          />
        )}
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
