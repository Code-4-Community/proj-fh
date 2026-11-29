import { useState } from 'react';
import { startPatientSignUp } from '../../auth/patientSignUp';
import { useFinishSignIn } from './useFinishSignIn';
import { AuthView, SignUpValues } from './types';
import ForgotPasswordConfirmView from './views/ForgotPasswordConfirmView';
import ForgotPasswordRequestView from './views/ForgotPasswordRequestView';
import LoginView from './views/LoginView';
import NewPasswordView from './views/NewPasswordView';
import SignUpView from './views/SignUpView';
import SignUpVerifyView from './views/SignUpVerifyView';

interface AuthModalContentProps {
  /** The view to show first. */
  initialView: AuthView;
  /** Closes the modal. Called once sign in has finished. */
  onClose: () => void;
}

/**
 * The inside of the authentication modal: it owns which of the six views is showing, the email
 * shared between the Log In and Forgot Password views, and the values carried from Sign Up to Verify Email.
 * It lives inside the dialog, which unmounts it on close, so every open starts fresh on the initial view
 * with empty fields (and any password typed on Sign Up is dropped).
 *
 * @param props - The initial view and the close handler.
 * @returns The active authentication view.
 */
const AuthModalContent = ({ initialView, onClose }: AuthModalContentProps) => {
  const [view, setView] = useState<AuthView>(initialView);
  // Typed on the Log In view, reused by Forgot Password so the user does not retype it
  const [email, setEmail] = useState('');
  // One-time message for the next view, e.g. "Your password was changed."
  const [notice, setNotice] = useState<string>();
  // Sign Up values awaiting email verification. The password stays here and only ever goes to Cognito.
  const [pendingSignUp, setPendingSignUp] = useState<SignUpValues>();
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

  /**
   * Step 1 of patient sign up: sends the name and email (not the password) to the backend, then moves to
   * Verify Email with the backend's instructions, which are the same for new and existing emails.
   * @param values The validated Sign Up values.
   */
  const handleSignUp = async (values: SignUpValues) => {
    const instructions = await startPatientSignUp({
      firstName: values.firstName,
      lastName: values.lastName,
      email: values.email,
    });
    setPendingSignUp(values);
    navigateTo('signUpVerify', instructions);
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
    case 'signUpVerify':
      // Only reachable from Sign Up; without its values there is nothing to verify.
      return pendingSignUp ? (
        <SignUpVerifyView
          signUp={pendingSignUp}
          notice={notice}
          onNavigate={navigateTo}
          onSignedIn={finishSignIn}
        />
      ) : (
        <SignUpView onNavigate={navigateTo} onSignUp={handleSignUp} />
      );
    case 'signUp':
      return <SignUpView onNavigate={navigateTo} onSignUp={handleSignUp} />;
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
