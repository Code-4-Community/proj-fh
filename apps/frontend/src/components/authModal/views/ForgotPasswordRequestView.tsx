import { FormEvent, useState } from 'react';
import { requestPasswordReset } from '../../../auth/cognito';
import {
  getPasswordResetErrorMessage,
  isUserNotFoundError,
} from '../../../auth/passwordReset';
import AuthField from '../parts/AuthField';
import AuthFooter from '../parts/AuthFooter';
import AuthHeader from '../parts/AuthHeader';
import AuthLinkButton from '../parts/AuthLinkButton';
import AuthMessage from '../parts/AuthMessage';
import AuthSubmitButton from '../parts/AuthSubmitButton';
import { AuthViewNavigation } from '../types';
import { validateEmail } from '../validation';

interface ForgotPasswordRequestViewProps extends AuthViewNavigation {
  /** Email typed so far. Owned by the modal so the next step and the Log In view can reuse it. */
  email: string;
  onEmailChange: (email: string) => void;
}

/**
 * Forgot Password view, step 1: the user enters their email and Cognito emails them a verification code.
 * The modal always advances to step 2 when the request succeeds or the account does not exist, so the
 * screens and timing look identical for real and unknown accounts.
 *
 * @param props - The shared email and the navigation callback.
 * @returns The request-a-code form.
 */
const ForgotPasswordRequestView = ({
  email,
  onEmailChange,
  onNavigate,
}: ForgotPasswordRequestViewProps) => {
  const [emailError, setEmailError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  /**
   * Requests a code for the entered email, then moves on to step 2.
   * @param event The form submission event.
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    const validation = validateEmail(email);
    setEmailError(validation);
    if (validation) return;

    setBusy(true);
    const trimmedEmail = email.trim();
    try {
      await requestPasswordReset(trimmedEmail);
    } catch (cause) {
      // An unknown account is treated like success so we never reveal which accounts exist.
      if (!isUserNotFoundError(cause)) {
        setFormError(getPasswordResetErrorMessage(cause));
        setBusy(false);
        return;
      }
    }

    onEmailChange(trimmedEmail);
    onNavigate('forgotConfirm');
  };

  return (
    <>
      <AuthHeader
        title="Forgot Password"
        description="Enter your email and we will send you a verification code."
      />
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        <AuthField
          required
          label="Email"
          type="email"
          value={email}
          onChange={onEmailChange}
          placeholder="example@email.com"
          autoComplete="username"
          error={emailError}
        />
        {formError && <AuthMessage kind="error">{formError}</AuthMessage>}
        <AuthSubmitButton
          label="Send Code"
          busyLabel="Sending code..."
          busy={busy}
        />
      </form>
      <AuthFooter text="Remembered your password?">
        <AuthLinkButton onClick={() => onNavigate('login')}>
          Log In
        </AuthLinkButton>
      </AuthFooter>
    </>
  );
};

export default ForgotPasswordRequestView;
