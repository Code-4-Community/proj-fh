import { FormEvent, useState } from 'react';
import { completeNewPasswordChallenge } from '../../../auth/cognito';
import { PASSWORD_HINT } from '../constants';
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
} from '../validation';

interface NewPasswordViewProps extends AuthViewNavigation {
  /** Called after Cognito accepts the new password and signs the user in. May reject; the error is shown. */
  onSignedIn: () => Promise<void>;
}

/**
 * Set a New Password view: the first-login challenge shown when a user signs in with a temporary
 * password (for example a staff member invited by an admin). Completes the challenge that the Log In view
 * started in Cognito, then finishes sign in. "Back to Log In" abandons the challenge.
 *
 * @param props - The callbacks for navigating and finishing sign in.
 * @returns The new password form.
 */
const NewPasswordView = ({ onNavigate, onSignedIn }: NewPasswordViewProps) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    newPassword?: string;
    confirmPassword?: string;
  }>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  /**
   * Validates both passwords, then completes the challenge with Cognito and finishes sign in.
   * @param event The form submission event.
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    const nextErrors = {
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
      await completeNewPasswordChallenge(newPassword);
      await onSignedIn();
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : 'Could not set your password.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AuthHeader
        title="Set a New Password"
        description="Your temporary password must be replaced before you can continue."
      />
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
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
        <AuthSubmitButton
          label="Set Password"
          busyLabel="Setting password..."
          busy={busy}
        />
      </form>
      <AuthFooter>
        <AuthLinkButton onClick={() => onNavigate('login')}>
          Back to Log In
        </AuthLinkButton>
      </AuthFooter>
    </>
  );
};

export default NewPasswordView;
