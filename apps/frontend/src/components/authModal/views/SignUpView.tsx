import { FormEvent, useState } from 'react';
import AuthField from '../parts/AuthField';
import AuthFooter from '../parts/AuthFooter';
import AuthHeader from '../parts/AuthHeader';
import AuthLinkButton from '../parts/AuthLinkButton';
import AuthMessage from '../parts/AuthMessage';
import AuthSubmitButton from '../parts/AuthSubmitButton';
import { AuthViewNavigation, SignUpValues } from '../types';
import { hasErrors, validateEmail, validateRequired } from '../validation';

interface SignUpViewProps extends AuthViewNavigation {
  /**
   * Starts the patient sign up with the validated name and email, then the modal moves on to Verify Email.
   * Left out until a sign up endpoint is connected, in which case the view says sign up is not available.
   * May reject; the error is shown.
   */
  onSignUp?: (values: SignUpValues) => Promise<void>;
}

/** Shown when the form is valid but no `onSignUp` handler is connected. */
export const SIGN_UP_UNAVAILABLE_MESSAGE =
  'Patient sign up is not available yet. Please ask your Fenway Health worker for help.';

/**
 * Sign Up view: first name, last name and email for a new patient account. Validates them on the
 * client and hands them to `onSignUp`, which moves on to the Verify Email view. The password is chosen
 * after the email is verified, on the Choose Your Password view.
 *
 * @param props - The navigation callback and the optional sign up handler.
 * @returns The sign up form.
 */
const SignUpView = ({ onNavigate, onSignUp }: SignUpViewProps) => {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<{
    firstName?: string;
    lastName?: string;
    email?: string;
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
    };
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    if (!onSignUp) {
      setFormError(SIGN_UP_UNAVAILABLE_MESSAGE);
      return;
    }

    setBusy(true);
    try {
      await onSignUp({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim(),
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
        description="Welcome to Fenway Health Resources! Enter your name and email, and we will email you a code to verify your email."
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
        {formError && <AuthMessage kind="error">{formError}</AuthMessage>}
        <AuthSubmitButton
          label="Sign Up"
          busyLabel="Sending code..."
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
