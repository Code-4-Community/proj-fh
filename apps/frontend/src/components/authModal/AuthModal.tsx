import { Dialog, Portal } from '@chakra-ui/react';
import AuthModalContent from './AuthModalContent';
import { AuthView, SignUpValues } from './types';
import './authModal.css';

interface AuthModalProps {
  /** Whether the modal is visible. The caller owns this state. */
  isOpen: boolean;
  /** Called when the user dismisses the modal (Escape or a backdrop click) and after a successful sign in. */
  onClose: () => void;
  /** The view to open on. Defaults to `login`. */
  initialView?: AuthView;
  /**
   * Creates the patient account from the sign up form. Leave it out until a sign up endpoint exists.
   * The sign up view then tells the user sign up is not available yet.
   */
  onSignUp?: (values: SignUpValues) => Promise<void>;
}

/**
 * The authentication modal. One dialog that holds five views the user moves between without leaving
 * the page: Log In, Set a New Password, Forgot Password (request a code), Forgot Password (confirm reset)
 * and Sign Up. Log in, the first-login password challenge and password reset talk to Cognito through
 * `auth/cognito.ts`. Sign up is validated on the client only.
 *
 * It renders through a portal, so it covers the whole page including the navbar, and unmounts its content
 * on close so reopening always starts on `initialView` with empty fields. It must be rendered inside the
 * router and `AuthProvider`, because finishing sign in navigates to the user's home page.
 *
 * @param props - The open state, close handler, optional initial view and optional sign up handler.
 * @returns The modal, or nothing while closed.
 */
const AuthModal = ({
  isOpen,
  onClose,
  initialView = 'login',
  onSignUp,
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
          <AuthModalContent
            initialView={initialView}
            onClose={onClose}
            onSignUp={onSignUp}
          />
        </Dialog.Content>
      </Dialog.Positioner>
    </Portal>
  </Dialog.Root>
);

export default AuthModal;
