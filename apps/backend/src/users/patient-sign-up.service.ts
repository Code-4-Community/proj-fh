import {
  BadGatewayException,
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  UserStatusType,
  UserType,
} from '@aws-sdk/client-cognito-identity-provider';
import { User } from './user.entity';
import { Status } from './types';
import {
  CognitoAdminService,
  CognitoUserLookup,
  awsErrorInfo,
} from './cognito-admin.service';
import { PatientSignUpDto } from './dto/patient-sign-up.dto';
import {
  PATIENT_SIGN_UP_ACCEPTED_MESSAGE,
  PatientSignUpResponse,
} from './dto/patient-sign-up.response';

/** Cognito status of an account whose emailed code has not been used to set a password yet. */
const FORCE_CHANGE_PASSWORD = UserStatusType.FORCE_CHANGE_PASSWORD;

/** What already exists for an email, in each store. */
type ExistingAccounts = {
  /** The database row with this email, if any. */
  inDatabase: User | null;
  /** Whether Cognito has an account for this email, and its status if so. */
  cognito: CognitoUserLookup;
};

/** Shown for any failure we cannot explain to the patient more specifically. */
const GENERIC_FAILURE_MESSAGE =
  'We could not create your account right now. Please try again later.';

/**
 * Signs up a patient: creates them in Cognito first, then in the database.
 *
 * How the whole flow keeps the password away from the backend and verifies the email:
 * 1. The browser sends only first name, last name, and email to `signUp`.
 * 2. Cognito creates the account and emails a one-time code it generated. (AdminCreateUser
 *    always sends a "temporary password"; patients see it called a verification code.)
 *    The backend never sends, sees, or stores any password or code.
 * 3. The browser signs in to Cognito with that code, which proves the patient owns
 *    the inbox. The patient then chooses a password, which the browser gives
 *    straight to Cognito. Until then the account cannot be used.
 *
 * Guarantees:
 * - The role is always {@link Status.PATIENT}. It is hard-coded here, and the
 *   DTO has no field that could change it.
 * - No partial state: if Cognito fails, nothing is written to the database; if
 *   the database fails, the new Cognito user is deleted again.
 * - No account enumeration: an email that already belongs to any user (in the
 *   database or in Cognito) gets the same response as a brand-new one, and no
 *   account is created or changed.
 */
