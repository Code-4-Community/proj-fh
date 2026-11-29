/**
 * Helper text shown under every new-password field. It mirrors the pool's password policy
 * (see PASSWORD_RULES in auth/passwordReset.ts); keep the two in sync.
 */
export const PASSWORD_HINT =
  'Must be at least 8 characters long, 1 lowercase, 1 uppercase, 1 number, 1 symbol';

/** Shown on the Log In view after a password reset completes. */
export const PASSWORD_CHANGED_NOTICE =
  'Your password was changed. Please log in again.';
