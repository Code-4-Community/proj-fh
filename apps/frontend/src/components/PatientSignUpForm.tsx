import { FormEvent, ReactNode, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isAmplifyConfigured } from '../auth/amplify';
import { getIdentityAfterSignIn } from '../auth/backendIdentity';
import { useAuth } from '../auth/AuthProvider';
import { navigateHome } from '../auth/homePath';
import {
  PASSWORD_RULES,
  getPasswordPolicyViolations,
} from '../auth/passwordReset';
import {
  choosePatientPassword,
  startPatientSignUp,
  verifyEmailCode,
} from '../auth/patientSignUp';

/** Deliberately loose: something@something.tld. The backend and Cognito validate it properly. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Helper text listing every password rule. Uses the same rules as the reset password flow
 * (PASSWORD_RULES in auth/passwordReset.ts), which mirror the Cognito pool's policy.
 */
export const PASSWORD_RULES_HINT = `Password requirements: ${PASSWORD_RULES.map(
  (rule) => rule.description,
).join(', ')}.`;

/**
 * Describes only the rules a password breaks, so the error says what to fix instead of repeating
 * the full requirements shown under the field.
 *
 * @param violations Descriptions of the failed rules, from getPasswordPolicyViolations.
 * @returns e.g. "Your password needs: one uppercase letter, one symbol."
 */
export const describePasswordViolations = (violations: string[]): string =>
  `Your password needs: ${violations.join(', ')}.`;

/**
 * Checks the name and email on the client before anything is sent.
 *
 * @returns Every problem found, in form order; empty when the details are valid.
 */
export const getSignUpDetailsErrors = (details: {
  firstName: string;
  lastName: string;
  email: string;
}): string[] => {
  const errors: string[] = [];
  if (details.firstName.trim() === '') errors.push('Enter your first name.');
  if (details.lastName.trim() === '') errors.push('Enter your last name.');
  if (details.email.trim() === '') {
    errors.push('Enter your email.');
  } else if (!EMAIL_PATTERN.test(details.email.trim())) {
    errors.push('Enter a valid email address.');
  }
  return errors;
};

/**
 * Checks the chosen password against the reset password rules and the confirmation.
 *
 * @returns Every problem found; empty when the password is acceptable.
 */
export const getPasswordErrors = (
  password: string,
  confirmPassword: string,
): string[] => {
  const errors: string[] = [];
  if (password === '') {
    errors.push('Enter a password.');
  } else {
    const violations = getPasswordPolicyViolations(password);
    if (violations.length > 0) {
      errors.push(describePasswordViolations(violations));
    }
  }
  if (password !== confirmPassword) {
    errors.push('The passwords do not match.');
  }
  return errors;
};

type Step = 'details' | 'verify' | 'password';

/**
 * Temporary, unstyled "Sign Up As a Patient" form, reached from the login page.
 *
 * Step 1 (details): first name, last name and email, sent to the backend, which creates the PATIENT
 * account and has Cognito email a verification code.
 * Step 2 (verify): the patient enters that code, which signs them in to Cognito and proves they own
 * the email.
 * Step 3 (password): the patient chooses their password. It only exists in this component's state and
 * is only ever given to Cognito, never to the backend, logged or stored.
 *
 * Steps 1 and 2 look the same whether or not the email already had an account.
 *
 * @returns A React component representing the patient sign up form.
 */
