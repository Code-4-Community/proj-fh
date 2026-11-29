/**
 * The six screens of the authentication modal.
 * - `login`: email and password sign in.
 * - `newPassword`: first-login challenge where a temporary password must be replaced.
 * - `forgotRequest`: forgot password, step 1 (ask for a verification code).
 * - `forgotConfirm`: forgot password, step 2 (enter the code and a new password).
 * - `signUp`: patient account creation, step 1 (name, email and the chosen password).
 * - `signUpVerify`: patient account creation, step 2 (the emailed temporary password, which verifies the email).
 *   It needs the values from `signUp`, so it can only be reached from there.
 */
export type AuthView =
  | 'login'
  | 'newPassword'
  | 'forgotRequest'
  | 'forgotConfirm'
  | 'signUp'
  | 'signUpVerify';

/**
 * What the sign up form collects once every field passes validation.
 * Only the name and email are sent to the backend; the password is only ever given to Cognito.
 */
export interface SignUpValues {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

/**
 * Callbacks every view receives so it can move around the modal or finish.
 * The views own their form state; the modal owns which view is showing and the email shared between views.
 */
export interface AuthViewNavigation {
  /** Switches to another view, optionally showing a one-time confirmation message there. */
  onNavigate: (view: AuthView, notice?: string) => void;
}
