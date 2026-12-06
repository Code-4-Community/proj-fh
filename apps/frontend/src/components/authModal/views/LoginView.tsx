import { FormEvent, useState } from 'react';
import { signInWithEmailPassword } from '../../../auth/cognito';
import AuthField from '../parts/AuthField';
import AuthFooter from '../parts/AuthFooter';
import AuthHeader from '../parts/AuthHeader';
import AuthLinkButton from '../parts/AuthLinkButton';
import AuthMessage from '../parts/AuthMessage';
import AuthSubmitButton from '../parts/AuthSubmitButton';
import { AuthViewNavigation } from '../types';
import { hasErrors, validateEmail, validateRequired } from '../validation';

interface LoginViewProps extends AuthViewNavigation {
  /** Email typed so far. Owned by the modal so it carries over to the forgot password views. */
  email: string;
  onEmailChange: (email: string) => void;
  /** One-time message shown above the form, e.g. after a successful password reset. */
  notice?: string;
  /** Called when Cognito says the temporary password must be replaced. */
  onNewPasswordRequired: () => void;
  /** Called after Cognito signs the user in. May reject (e.g. no matching backend user); the error is shown. */
  onSignedIn: () => Promise<void>;
}

/**
 * Log In view: email and password, a Forgot Password link and a link to Sign Up.
 * Signs in with Cognito. When Cognito answers with the first-login challenge the modal moves to the
 * new password view; otherwise `onSignedIn` finishes the sign in. The password is only held in this
 * component's state and is never logged or stored.
 *
 * @param props - The shared email, optional notice and the callbacks for navigating and finishing sign in.
 * @returns The log in form.
 */
const LoginView = ({
  email,
  onEmailChange,
  notice,
  onNavigate,
  onNewPasswordRequired,
  onSignedIn,
}: LoginViewProps) => {
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>(
    {},
  );
  // Error from Cognito or the backend, shown above the button
  const [formError, setFormError] = useState<string>();
  // Disables the button while a request is in flight to prevent double submits
  const [busy, setBusy] = useState(false);

  /**
   * Validates the fields, then signs in. Moves to the new password view when Cognito asks for it.
   * @param event The form submission event.
   */
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(undefined);

    const nextErrors = {
      email: validateEmail(email),
      password: validateRequired(password, 'Enter your password.'),
    };
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;

    setBusy(true);
    try {
      const result = await signInWithEmailPassword(email.trim(), password, {
        replaceExistingSession: true,
      });
      if (result.kind === 'NEW_PASSWORD_REQUIRED') {
        onNewPasswordRequired();
        return;
      }
      await onSignedIn();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <AuthHeader
        title="Log In"
        description="Welcome back! Please log in with your account credentials."
      />
      <form className="auth-form" noValidate onSubmit={handleSubmit}>
        {notice && <AuthMessage kind="notice">{notice}</AuthMessage>}
        <AuthField
          label="Email"
          type="email"
          value={email}
          onChange={onEmailChange}
          placeholder="example@email.com"
          autoComplete="username"
          error={errors.email}
        />
        <div className="auth-field-group">
          <AuthField
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            placeholder="Enter your password"
            autoComplete="current-password"
            error={errors.password}
          />
          <div className="auth-forgot">
            <AuthLinkButton onClick={() => onNavigate('forgotRequest')}>
              Forgot Password
            </AuthLinkButton>
          </div>
        </div>
        {formError && <AuthMessage kind="error">{formError}</AuthMessage>}
        <AuthSubmitButton
          label="Log In"
          busyLabel="Logging in..."
          busy={busy}
        />
      </form>
      <AuthFooter text="Need a patient account?">
        <AuthLinkButton onClick={() => onNavigate('signUp')}>
          Sign up
        </AuthLinkButton>
      </AuthFooter>
    </>
  );
};

export default LoginView;
