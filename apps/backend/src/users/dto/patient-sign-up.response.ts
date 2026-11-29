import { ApiProperty } from '@nestjs/swagger';

/**
 * The one message every accepted patient sign up returns.
 *
 * It is the same whether a new account was created or the email already
 * belongs to someone, so the endpoint cannot be used to find out which emails
 * have accounts. It points people who may already have an account to the
 * Forgot Password flow.
 */
export const PATIENT_SIGN_UP_ACCEPTED_MESSAGE =
  'If this email can be used for a new account, we have emailed it a temporary password. ' +
  'Enter it on the next step to verify your email. If no email arrives and you may have ' +
  'created an account before, use Forgot Password to reset your password instead.';

/**
 * Success response for POST /sign-up/patient. Deliberately contains no user
 * details, ids, or account status, so it is identical for new and existing emails.
 */
export class PatientSignUpResponse {
  @ApiProperty({ example: PATIENT_SIGN_UP_ACCEPTED_MESSAGE })
  message!: string;
}
