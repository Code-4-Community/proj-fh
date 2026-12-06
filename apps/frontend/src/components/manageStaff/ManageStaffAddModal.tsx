import { useState } from 'react';
import { Text } from '@chakra-ui/react';
import Modal from '@components/modal/Modal';
import ModalSelectField from '@components/modal/parts/ModalSelectField';
import ModalTextField from '@components/modal/parts/ModalTextField';
import { ModalSelectOption } from '@components/modal/types';
import {
  STAFF_ROLE_LABEL,
  type ManageStaffAddModalProps,
  type StaffRole,
} from './types';

// Text shown in the stadd add modal
const ADD_STAFF_MODAL = {
  title: 'Add staff user', // TODO: Replace with variable in the future
  description: 'They get an email invitation to set up their account.', // TODO: Replace with variable in the future
  firstNameLabel: 'First Name', // TODO: Replace with variable in the future
  lastNameLabel: 'Last Name', // TODO: Replace with variable in the future
  emailLabel: 'Email', // TODO: Replace with variable in the future
  roleLabel: 'Role', // TODO: Replace with variable in the future
  placeholder: 'Enter here', // TODO: Replace with variable in the future
  rolePlaceholder: 'Select an option', // TODO: Replace with variable in the future
  cancelLabel: 'Cancel', // TODO: Replace with variable in the future
  confirmLabel: 'Send Invite', // TODO: Replace with variable in the future
};

/**
 * Role choices, defined once so the select's options keep the same
 * identity between renders.
 */
const ROLE_OPTIONS: ModalSelectOption[] = [
  { label: STAFF_ROLE_LABEL.COMMUNITY_STAFF, value: 'COMMUNITY_STAFF' },
  { label: STAFF_ROLE_LABEL.ADMIN, value: 'ADMIN' },
];

/**
 * Modal for inviting a staff or admin user by email. It owns the form fields
 * and clears them each time it opens; the caller sends the invite and passes
 * back the request state and any error. Send Invite stays disabled while a
 * field is empty or a request is in flight.
 *
 * @param props - The open state, request state, error message, and handlers.
 * @returns The add staff modal.
 */
const ManageStaffAddModal = ({
  isOpen,
  isSubmitting,
  errorMessage,
  onCancel,
  onSendInvite,
}: ManageStaffAddModalProps) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');

  // Start every open with empty fields
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setFirstName('');
      setLastName('');
      setEmail('');
      setRole('');
    }
  }

  const isIncomplete =
    firstName.trim() === '' ||
    lastName.trim() === '' ||
    email.trim() === '' ||
    role === '';

  const handleConfirm = () => {
    onSendInvite({
      email: email.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      // Safe: the select only offers StaffRole values, and confirm is disabled until one is picked.
      role: role as StaffRole,
    });
  };
  return (
    <Modal
      isOpen={isOpen}
      title={ADD_STAFF_MODAL.title}
      description={ADD_STAFF_MODAL.description}
      cancelLabel={ADD_STAFF_MODAL.cancelLabel}
      confirmLabel={ADD_STAFF_MODAL.confirmLabel}
      confirmDisabled={isIncomplete || isSubmitting}
      onConfirm={handleConfirm}
      onCancel={onCancel}
    >
      <ModalTextField
        label={ADD_STAFF_MODAL.firstNameLabel}
        value={firstName}
        placeholder={ADD_STAFF_MODAL.placeholder}
        onChange={setFirstName}
      />
      <ModalTextField
        label={ADD_STAFF_MODAL.lastNameLabel}
        value={lastName}
        placeholder={ADD_STAFF_MODAL.placeholder}
        onChange={setLastName}
      />
      <ModalTextField
        label={ADD_STAFF_MODAL.emailLabel}
        value={email}
        placeholder={ADD_STAFF_MODAL.placeholder}
        onChange={setEmail}
      />
      <ModalSelectField
        label={ADD_STAFF_MODAL.roleLabel}
        value={role}
        placeholder={ADD_STAFF_MODAL.rolePlaceholder}
        options={ROLE_OPTIONS}
        onChange={setRole}
      />
      {errorMessage && (
        <Text className="manage-staff-modal-error" role="alert">
          {errorMessage}
        </Text>
      )}
    </Modal>
  );
};

export default ManageStaffAddModal;
