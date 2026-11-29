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
 *    the PATIENT in Cognito and the database (or quietly does nothing if the email is taken) and Cognito
 *    emails a temporary password.
 * 2. `verifyEmailAndSetPassword` signs in to Cognito with that emailed temporary password, which proves
 *    the patient owns the email, then answers Cognito's new-password challenge with the password they
 *    chose in step 1. The chosen password goes from the browser straight to Cognito and is never sent
 *    to the backend.
 *
 * Nothing here may produce output that differs based on whether an account already exists.
 */

/**
 * Shown on the verification step if the backend's response has no message (it normally sends this same
 * text). Doubles as the hint for people who may already have an account.
 */
export const VERIFY_EMAIL_INSTRUCTIONS =
  'If this email can be used for a new account, we have emailed it a temporary password. ' +
  'Enter it below to verify your email. If no email arrives and you may have created an account ' +
  'before, use Forgot Password to reset your password instead.';

/** A wrong, expired or unusable temporary password. Worded the same whether or not the account exists. */
export const INVALID_TEMPORARY_PASSWORD_MESSAGE =
  'That temporary password is incorrect or has expired. Check your email, or sign up again to get a new one. ' +
  'If you already have an account, use Forgot Password instead.';

/** Shown when the browser still has someone signed in to Cognito. */
export const ALREADY_SIGNED_IN_MESSAGE =
  'Someone is already signed in on this browser. Sign out, then try again.';

/**
 * Reads the Cognito/Amplify error name (e.g. "NotAuthorizedException") off an unknown thrown value.
 */
const getErrorName = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && 'name' in error
    ? String((error as { name: unknown }).name)
    : undefined;

/**
 * Step 1: asks the backend to create the patient account. The password is deliberately not a parameter.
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
 * Step 2: verifies the email and sets the password, using Cognito only.
 *
 * Signs in with the temporary password Cognito emailed (only the inbox owner has it), then completes the
 * new-password challenge with the password the patient chose. On success the patient is signed in to
 * Cognito; the caller then loads their identity from the backend.
 *
 * @param email The email the patient signed up with.
 * @param temporaryPassword The temporary password from the email.
 * @param newPassword The password the patient chose on the sign up form.
 * @returns A promise that resolves once the patient is signed in.
 * @throws An Error with a user-facing message if Cognito rejects either step.
 */
export const verifyEmailAndSetPassword = async (
  email: string,
  temporaryPassword: string,
  newPassword: string,
): Promise<void> => {
  try {
    const result = await signInWithEmailPassword(email, temporaryPassword);
    // SIGNED_IN would mean the account already had a permanent password and the patient typed it.
    // They are signed in to their own account, so there is nothing left to set.
    if (result.kind === 'NEW_PASSWORD_REQUIRED') {
      await completeNewPasswordChallenge(newPassword);
    }
  } catch (cause) {
    throw new Error(getVerifyEmailErrorMessage(cause));
  }
};

/**
 * Maps a Cognito error from the verification step to a user-facing message. An unknown account and a
 * wrong temporary password share a message, so the wording never reveals whether the account exists.
 *
 * @param error The thrown value.
 * @returns The message to display.
 */
export const getVerifyEmailErrorMessage = (error: unknown): string => {
  switch (getErrorName(error)) {
    case 'NotAuthorizedException':
    case 'UserNotFoundException':
    case 'CodeMismatchException':
    case 'ExpiredCodeException':
      return INVALID_TEMPORARY_PASSWORD_MESSAGE;
    case 'InvalidPasswordException':
      return `${PASSWORD_REQUIREMENTS_MESSAGE} Go back and choose another password.`;
    case 'LimitExceededException':
    case 'TooManyRequestsException':
      return TOO_MANY_ATTEMPTS_MESSAGE;
    case 'UserAlreadyAuthenticatedException':
      return ALREADY_SIGNED_IN_MESSAGE;
    default:
      return GENERIC_ERROR_MESSAGE;
  }
};
