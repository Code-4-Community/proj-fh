import { Text } from '@chakra-ui/react';
import Modal from '@components/modal/Modal';
import { type ManageStaffRemoveModalProps } from './types';

/** Text shown when removing a community staff user. */
const REMOVE_STAFF_MODAL = {
  title: 'Remove staff user?', // TODO: Replace with variable in the future
  description:
    'They lose access to the portal right away. Resources they submitted are kept.', // TODO: Replace with variable in the future
  cancelLabel: 'Cancel', // TODO: Replace with variable in the future
  confirmLabel: 'Remove', // TODO: Replace with variable in the future
};

/** Text shown when the clicked user is an admin, who can't be removed. */
const ADMIN_NOTICE_MODAL = {
  title: "Admins can't be removed", // TODO: Replace with variable in the future
  description: 'Admin users cannot be removed from the platform right now.', // TODO: Replace with variable in the future
  cancelLabel: 'Cancel', // TODO: Replace with variable in the future
};

/**
 * Modal shown when an admin clicks Remove on a staff row. For a community
 * staff user it asks for confirmation with a danger button; for an admin it
 * shows a Cancel-only notice, since the backend doesn't allow removing admins.
 * The caller sends the remove request and passes back its state and any error.
 *
 * @param props - The open state, the clicked user, request state, error message, and handlers.
 * @returns The remove staff modal.
 */
const ManageStaffRemoveModal = ({
  isOpen,
  staffUser,
  isSubmitting,
  errorMessage,
  onCancel,
  onRemove,
}: ManageStaffRemoveModalProps) => {
  if (staffUser?.role === 'ADMIN') {
    return (
      <Modal
        isOpen={isOpen}
        title={ADMIN_NOTICE_MODAL.title}
        description={ADMIN_NOTICE_MODAL.description}
        cancelLabel={ADMIN_NOTICE_MODAL.cancelLabel}
        onCancel={onCancel}
      />
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      title={REMOVE_STAFF_MODAL.title}
      description={REMOVE_STAFF_MODAL.description}
      cancelLabel={REMOVE_STAFF_MODAL.cancelLabel}
      confirmLabel={REMOVE_STAFF_MODAL.confirmLabel}
      confirmVariant="danger"
      confirmDisabled={isSubmitting}
      onConfirm={onRemove}
      onCancel={onCancel}
    >
      {errorMessage && (
        <Text className="manage-staff-modal-error" role="alert">
          {errorMessage}
        </Text>
      )}
    </Modal>
  );
};

export default ManageStaffRemoveModal;
