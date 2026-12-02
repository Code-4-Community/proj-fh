/**
 * The seven screens of the authentication modal.
 * - `login`: email and password sign in.
 * - `newPassword`: first-login challenge where a temporary password must be replaced.
 * - `forgotRequest`: forgot password, step 1 (ask for a verification code).
 * - `forgotConfirm`: forgot password, step 2 (enter the code and a new password).
 * - `signUp`: patient account creation, step 1 (name and email).
 * - `signUpVerify`: patient account creation, step 2 (the emailed verification code, which verifies the email).
 * - `signUpPassword`: patient account creation, step 3 (choose a password).
 *   Steps 2 and 3 need what the earlier steps collected, so they can only be reached from `signUp`.
 */
export type AuthView =
  | 'login'
  | 'newPassword'
  | 'forgotRequest'
  | 'forgotConfirm'
  | 'signUp'
  | 'signUpVerify'
  | 'signUpPassword';

/**
 * What the sign up form collects once every field passes validation, all of which goes to the backend.
 * The password is chosen later, on the `signUpPassword` view, and only ever given to Cognito.
 */
export interface SignUpValues {
  firstName: string;
  lastName: string;
  email: string;
}

/**
 * Callbacks every view receives so it can move around the modal or finish.
 * The views own their form state; the modal owns which view is showing and the email shared between views.
 */
export interface AuthViewNavigation {
  /** Switches to another view, optionally showing a one-time confirmation message there. */
  onNavigate: (view: AuthView, notice?: string) => void;
}
