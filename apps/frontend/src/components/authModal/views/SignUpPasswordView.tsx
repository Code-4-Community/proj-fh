import { FormEvent, useState } from 'react';
import { choosePatientPassword } from '../../../auth/patientSignUp';
import { PASSWORD_HINT } from '../constants';
import AuthField from '../parts/AuthField';
import AuthHeader from '../parts/AuthHeader';
import AuthMessage from '../parts/AuthMessage';
import AuthSubmitButton from '../parts/AuthSubmitButton';
import {
  hasErrors,
  validateNewPassword,
  validatePasswordConfirmation,
} from '../validation';

interface SignUpPasswordViewProps {
  /** The email the patient signed up with. */
  email: string;
  /** The verification code accepted on the previous view, used only if Cognito's challenge has expired. */
  code: string;
  /** Called after Cognito sets the password and signs the patient in. May reject; the error is shown. */
  onSignedIn: () => Promise<void>;
}

/**
 * Choose Your Password view: last step of patient sign up, shown once the email is verified. The password
 * goes straight to Cognito and is never sent to the backend, logged or stored. It uses the same rules as
 * the reset password flow.
 *
 * @param props - The email, the verified code and the callback for finishing sign in.
 * @returns The password form.
 */
const SignUpPasswordView = ({
  email,
  code,
  onSignedIn,
}: SignUpPasswordViewProps) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    password?: string;
    confirmPassword?: string;
  }>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  /**
   * Validates both passwords, then sets the password with Cognito and finishes sign in.
   * @param event The form submission event.
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    const nextErrors = {
      password: validateNewPassword(password),
      confirmPassword: validatePasswordConfirmation(password, confirmPassword),
    };
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setBusy(true);
    try {
      await choosePatientPassword(email, code, password);
      await onSignedIn();
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : 'Could not set your password.',
      );
      setBusy(false);
    }
  };

  return (
    <>
      <AuthHeader
        title="Choose Your Password"
        description="Your email is verified. Choose a password to finish creating your account."
      />
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        <AuthField
          required
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          placeholder="Enter a password"
          autoComplete="new-password"
          hint={PASSWORD_HINT}
          error={errors.password}
        />
        <AuthField
          required
          label="Confirm Password"
          type="password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          hint="Re-enter your password"
          error={errors.confirmPassword}
        />
        {formError && <AuthMessage kind="error">{formError}</AuthMessage>}
        <AuthSubmitButton
          label="Create Account"
          busyLabel="Creating account..."
          busy={busy}
        />
      </form>
    </>
  );
};

export default SignUpPasswordView;
