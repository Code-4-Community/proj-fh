import { FormEvent, useState } from 'react';
import {
  confirmPasswordReset,
  requestPasswordReset,
} from '../../../auth/cognito';
import {
  getPasswordResetErrorMessage,
  isUserNotFoundError,
} from '../../../auth/passwordReset';
import { PASSWORD_CHANGED_NOTICE, PASSWORD_HINT } from '../constants';
import AuthField from '../parts/AuthField';
import AuthFooter from '../parts/AuthFooter';
import AuthHeader from '../parts/AuthHeader';
import AuthLinkButton from '../parts/AuthLinkButton';
import AuthMessage from '../parts/AuthMessage';
import AuthSubmitButton from '../parts/AuthSubmitButton';
import { AuthViewNavigation } from '../types';
import {
  hasErrors,
  validateNewPassword,
  validatePasswordConfirmation,
  validateRequired,
} from '../validation';

interface ForgotPasswordConfirmViewProps extends AuthViewNavigation {
  /** Email the code was sent to, entered in step 1. */
  email: string;
}

/**
 * Forgot Password view, step 2: the user enters the emailed code and a new password.
 * On success they are sent back to the Log In view with a confirmation; they are not signed in.
 * "Resend code" asks Cognito for a fresh code. Codes and passwords are never logged or stored.
 *
 * @param props - The email to reset and the navigation callback.
 * @returns The confirm-reset form.
 */
const ForgotPasswordConfirmView = ({
  email,
  onNavigate,
}: ForgotPasswordConfirmViewProps) => {
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    code?: string;
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [formError, setFormError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  // Disables both buttons while any request is in flight to prevent double submits
  const [busy, setBusy] = useState(false);

  /**
   * Validates the fields, then confirms the reset with Cognito and returns to Log In.
   * @param event The form submission event.
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);
    setNotice(undefined);

    const nextErrors = {
      code: validateRequired(code, 'Enter the verification code.'),
      newPassword: validateNewPassword(newPassword),
      confirmPassword: validatePasswordConfirmation(
        newPassword,
        confirmPassword,
      ),
    };
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setBusy(true);
    try {
      await confirmPasswordReset(email, code.trim(), newPassword);
      onNavigate('login', PASSWORD_CHANGED_NOTICE);
    } catch (cause) {
      setFormError(getPasswordResetErrorMessage(cause));
      setBusy(false);
    }
  };

  /**
   * Asks Cognito to email a fresh code. An unknown account is treated like success.
   */
  const handleResend = async () => {
    setBusy(true);
    setFormError(undefined);
    setNotice(undefined);

    try {
      await requestPasswordReset(email);
      setNotice('A new code was sent.');
    } catch (cause) {
      if (isUserNotFoundError(cause)) {
        setNotice('A new code was sent.');
      } else {
        setFormError(getPasswordResetErrorMessage(cause));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AuthHeader
        title="Reset Password"
        description="If an account exists for that email, a verification code has been sent."
      />
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        <AuthField
          required
          label="Verification Code"
          value={code}
          onChange={setCode}
          placeholder="123456"
          autoComplete="one-time-code"
          inputMode="numeric"
          error={errors.code}
        />
        <AuthField
          required
          label="New Password"
          type="password"
          value={newPassword}
          onChange={setNewPassword}
          placeholder="Enter a new password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          error={errors.newPassword}
        />
        <AuthField
          required
          label="Confirm New Password"
          type="password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter your new password"
          autoComplete="new-password"
          hint="Re-enter your password"
          error={errors.confirmPassword}
        />
        {formError && <AuthMessage kind="error">{formError}</AuthMessage>}
        {notice && <AuthMessage kind="notice">{notice}</AuthMessage>}
        <AuthSubmitButton
          label="Reset Password"
          busyLabel="Resetting password..."
          busy={busy}
        />
      </form>
      <AuthFooter text="Didn't get a code?">
        <AuthLinkButton onClick={handleResend} disabled={busy}>
          Resend code
        </AuthLinkButton>
      </AuthFooter>
      <AuthFooter>
        <AuthLinkButton onClick={() => onNavigate('login')}>
          Back to Log In
        </AuthLinkButton>
      </AuthFooter>
    </>
  );
};

export default ForgotPasswordConfirmView;