@Injectable()
export class PatientSignUpService {
  private readonly logger = new Logger(PatientSignUpService.name);

  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
    private readonly cognito: CognitoAdminService,
  ) {}

  /**
   * Creates a patient account, or quietly does nothing if the email is taken.
   *
   * @param dto Validated first name, last name, and email.
   * @returns The same generic message for new and existing emails.
   * @throws {BadRequestException} If Cognito rejects the email.
   * @throws {HttpException} 429 if Cognito's email or request limit is reached.
   * @throws {BadGatewayException} If Cognito could not deliver the email (nothing is kept).
   * @throws {InternalServerErrorException} If a lookup fails, Cognito fails
   * unexpectedly, or the database save fails (the Cognito user is rolled back).
   */
  async signUp(dto: PatientSignUpDto): Promise<PatientSignUpResponse> {
    // The DTO already normalizes these; this guards direct callers.
    const email = dto.email.trim().toLowerCase();
    const firstName = dto.firstName.trim();
    const lastName = dto.lastName.trim();

    if (!email || !firstName || !lastName) {
      throw new BadRequestException(
        'firstName, lastName and email are required.',
      );
    }

    const existing = await this.findExistingAccount(email);
    if (existing.inDatabase || existing.cognito.kind === 'found') {
      await this.handleExistingAccount(email, existing);
      return this.accepted();
    }

    const cognitoUser = await this.createCognitoUser(email);
    if (cognitoUser === 'already-exists') {
      // Someone created this account between our check and the create call.
      return this.accepted();
    }
    const cognitoUsername = cognitoUser.Username ?? email;

    if (cognitoUser.UserStatus !== FORCE_CHANGE_PASSWORD) {
      // Without the forced password change the patient could never prove they
      // own the email, so do not keep an account in any other state.
      await this.rollbackCognitoUser(
        cognitoUsername,
        email,
        `unexpected Cognito status ${cognitoUser.UserStatus}`,
      );
      throw new InternalServerErrorException(GENERIC_FAILURE_MESSAGE);
    }

    await this.savePatient(email, firstName, lastName, cognitoUsername);
    return this.accepted();
  }

  /** The one response every accepted sign up gets, new or existing email. */
  private accepted(): PatientSignUpResponse {
    return { message: PATIENT_SIGN_UP_ACCEPTED_MESSAGE };
  }

  /**
   * Checks both stores for the email. Either store having it means the email
   * is taken. Matching is case-insensitive, like Cognito's usernames.
   *
   * @throws {InternalServerErrorException} If either lookup fails, so we never
   * create an account we could not check for.
   */
  private async findExistingAccount(email: string): Promise<ExistingAccounts> {
    let inDatabase: User | null;
    try {
      inDatabase = await this.repo
        .createQueryBuilder('u')
        .where('LOWER(u.email) = :email', { email })
        .getOne();
    } catch (err) {
      this.logger.error({
        msg: 'Database lookup failed during patient sign up',
        errorMessage: (err as Error)?.message,
      });
      throw new InternalServerErrorException(GENERIC_FAILURE_MESSAGE);
    }

    let cognito: CognitoUserLookup;
    try {
      cognito = await this.cognito.lookUpUser(email);
    } catch (err) {
      this.logger.error({
        msg: 'Cognito AdminGetUser failed during patient sign up',
        ...awsErrorInfo(err),
      });
      throw new InternalServerErrorException(GENERIC_FAILURE_MESSAGE);
    }

    return { inDatabase, cognito };
  }

  /**
   * Handles a sign up for an email that is already taken. Nothing is created,
   * and the caller returns the generic response either way.
   *
   * The one thing we do is help a patient who signed up before but never used
   * their emailed code (it expires after a few days): Cognito emails them a
   * fresh one. That only happens for an existing *patient* still in
   * FORCE_CHANGE_PASSWORD, so this can never touch a staff or admin invite.
   * Failures are logged and swallowed, because surfacing them would reveal
   * that the account exists.
   */
  private async handleExistingAccount(
    email: string,
    existing: ExistingAccounts,
  ): Promise<void> {
    const isUnfinishedPatient =
      existing.inDatabase?.status === Status.PATIENT &&
      existing.cognito.kind === 'found' &&
      existing.cognito.status === FORCE_CHANGE_PASSWORD;

    if (!isUnfinishedPatient) {
      this.logger.log({
        msg: 'Patient sign up for an email that already has an account; nothing was created',
        inDatabase: existing.inDatabase !== null,
        cognitoStatus:
          existing.cognito.kind === 'found'
            ? existing.cognito.status
            : 'not-found',
      });
      return;
    }

    try {
      await this.cognito.resendInvitation(email);
      this.logger.log({
        msg: 'Resent the verification code to a patient who had not finished sign up',
        userId: existing.inDatabase?.id,
      });
    } catch (err) {
      this.logger.warn({
        msg: 'Could not resend the verification code to an unfinished patient sign up',
        userId: existing.inDatabase?.id,
        ...awsErrorInfo(err),
      });
    }
  }

  /**
   * Creates the Cognito user. Nothing has been written to the database yet, so
   * a failure here leaves nothing behind (a half-created user is deleted).
   *
   * @returns the new Cognito user, or `'already-exists'` if Cognito says the
   * email was taken in the meantime.
   */
  private async createCognitoUser(
    email: string,
  ): Promise<UserType | 'already-exists'> {
    try {
      return await this.cognito.createInvitedUser(email);
    } catch (err) {
      const info = awsErrorInfo(err);
      if (info.errorName === 'UsernameExistsException') {
        return 'already-exists';
      }
      this.logger.error({
        msg: 'Cognito AdminCreateUser failed during patient sign up',
        ...info,
      });

      // AWS does not clearly document whether the user exists after a delivery
      // failure, so remove it if it does. Rollback ignores "not found".
      if (info.errorName === 'CodeDeliveryFailureException') {
        await this.rollbackCognitoUser(
          email,
          email,
          'email could not be delivered',
        );
      }
      throw this.toCognitoCreateError(info.errorName);
    }
  }

  /**
   * Inserts the patient row. If it fails, the Cognito user is deleted so the
   * two stores stay in sync, and the request fails.
   */
  private async savePatient(
    email: string,
    firstName: string,
    lastName: string,
    cognitoUsername: string,
  ): Promise<void> {
    try {
      await this.repo.insert({
        email,
        firstName,
        lastName,
        // Hard-coded: this flow can only ever create patients.
        status: Status.PATIENT,
      });
    } catch (err) {
      this.logger.error({
        msg: 'Database save failed after the Cognito user was created; rolling back Cognito',
        cognitoUsername,
        errorMessage: (err as Error)?.message,
      });
      await this.rollbackCognitoUser(
        cognitoUsername,
        email,
        'database save failed',
      );
      throw new InternalServerErrorException(
        'We could not create your account, so nothing was saved. Any email you received ' +
          'from us for this attempt will not work. Please try signing up again.',
      );
    }
  }

  /**
   * Deletes a Cognito user created during a failed sign up. Never throws, so
   * the caller's original error is what the client sees. A user that is
   * already gone counts as rolled back.
   */
  private async rollbackCognitoUser(
    cognitoUsername: string,
    email: string,
    reason: string,
  ): Promise<void> {
    try {
      await this.cognito.deleteUser(cognitoUsername);
      this.logger.warn({
        msg: 'Rolled back patient Cognito user',
        cognitoUsername,
        reason,
      });
    } catch (err) {
      const info = awsErrorInfo(err);
      if (info.errorName === 'UserNotFoundException') {
        return; // Nothing to roll back.
      }
      this.logger.error({
        msg: 'ROLLBACK FAILED: a Cognito user exists with no database record. Delete it manually in the Cognito console.',
        email,
        cognitoUsername,
        userPoolId: this.cognito.userPoolId,
        reason,
        ...info,
      });
    }
  }

  /** Maps AdminCreateUser errors to patient-facing HTTP errors. */
  private toCognitoCreateError(errorName: string | undefined): HttpException {
    switch (errorName) {
      case 'InvalidParameterException':
        return new BadRequestException('That email address cannot be used.');
      case 'LimitExceededException':
      case 'TooManyRequestsException':
        return new HttpException(
          'Too many sign ups right now. Please try again later.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      case 'CodeDeliveryFailureException':
        return new BadGatewayException(
          'We could not send an email to that address, so no account was created. Check the address and try again.',
        );
      default:
        return new InternalServerErrorException(GENERIC_FAILURE_MESSAGE);
    }
  }
}
