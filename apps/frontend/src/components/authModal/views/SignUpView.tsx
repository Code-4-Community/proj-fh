import { FormEvent, useState } from 'react';
import { PASSWORD_HINT } from '../constants';
import AuthField from '../parts/AuthField';
import AuthFooter from '../parts/AuthFooter';
import AuthHeader from '../parts/AuthHeader';
import AuthLinkButton from '../parts/AuthLinkButton';
import AuthMessage from '../parts/AuthMessage';
import AuthSubmitButton from '../parts/AuthSubmitButton';
import { AuthViewNavigation, SignUpValues } from '../types';
import {
  hasErrors,
  validateEmail,
  validateNewPassword,
  validatePasswordConfirmation,
  validateRequired,
} from '../validation';

interface SignUpViewProps extends AuthViewNavigation {
  /**
   * Starts the patient sign up with the validated values (the modal sends the name and email to the
   * backend and keeps the password for Cognito). May reject; the error is shown.
   */
  onSignUp: (values: SignUpValues) => Promise<void>;
}

/**
 * Sign Up view: first name, last name, email, password and confirmation for a new patient account.
 * Validates everything on the client and hands the values to `onSignUp`, which moves on to the
 * Verify Email view.
 *
 * @param props - The navigation callback and the sign up handler.
 * @returns The sign up form.
 */
const SignUpView = ({ onNavigate, onSignUp }: SignUpViewProps) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);

  /**
   * Validates every field, then passes the values to `onSignUp`.
   * @param event The form submission event.
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    const nextErrors = {
      firstName: validateRequired(firstName, 'Enter your first name.'),
      lastName: validateRequired(lastName, 'Enter your last name.'),
      email: validateEmail(email),
      password: validateNewPassword(password),
      confirmPassword: validatePasswordConfirmation(password, confirmPassword),
    };
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setBusy(true);
    try {
      await onSignUp({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
        password,
      });
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Sign up failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AuthHeader
        title="Sign Up"
        description="Welcome to Fenway Health Resources! Please sign up to create a patient account."
      />
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        <AuthField
          required
          label="First name"
          value={firstName}
          onChange={setFirstName}
          placeholder="Joe"
          autoComplete="given-name"
          error={errors.firstName}
        />
        <AuthField
          required
          label="Last name"
          value={lastName}
          onChange={setLastName}
          placeholder="Doe"
          autoComplete="family-name"
          error={errors.lastName}
        />
        <AuthField
          required
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          placeholder="example@email.com"
          autoComplete="email"
          error={errors.email}
        />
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
          label="Sign Up"
          busyLabel="Signing up..."
          busy={busy}
        />
      </form>
      <AuthFooter text="Already have an account?">
        <AuthLinkButton onClick={() => onNavigate('login')}>
          Log In
        </AuthLinkButton>
      </AuthFooter>
    </>
  );
};

export default SignUpView;
