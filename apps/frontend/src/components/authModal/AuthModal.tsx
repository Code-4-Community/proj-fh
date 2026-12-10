import { Dialog, Portal } from '@chakra-ui/react';
import AuthModalContent from './AuthModalContent';
import { AuthView } from './types';
import './authModal.css';

interface AuthModalProps {
  /** Whether the modal is visible. The caller owns this state. */
  isOpen: boolean;
  /** Called when the user dismisses the modal (Escape or a backdrop click) and after a successful sign in. */
  onClose: () => void;
  /** The view to open on. Defaults to `login`. */
  initialView?: AuthView;
}

/**
 * The authentication modal. One dialog that holds seven views the user moves between without leaving
 * the page: Log In, Set a New Password, Forgot Password (request a code), Forgot Password (confirm reset),
 * Sign Up, Verify Email and Choose Your Password. Log in, the first-login password challenge and password reset talk to Cognito
 * through `auth/cognito.ts`. Patient sign up goes through `auth/patientSignUp.ts`: the name and email go to
 * the backend, and the password only ever goes to Cognito.
 *
 * It renders through a portal, so it covers the whole page including the navbar, and unmounts its content
 * on close so reopening always starts on `initialView` with empty fields. It must be rendered inside the
 * router and `AuthProvider`, because finishing sign in navigates to the user's home page.
 *
 * @param props - The open state, close handler and optional initial view.
 * @returns The modal, or nothing while closed.
 */
const AuthModal = ({
  isOpen,
  onClose,
  initialView = 'login',
}: AuthModalProps) => (
  <Dialog.Root
    open={isOpen}
    placement="center"
    lazyMount
    unmountOnExit
    onOpenChange={(details) => {
      if (!details.open) onClose();
    }}
  >
    <Portal>
      <Dialog.Backdrop className="auth-backdrop" />
      <Dialog.Positioner className="auth-positioner">
        <Dialog.Content className="auth-panel">
          <AuthModalContent initialView={initialView} onClose={onClose} />
        </Dialog.Content>
      </Dialog.Positioner>
    </Portal>
  </Dialog.Root>
);

export default AuthModal;
