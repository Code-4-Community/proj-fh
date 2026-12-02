import {
  completeNewPasswordChallenge,
  signInWithEmailPassword,
} from '../../auth/cognito';
import {
  GENERIC_ERROR_MESSAGE,
  PASSWORD_REQUIREMENTS_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from '../../auth/passwordReset';

/**
 * The Cognito half of patient sign up in the modal: verifying the emailed code, then setting the password.
 *
 * Step 1 (creating the account) is not here. The modal gets it from its `onSignUp` prop, which asks the
 * backend to create the patient in Cognito. Cognito then emails a one-time code. It is technically a
 * temporary password (Cognito's AdminCreateUser always sends one), so Cognito accepts it exactly once as a
 * sign in, after which a new password must be set. The patient only ever sees it called a verification code.
 *
 * Nothing here may produce output that differs based on whether an account already exists.
 */

/** Shown on Verify Email when `onSignUp` does not return its own instructions. */
export const VERIFY_EMAIL_INSTRUCTIONS =
  'If this email can be used for a new account, we have emailed it a verification code. ' +
  'If no email arrives and you may have created an account before, use Forgot Password instead.';

/** A wrong, expired or unusable code. Worded the same whether or not the account exists. */
export const INVALID_VERIFICATION_CODE_MESSAGE =
  'That verification code is incorrect or has expired. Check your email, or sign up again to get a new one. ' +
  'If you already have an account, use Forgot Password instead.';

/** Shown when the browser still has someone signed in to Cognito. */
export const ALREADY_SIGNED_IN_MESSAGE =
  'Someone is already signed in on this browser. Sign out, then try again.';

/**
 * What verifying the code led to.
 * - `PASSWORD_NEEDED`: the email is verified; the patient now chooses a password (the normal case).
 * - `SIGNED_IN`: the account already had a permanent password and the patient typed it, so they are
 *   simply signed in to their own account and there is nothing left to set.
 */
export type EmailVerificationResult =
  { kind: 'PASSWORD_NEEDED' } | { kind: 'SIGNED_IN' };

/**
 * Reads the Cognito/Amplify error name (e.g. "NotAuthorizedException") off an unknown thrown value.
 */
const getErrorName = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && 'name' in error
    ? String((error as { name: unknown }).name)
    : undefined;

/**
 * Errors that mean Cognito's sign-in challenge is gone: Amplify lost it (e.g. a page refresh) or Cognito's
 * challenge session expired (it lasts about 3 minutes). Both are fixed by verifying the code again.
 */
const isChallengeSessionLost = (error: unknown): boolean => {
  const name = getErrorName(error);
  return name === 'SignInException' || name === 'NotAuthorizedException';
};

/**
 * Maps a Cognito error from the verify or password step to a user-facing message. An unknown account and
 * a wrong code share a message, so the wording never reveals whether the account exists.
 *
 * @param error The thrown value.
 * @returns The message to display.
 */
export const getSignUpCognitoErrorMessage = (error: unknown): string => {
  switch (getErrorName(error)) {
    case 'NotAuthorizedException':
    case 'UserNotFoundException':
    case 'CodeMismatchException':
    case 'ExpiredCodeException':
      return INVALID_VERIFICATION_CODE_MESSAGE;
    case 'InvalidPasswordException':
      return PASSWORD_REQUIREMENTS_MESSAGE;
    case 'LimitExceededException':
    case 'TooManyRequestsException':
      return TOO_MANY_ATTEMPTS_MESSAGE;
    case 'UserAlreadyAuthenticatedException':
      return ALREADY_SIGNED_IN_MESSAGE;
    default:
      return GENERIC_ERROR_MESSAGE;
  }
};

/**
 * Step 2: verifies the email by signing in to Cognito with the emailed code. Only the inbox owner has it.
 *
 * @param email The email the patient signed up with.
 * @param code The verification code from the email.
 * @returns Whether the patient now needs to choose a password, or is already signed in.
 * @throws An Error with a user-facing message if Cognito rejects the code.
 */
export const verifyEmailCode = async (
  email: string,
  code: string,
): Promise<EmailVerificationResult> => {
  try {
    const result = await signInWithEmailPassword(email, code);
    return result.kind === 'NEW_PASSWORD_REQUIRED'
      ? { kind: 'PASSWORD_NEEDED' }
      : { kind: 'SIGNED_IN' };
  } catch (cause) {
    throw new Error(getSignUpCognitoErrorMessage(cause));
  }
};

/**
 * Step 3: sets the password the patient chose, completing the Cognito challenge from step 2. The password
 * goes straight to Cognito. On success the patient is signed in.
 *
 * If the challenge from step 2 is gone (the patient took longer than Cognito's ~3 minute window), the code
 * is verified again and the password set once more. The code stays valid for days, so the patient never
 * notices.
 *
 * @param email The email the patient signed up with.
 * @param code The verification code accepted in step 2, needed only for that retry.
 * @param newPassword The password the patient chose.
 * @returns A promise that resolves once the password is set and the patient is signed in.
 * @throws An Error with a user-facing message if Cognito rejects the password or the code.
 */
export const choosePatientPassword = async (
  email: string,
  code: string,
  newPassword: string,
): Promise<void> => {
  try {
    try {
      await completeNewPasswordChallenge(newPassword);
    } catch (cause) {
      if (!isChallengeSessionLost(cause)) throw cause;
      const result = await signInWithEmailPassword(email, code);
      if (result.kind === 'NEW_PASSWORD_REQUIRED') {
        await completeNewPasswordChallenge(newPassword);
      }
    }
  } catch (cause) {
    throw new Error(getSignUpCognitoErrorMessage(cause));
  }
};
