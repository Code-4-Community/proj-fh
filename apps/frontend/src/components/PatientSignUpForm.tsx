import { FormEvent, useState } from 'react';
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
  startPatientSignUp,
  verifyEmailAndSetPassword,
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
 * Checks the sign up details on the client before anything is sent.
 *
 * @returns Every problem found, in form order; empty when the details are valid.
 */
export const getSignUpDetailsErrors = (details: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): string[] => {
  const errors: string[] = [];
  if (details.firstName.trim() === '') errors.push('Enter your first name.');
  if (details.lastName.trim() === '') errors.push('Enter your last name.');
  if (details.email.trim() === '') {
    errors.push('Enter your email.');
  } else if (!EMAIL_PATTERN.test(details.email.trim())) {
    errors.push('Enter a valid email address.');
  }
  if (details.password === '') {
    errors.push('Enter a password.');
  } else {
    const violations = getPasswordPolicyViolations(details.password);
    if (violations.length > 0) {
      errors.push(describePasswordViolations(violations));
    }
  }
  if (details.password !== details.confirmPassword) {
    errors.push('The passwords do not match.');
  }
  return errors;
};

/**
 * Temporary, unstyled "Sign Up As a Patient" form, reached from the login page.
 *
 * Step 1 (details): first name, last name, email and a password. Only the name and email are sent to
 * the backend, which creates the PATIENT account and has Cognito email a temporary password.
 *
 * Step 2 (verify): the patient enters that temporary password. It is used to sign in to Cognito, proving
 * they own the email, and the password chosen in step 1 replaces it. The chosen password only exists in
 * this component's state and is only ever given to Cognito, never to the backend, logged or stored.
 *
 * Both steps look the same whether or not the email already had an account.
 *
 * @returns A React component representing the patient sign up form.
 */
const PatientSignUpForm = () => {
  const navigate = useNavigate();
  const { refresh } = useAuth();
  const [step, setStep] = useState<'details' | 'verify'>('details');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  // Only ever given to Cognito in step 2
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  // The temporary password Cognito emailed, used once to prove the patient owns the email
  const [temporaryPassword, setTemporaryPassword] = useState('');
  // Instructions for step 2 from the backend; identical for new and existing emails
  const [instructions, setInstructions] = useState<string>();
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState<string>();
  // Disables the buttons while a request is in flight to prevent double submits
  const [busy, setBusy] = useState(false);

  /** Sends the name and email (never the password) to the backend. */
  const requestAccount = async () =>
    startPatientSignUp({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
    });

  /**
   * Step 1: validates every field, then asks the backend to create the account.
   * @param event The form submission event.
   */
  const handleDetailsSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(undefined);

    const problems = getSignUpDetailsErrors({
      firstName,
      lastName,
      email,
      password,
      confirmPassword,
    });
    setErrors(problems);
    if (problems.length > 0) return;

    setBusy(true);
    try {
      setInstructions(await requestAccount());
      setTemporaryPassword('');
      setStep('verify');
    } catch (cause) {
      setErrors([cause instanceof Error ? cause.message : 'Sign up failed.']);
    } finally {
      setBusy(false);
    }
  };

  /**
   * Step 2: verifies the email with the temporary password, sets the chosen password in Cognito, then
   * loads the new patient from the backend and sends them to their landing page.
   * @param event The form submission event.
   */
  const handleVerifySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setNotice(undefined);

    if (temporaryPassword.trim() === '') {
      setErrors(['Enter the temporary password from your email.']);
      return;
    }

    setErrors([]);
    setBusy(true);
    try {
      await verifyEmailAndSetPassword(
        email.trim(),
        temporaryPassword.trim(),
        password,
      );
      const identity = await getIdentityAfterSignIn();
      // Reload the auth context so the route guards see the newly signed-in patient
      await refresh();
      navigateHome(navigate, identity);
    } catch (cause) {
      setErrors([
        cause instanceof Error ? cause.message : 'Verification failed.',
      ]);
      setBusy(false);
    }
  };

  /** Asks the backend again, which has Cognito email a fresh temporary password if sign up was unfinished. */
  const handleResend = async () => {
    setErrors([]);
    setNotice(undefined);
    setBusy(true);
    try {
      await requestAccount();
      setNotice(
        'If this email can be used, a new temporary password was sent.',
      );
    } catch (cause) {
      setErrors([cause instanceof Error ? cause.message : 'Could not resend.']);
    } finally {
      setBusy(false);
    }
  };

  /** Returns to step 1 so the patient can fix their details or choose another password. */
  const handleBack = () => {
    setErrors([]);
    setNotice(undefined);
    setTemporaryPassword('');
    setStep('details');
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

  if (step === 'verify') {
    return (
      <main>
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
          <label htmlFor="sign-up-temporary-password">
            Temporary password from your email
          </label>
          <input
            id="sign-up-temporary-password"
            type="text"
            autoComplete="one-time-code"
            value={temporaryPassword}
            onChange={(event) => setTemporaryPassword(event.target.value)}
          />
          {errorList}
          {notice && <p role="status">{notice}</p>}
          <button type="submit" disabled={busy || !isAmplifyConfigured()}>
            {busy ? 'Verifying...' : 'Verify and create account'}
          </button>
          <button type="button" onClick={handleResend} disabled={busy}>
            Send a new temporary password
          </button>
          <button type="button" onClick={handleBack} disabled={busy}>
            Back
          </button>
        </form>
        <p>
          <Link to="/forgot-password">Forgot password?</Link>
        </p>
      </main>
    );
  }

  return (
    <main>
      <h1>Sign Up As a Patient</h1>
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
          {busy ? 'Signing up...' : 'Sign up'}
        </button>
      </form>
      <p>
        Already have an account? <Link to="/">Log in</Link> or{' '}
        <Link to="/forgot-password">reset your password</Link>.
      </p>
    </main>
  );
};

export default PatientSignUpForm;
