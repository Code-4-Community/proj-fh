import { useState } from 'react';
import { useFinishSignIn } from './useFinishSignIn';
import { AuthView, SignUpValues } from './types';
import ForgotPasswordConfirmView from './views/ForgotPasswordConfirmView';
import ForgotPasswordRequestView from './views/ForgotPasswordRequestView';
import LoginView from './views/LoginView';
import NewPasswordView from './views/NewPasswordView';
import SignUpView from './views/SignUpView';

interface AuthModalContentProps {
  /** The view to show first. */
  initialView: AuthView;
  /** Closes the modal. Called once sign in has finished. */
  onClose: () => void;
  /** Creates the patient account. See `SignUpView`. */
  onSignUp?: (values: SignUpValues) => Promise<void>;
}

/**
 * The inside of the authentication modal: it owns which of the five views is showing and the email
 * shared between the Log In and Forgot Password views, and renders the active view.
 * It lives inside the dialog, which unmounts it on close, so every open starts fresh on the initial view
 * with empty fields.
 *
 * @param props - The initial view, the close handler and the optional sign up handler.
 * @returns The active authentication view.
 */
const AuthModalContent = ({
  initialView,
  onClose,
  onSignUp,
}: AuthModalContentProps) => {
  const [view, setView] = useState<AuthView>(initialView);
  // Typed on the Log In view, reused by Forgot Password so the user does not retype it
  const [email, setEmail] = useState('');
  // One-time message for the next view, e.g. "Your password was changed."
  const [notice, setNotice] = useState<string>();
  const finishSignIn = useFinishSignIn(onClose);

  /**
   * Switches views. The notice is only shown on the view it was set for.
   * @param next The view to show.
   * @param nextNotice Optional message to show on that view.
   */
  const navigateTo = (next: AuthView, nextNotice?: string) => {
    setNotice(nextNotice);
    setView(next);
  };

  switch (view) {
    case 'newPassword':
      return (
        <NewPasswordView onNavigate={navigateTo} onSignedIn={finishSignIn} />
      );
    case 'forgotRequest':
      return (
        <ForgotPasswordRequestView
          email={email}
          onEmailChange={setEmail}
          onNavigate={navigateTo}
        />
      );
    case 'forgotConfirm':
      return (
        <ForgotPasswordConfirmView email={email} onNavigate={navigateTo} />
      );
    case 'signUp':
      return <SignUpView onNavigate={navigateTo} onSignUp={onSignUp} />;
    case 'login':
    default:
      return (
        <LoginView
          email={email}
          onEmailChange={setEmail}
          notice={notice}
          onNavigate={navigateTo}
          onNewPasswordRequired={() => navigateTo('newPassword')}
          onSignedIn={finishSignIn}
        />
      );
  }
};

export default AuthModalContent;
