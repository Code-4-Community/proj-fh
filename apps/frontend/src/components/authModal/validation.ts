import {
  PASSWORD_REQUIREMENTS_MESSAGE,
  getPasswordPolicyViolations,
} from '../../auth/passwordReset';

/**
 * Client-side form checks shared by the authentication views. Each function returns the message to show
 * under the field, or `undefined` when the value is fine. Cognito stays the source of truth: a value that
 * passes here can still be rejected by the server.
 */

/** Deliberately loose: something@something.tld. Real verification happens when the email is used. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Checks that a required text field has something in it.
 *
 * @param value The raw field value.
 * @param message The message to show when it is blank.
 * @returns The message when the value is blank, otherwise undefined.
 */
export const validateRequired = (
  value: string,
  message: string,
): string | undefined => (value.trim() === '' ? message : undefined);

/**
 * Checks that a required email field is filled in and looks like an email address.
 *
 * @param value The raw field value.
 * @returns A message for a blank or malformed email, otherwise undefined.
 */
export const validateEmail = (value: string): string | undefined => {
  if (value.trim() === '') return 'Enter your email.';
  return EMAIL_PATTERN.test(value.trim())
    ? undefined
    : 'Enter a valid email address.';
};

/**
 * Checks a new password against the pool's password policy.
 *
 * @param password The candidate password.
 * @returns The full requirements message when any rule fails, a prompt when blank, otherwise undefined.
 */
export const validateNewPassword = (password: string): string | undefined => {
  if (password === '') return 'Enter a password.';
  return getPasswordPolicyViolations(password).length > 0
    ? PASSWORD_REQUIREMENTS_MESSAGE
    : undefined;
};

/**
 * Checks that the confirmation field repeats the password.
 *
 * @param password The password typed in the first field.
 * @param confirmation The value of the confirmation field.
 * @returns A message when the confirmation is blank or different, otherwise undefined.
 */
export const validatePasswordConfirmation = (
  password: string,
  confirmation: string,
): string | undefined => {
  if (confirmation === '') return 'Re-enter your password.';
  return password === confirmation ? undefined : 'The passwords do not match.';
};

/**
 * Whether a map of field errors contains at least one message.
 *
 * @param errors Field name to message, with `undefined` for valid fields.
 * @returns True when any field has an error.
 */
export const hasErrors = (
  errors: Record<string, string | undefined>,
): boolean => Object.values(errors).some((message) => message !== undefined);
