import axios from 'axios';
import apiClient from '../api/apiClient';
import { PatientSignUpDetails } from '../types';
import {
  completeNewPasswordChallenge,
  signInWithEmailPassword,
} from './cognito';
import {
  GENERIC_ERROR_MESSAGE,
  PASSWORD_REQUIREMENTS_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from './passwordReset';

/**
 * The patient sign up flow, shared by the plain sign up page and the authentication modal.
 *
 * 1. `startPatientSignUp` sends ONLY first name, last name and email to the backend. The backend creates
 *    the PATIENT in Cognito and the database (or quietly does nothing if the email is taken), and Cognito
 *    emails a verification code.
 * 2. `verifyEmailCode` signs in to Cognito with that code, which proves the patient owns the email.
 * 3. `choosePatientPassword` sets the password the patient picks. It goes from the browser straight to
 *    Cognito and is never sent to the backend.
 *
 * About the "verification code": the backend creates the account with Cognito's AdminCreateUser, and
 * that API always emails a one-time *temporary password*, not a numeric code. Cognito lets the patient
 * sign in with it exactly once, after which a new password must be chosen. That is why step 2 is a
 * sign in. The patient-facing wording calls it a verification code, which is what it does for them.
 *
 * Nothing here may produce output that differs based on whether an account already exists.
 */

/**
 * Shown on the verification step if the backend's response has no message (it normally sends this same
 * text). Doubles as the hint for people who may already have an account.
 */
export const VERIFY_EMAIL_INSTRUCTIONS =
  'If this email can be used for a new account, we have emailed it a verification code. ' +
  'Enter it below to verify your email. If no email arrives and you may have created an account ' +
  'before, use Forgot Password to reset your password instead.';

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
 * Step 1: asks the backend to create the patient account. There is deliberately no password parameter.
 *
 * @param details The trimmed first name, last name and email.
 * @returns The backend's generic message, identical for new and existing emails.
 * @throws An Error with a user-facing message if the backend rejects the request or cannot be reached.
 */
export const startPatientSignUp = async (
  details: PatientSignUpDetails,
): Promise<string> => {
  try {
    const response = await apiClient.signUpPatient(details);
    return typeof response?.message === 'string'
      ? response.message
      : VERIFY_EMAIL_INSTRUCTIONS;
  } catch (cause) {
    throw new Error(getStartSignUpErrorMessage(cause));
  }
};

/**
 * Maps a failed sign up request to a user-facing message. The backend's messages for 400, 429, 500
 * and 502 are written for patients, so they are shown as is.
 *
 * @param error The thrown value.
 * @returns The message to display.
 */
export const getStartSignUpErrorMessage = (error: unknown): string => {
  if (!axios.isAxiosError(error) || !error.response) {
    return GENERIC_ERROR_MESSAGE;
  }
  const message = (error.response.data as { message?: unknown } | undefined)
    ?.message;
  if (Array.isArray(message)) {
    // ValidationPipe errors: one message per invalid field.
    return message.join(' ');
  }
  return typeof message === 'string' ? message : GENERIC_ERROR_MESSAGE;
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
 * Step 3: sets the password the patient chose, completing Cognito's challenge from step 2. On success the
 * patient is signed in to Cognito; the caller then loads their identity from the backend.
 *
 * If the challenge from step 2 is gone (the patient took longer than Cognito's ~3 minute window, or the
 * page lost Amplify's state), the code is verified again and the password set once more. The code stays
 * valid for days, so this is invisible to the patient.
 *
 * @param email The email the patient signed up with.
 * @param code The verification code from step 2, needed only for that retry.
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

/**
 * Maps a Cognito error from the verification or password step to a user-facing message. An unknown
 * account and a wrong code share a message, so the wording never reveals whether the account exists.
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
