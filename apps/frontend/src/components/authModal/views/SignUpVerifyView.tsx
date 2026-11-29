import { FormEvent, useState } from 'react';
import {
  startPatientSignUp,
  verifyEmailAndSetPassword,
} from '../../../auth/patientSignUp';
import AuthField from '../parts/AuthField';
import AuthFooter from '../parts/AuthFooter';
import AuthHeader from '../parts/AuthHeader';
import AuthLinkButton from '../parts/AuthLinkButton';
import AuthMessage from '../parts/AuthMessage';
import AuthSubmitButton from '../parts/AuthSubmitButton';
import { AuthViewNavigation, SignUpValues } from '../types';
import { hasErrors, validateRequired } from '../validation';

interface SignUpVerifyViewProps extends AuthViewNavigation {
  /** What the patient entered on the Sign Up view. The password is only ever given to Cognito. */
  signUp: SignUpValues;
  /** Instructions from the backend, identical for new and existing emails. */
  notice?: string;
  /** Called after Cognito signs the new patient in. May reject; the error is shown. */
  onSignedIn: () => Promise<void>;
}

/**
 * Verify Email view: second step of patient sign up. The patient enters the temporary password Cognito
 * emailed them, which proves they own the email. It is used to sign in to Cognito, the password chosen
 * on the Sign Up view replaces it, and sign in finishes.
 *
 * "Send a new temporary password" repeats the sign up request; the backend has Cognito email a fresh one
 * if the account is still unfinished. Nothing here differs based on whether the email already had an account.
 *
 * @param props - The sign up values, the instructions, and the callbacks for navigating and finishing sign in.
 * @returns The verification form.
 */
const SignUpVerifyView = ({
  signUp,
  notice: initialNotice,
  onNavigate,
  onSignedIn,
}: SignUpVerifyViewProps) => {
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [notice, setNotice] = useState(initialNotice);
  const [busy, setBusy] = useState(false);

  /**
   * Verifies the email and sets the chosen password with Cognito, then finishes sign in.
   * @param event The form submission event.
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    const nextErrors = {
      temporaryPassword: validateRequired(
        temporaryPassword,
        'Enter the temporary password from your email.',
      ),
    };
    setError(nextErrors.temporaryPassword);
    if (hasErrors(nextErrors)) return;

    setBusy(true);
    try {
      await verifyEmailAndSetPassword(
        signUp.email,
        temporaryPassword.trim(),
        signUp.password,
      );
      await onSignedIn();
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : 'Verification failed.',
      );
      setBusy(false);
    }
  };

  /** Repeats the sign up request (name and email only) so Cognito can send a fresh temporary password. */
  const handleResend = async () => {
    setBusy(true);
    setFormError(undefined);
    setNotice(undefined);
    try {
      await startPatientSignUp({
        firstName: signUp.firstName,
        lastName: signUp.lastName,
        email: signUp.email,
      });
      setNotice(
        'If this email can be used, a new temporary password was sent.',
      );
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : 'Could not resend.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AuthHeader
        title="Verify Your Email"
        description={`Enter the temporary password we emailed to ${signUp.email}.`}
      />
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        {notice && <AuthMessage kind="notice">{notice}</AuthMessage>}
        <AuthField
          required
          label="Temporary Password"
          value={temporaryPassword}
          onChange={setTemporaryPassword}
          placeholder="From your email"
          autoComplete="one-time-code"
          error={error}
        />
        {formError && <AuthMessage kind="error">{formError}</AuthMessage>}
        <AuthSubmitButton
          label="Verify Email"
          busyLabel="Verifying..."
          busy={busy}
        />
      </form>
      <AuthFooter text="Didn't get an email?">
        <AuthLinkButton onClick={handleResend} disabled={busy}>
          Send a new temporary password
        </AuthLinkButton>
      </AuthFooter>
      <AuthFooter text="Already have an account?">
        <AuthLinkButton onClick={() => onNavigate('forgotRequest')}>
          Forgot Password
        </AuthLinkButton>
      </AuthFooter>
      <AuthFooter>
        <AuthLinkButton onClick={() => onNavigate('signUp')}>
          Back to Sign Up
        </AuthLinkButton>
      </AuthFooter>
    </>
  );
};

export default SignUpVerifyView;
