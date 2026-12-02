import { useState } from 'react';
import { useFinishSignIn } from './useFinishSignIn';
import { AuthView, SignUpValues } from './types';
import ForgotPasswordConfirmView from './views/ForgotPasswordConfirmView';
import ForgotPasswordRequestView from './views/ForgotPasswordRequestView';
import LoginView from './views/LoginView';
import NewPasswordView from './views/NewPasswordView';
import SignUpPasswordView from './views/SignUpPasswordView';
import SignUpVerifyView from './views/SignUpVerifyView';
import SignUpView from './views/SignUpView';
import { VERIFY_EMAIL_INSTRUCTIONS } from './signUpSteps';

interface AuthModalContentProps {
  /** The view to show first. */
  initialView: AuthView;
  /** Closes the modal. Called once sign in has finished. */
  onClose: () => void;
  /** Creates the patient account. See `AuthModal`. */
  onSignUp?: (values: SignUpValues) => Promise<string | void>;
}

/**
 * The inside of the authentication modal: it owns which of the seven views is showing, the email
 * shared between the Log In and Forgot Password views, and what patient sign up has collected so far
 * (name and email, then the accepted verification code). It renders the active view.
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
  // Name and email from Sign Up, carried to Verify Email
  const [pendingSignUp, setPendingSignUp] = useState<SignUpValues>();
  // The code accepted on Verify Email, carried to Choose Your Password in case Cognito's challenge expires
  const [verifiedCode, setVerifiedCode] = useState<string>();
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
   * Step 1 of patient sign up: hands the name and email to `onSignUp`, then moves to Verify Email with the
   * instructions it returned (or the default ones). Left undefined while `onSignUp` is not connected, so
   * the Sign Up view can say sign up is not available.
   */
  const handleSignUp = onSignUp
    ? async (values: SignUpValues) => {
        const instructions = await onSignUp(values);
        setPendingSignUp(values);
        setVerifiedCode(undefined);
        navigateTo('signUpVerify', instructions || VERIFY_EMAIL_INSTRUCTIONS);
      }
    : undefined;

  const signUpView = (
    <SignUpView onNavigate={navigateTo} onSignUp={handleSignUp} />
  );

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
      return pendingSignUp && onSignUp ? (
        <SignUpVerifyView
          signUp={pendingSignUp}
          notice={notice}
          onNavigate={navigateTo}
          onResend={async () => {
            await onSignUp(pendingSignUp);
          }}
          onVerified={(code) => {
            setVerifiedCode(code);
            navigateTo('signUpPassword');
          }}
          onSignedIn={finishSignIn}
        />
      ) : (
        signUpView
      );
    case 'signUpPassword':
      // Only reachable after Verify Email accepted a code.
      return pendingSignUp && verifiedCode ? (
        <SignUpPasswordView
          email={pendingSignUp.email}
          code={verifiedCode}
          onSignedIn={finishSignIn}
        />
      ) : (
        signUpView
      );
    case 'signUp':
      return signUpView;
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
