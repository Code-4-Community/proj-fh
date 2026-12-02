import { FormEvent, useState } from 'react';
import { verifyEmailCode } from '../signUpSteps';
import AuthField from '../parts/AuthField';
import AuthFooter from '../parts/AuthFooter';
import AuthHeader from '../parts/AuthHeader';
import AuthLinkButton from '../parts/AuthLinkButton';
import AuthMessage from '../parts/AuthMessage';
import AuthSubmitButton from '../parts/AuthSubmitButton';
import { AuthViewNavigation, SignUpValues } from '../types';
import { hasErrors, validateRequired } from '../validation';

interface SignUpVerifyViewProps extends AuthViewNavigation {
  /** The name and email entered on the Sign Up view. */
  signUp: SignUpValues;
  /** Instructions from the backend, identical for new and existing emails. */
  notice?: string;
  /** Repeats the sign up request (the modal's `onSignUp`) so a fresh code is emailed. May reject. */
  onResend: () => Promise<void>;
  /** Called with the code once Cognito accepts it and the patient needs to choose a password. */
  onVerified: (code: string) => void;
  /** Called if the code signed the patient straight in (their account already had a password). */
  onSignedIn: () => Promise<void>;
}

/**
 * Verify Email view: second step of patient sign up. The patient enters the verification code Cognito
 * emailed them, which signs them in to Cognito and proves they own the email. They then choose a password
 * on the next view.
 *
 * "Send a new code" repeats the sign up request through `onResend`, which should have Cognito email a fresh
 * code if the account is still unfinished. Nothing here differs based on whether the email already had an account.
 *
 * @param props - The sign up values, the instructions, and the callbacks for moving on.
 * @returns The verification form.
 */
const SignUpVerifyView = ({
  signUp,
  notice: initialNotice,
  onNavigate,
  onResend,
  onVerified,
  onSignedIn,
}: SignUpVerifyViewProps) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [notice, setNotice] = useState(initialNotice);
  const [busy, setBusy] = useState(false);

  /**
   * Verifies the code with Cognito, then moves on to choosing a password.
   * @param event The form submission event.
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    const nextErrors = {
      code: validateRequired(
        code,
        'Enter the verification code from your email.',
      ),
    };
    setError(nextErrors.code);
    if (hasErrors(nextErrors)) return;

    setBusy(true);
    try {
      const result = await verifyEmailCode(signUp.email, code.trim());
      if (result.kind === 'SIGNED_IN') {
        await onSignedIn();
        return;
      }
      onVerified(code.trim());
    } catch (cause) {
      setFormError(
        cause instanceof Error ? cause.message : 'Verification failed.',
      );
      setBusy(false);
    }
  };

  /** Repeats the sign up request so Cognito can send a fresh code. */
  const handleResend = async () => {
    setBusy(true);
    setFormError(undefined);
    setNotice(undefined);
    try {
      await onResend();
      setNotice('If this email can be used, a new verification code was sent.');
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
        description={`Enter the verification code we emailed to ${signUp.email}.`}
      />
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        {notice && <AuthMessage kind="notice">{notice}</AuthMessage>}
        <AuthField
          required
          label="Verification Code"
          value={code}
          onChange={setCode}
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
          Send a new code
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
