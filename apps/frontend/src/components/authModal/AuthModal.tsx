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
   * Step 1 of patient sign up: creates the account from the name and email on the Sign Up view (for
   * example by calling the backend, which has Cognito email a verification code). It may resolve with
   * instructions to show on Verify Email, and should reject with a user-facing message on failure.
   * Leave it out until a sign up endpoint exists; the Sign Up view then says sign up is not available.
   */
  onSignUp?: (values: SignUpValues) => Promise<string | void>;
}

/**
 * The authentication modal. One dialog that holds seven views the user moves between without leaving
 * the page: Log In, Set a New Password, Forgot Password (request a code), Forgot Password (confirm reset),
 * and the three patient sign up views: Sign Up (name and email), Verify Email (the emailed code) and
 * Choose Your Password. Log in, the first-login password challenge, password reset and the last two sign up
 * steps talk to Cognito through `auth/cognito.ts`. The first sign up step goes through `onSignUp`.
 * The chosen password only ever goes to Cognito.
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