const PatientSignUpForm = () => {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [step, setStep] = useState<Step>('details');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  // The code Cognito emailed. Kept so step 3 can quietly re-verify if Cognito's challenge expires.
  const [code, setCode] = useState('');
  // Only ever given to Cognito in step 3
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  // Instructions for step 2 from the backend; identical for new and existing emails
  const [instructions, setInstructions] = useState<string>();
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string>();
  // Disables the buttons while a request is in flight to prevent double submits
  const [busy, setBusy] = useState(false);

  /** Sends the name and email to the backend. */
  const requestAccount = async () =>
    startPatientSignUp({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
    });

  /** Clears the messages, then moves to another step. */
  const goTo = (next: Step) => {
    setErrors([]);
    setNotice(undefined);
    setStep(next);
  };

  /** Loads the new patient from the backend and sends them to their landing page. */
  const finishSignIn = async () => {
    const identity = await getIdentityAfterSignIn();
    // Reload the auth context so the route guards see the newly signed-in patient
    await refresh();
    navigateHome(navigate, identity);
  };

  /**
   * Step 1: validates the name and email, then asks the backend to create the account.
   * @param event The form submission event.
   */
  const handleDetailsSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(undefined);

    const problems = getSignUpDetailsErrors({ firstName, lastName, email });
    setErrors(problems);
    if (problems.length > 0) return;

    setBusy(true);
    try {
      setInstructions(await requestAccount());
      setCode('');
      goTo('verify');
    } catch (cause) {
      setErrors([cause instanceof Error ? cause.message : 'Sign up failed.']);
    } finally {
      setBusy(false);
    }
  };

  /**
   * Step 2: verifies the email with the emailed code, then asks for a password.
   * @param event The form submission event.
   */
  const handleVerifySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(undefined);

    if (code.trim() === '') {
      setErrors(['Enter the verification code from your email.']);
      return;
    }

    setErrors([]);
    setBusy(true);
    try {
      const result = await verifyEmailCode(email.trim(), code.trim());
      if (result.kind === 'SIGNED_IN') {
        await finishSignIn();
        return;
      }
      setPassword('');
      setConfirmPassword('');
      goTo('password');
      setBusy(false);
    } catch (cause) {
      setErrors([
        cause instanceof Error ? cause.message : 'Verification failed.',
      ]);
      setBusy(false);
    }
  };

  /**
   * Step 3: checks the password against the rules, sets it in Cognito, then finishes sign in.
   * @param event The form submission event.
   */
  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const problems = getPasswordErrors(password, confirmPassword);
    setErrors(problems);
    if (problems.length > 0) return;

    setBusy(true);
    try {
      await choosePatientPassword(email.trim(), code.trim(), password);
      await finishSignIn();
    } catch (cause) {
      setErrors([
        cause instanceof Error ? cause.message : 'Could not set your password.',
      ]);
      setBusy(false);
    }
  };

  /** Asks the backend again, which has Cognito email a fresh code if sign up was unfinished. */
  const handleResend = async () => {
    setErrors([]);
    setNotice(undefined);
    setBusy(true);
    try {
      await requestAccount();
      setNotice('If this email can be used, a new verification code was sent.');
    } catch (cause) {
      setErrors([cause instanceof Error ? cause.message : 'Could not resend.']);
    } finally {
      setBusy(false);
    }
  };

  const errorList =
    errors.length > 0 ? (
      <div role="alert">
        <p>
          <strong>Please fix the following:</strong>
        </p>
        <ul>
          {errors.map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      </div>
    ) : null;

  let content: ReactNode;

  if (step === 'password') {
    content = (
      <>
        <h1>Choose your password</h1>
        <p role="status">
          Your email is verified. Choose a password to finish.
        </p>
        <form noValidate onSubmit={handlePasswordSubmit}>
          <label htmlFor="sign-up-password">Password</label>
          <input
            id="sign-up-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <label htmlFor="sign-up-confirm-password">Confirm password</label>
          <input
            id="sign-up-confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />
          <p>{PASSWORD_RULES_HINT}</p>
          {errorList}
          <button type="submit" disabled={busy || !isAmplifyConfigured()}>
            {busy ? 'Creating account...' : 'Create account'}
          </button>
        </form>
      </>
    );
  } else if (step === 'verify') {
    content = (
      <>
        <h1>Verify your email</h1>
        <p role="status">{instructions}</p>
        <form noValidate onSubmit={handleVerifySubmit}>
          <label htmlFor="sign-up-verify-email">Email</label>
          <input
            id="sign-up-verify-email"
            type="email"
            value={email}
            readOnly
          />
          <label htmlFor="sign-up-code">Verification code</label>
          <input
            id="sign-up-code"
            type="text"
            autoComplete="one-time-code"
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
          {errorList}
          {notice && <p role="status">{notice}</p>}
          <button type="submit" disabled={busy || !isAmplifyConfigured()}>
            {busy ? 'Verifying...' : 'Verify email'}
          </button>
          <button type="button" onClick={handleResend} disabled={busy}>
            Send a new code
          </button>
          <button type="button" onClick={() => goTo('details')} disabled={busy}>
            Back
          </button>
        </form>
        <p>
          <Link to="/forgot-password">Forgot password?</Link>
        </p>
      </>
    );
  } else {
    content = (
      <>
        <h1>Sign Up As a Patient</h1>
        <p>
          Enter your name and email. We will email you a code to verify your
          email, then you will choose a password.
        </p>
        <form noValidate onSubmit={handleDetailsSubmit}>
          <label htmlFor="sign-up-first-name">First name</label>
          <input
            id="sign-up-first-name"
            autoComplete="given-name"
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
          <label htmlFor="sign-up-last-name">Last name</label>
          <input
            id="sign-up-last-name"
            autoComplete="family-name"
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
          <label htmlFor="sign-up-email">Email</label>
          <input
            id="sign-up-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          {errorList}
          <button type="submit" disabled={busy || !isAmplifyConfigured()}>
            {busy ? 'Sending code...' : 'Send verification code'}
          </button>
        </form>
        <p>
          Already have an account? <Link to="/login">Log in</Link> or{' '}
          <Link to="/forgot-password">reset your password</Link>.
        </p>
      </>
    );
  }

  return <main>{content}</main>;
};

export default PatientSignUpForm;
