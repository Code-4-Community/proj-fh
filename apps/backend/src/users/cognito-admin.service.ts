import { Injectable } from '@nestjs/common';
import {
  AdminCreateUserCommand,
  AdminDeleteUserCommand,
  AdminGetUserCommand,
  CognitoIdentityProviderClient,
  UserStatusType,
  UserType,
} from '@aws-sdk/client-cognito-identity-provider';
import { envUtility } from '../utils/env';

/**
 * Pulls loggable, secret-free details out of an AWS SDK error.
 * awsRequestId lets AWS support trace the exact call.
 */
export function awsErrorInfo(err: unknown) {
  const e = err as {
    name?: string;
    message?: string;
    $metadata?: { requestId?: string };
  };
  return {
    errorName: e?.name,
    errorMessage: e?.message,
    awsRequestId: e?.$metadata?.requestId,
  };
}

/**
 * The outcome of looking an email up in the user pool. "Not found" is a normal,
 * expected answer, so it gets its own explicit case instead of `null` (which
 * would look the same as a bug that returned nothing).
 */
export type CognitoUserLookup =
  | { kind: 'not-found' }
  | {
      kind: 'found';
      /** e.g. FORCE_CHANGE_PASSWORD (never signed in) or CONFIRMED (active). */
      status: UserStatusType;
    };

/**
 * Thin wrapper around the Cognito admin APIs used to invite staff and sign up patients.
 * The backend never sends, generates, or receives a password through this class.
 */
@Injectable()
export class CognitoAdminService {
  readonly userPoolId = envUtility.AUTH_COGNITO_USER_POOL_ID;

  private readonly client = new CognitoIdentityProviderClient({
    region: envUtility.REGION,
    credentials: {
      accessKeyId: envUtility.AWS_ACCESS_KEY_ID,
      secretAccessKey: envUtility.AWS_SECRET_ACCESS_KEY,
    },
  });

  /**
   * Returns true if the pool already has this user.
   * The pool's usernames are case-insensitive, so the lookup is too.
   * @throws any Cognito error other than UserNotFoundException.
   */
  async userExists(email: string): Promise<boolean> {
    return (await this.lookUpUser(email)).kind === 'found';
  }

  /**
   * Looks up the Cognito account for this email.
   * The pool's usernames are case-insensitive, so the lookup is too.
   *
   * @param email The email (Cognito username) to look up.
   * @returns `{ kind: 'not-found' }` if the pool has no such user, otherwise
   * `{ kind: 'found', status }` with the account's Cognito status.
   * @throws any Cognito error other than UserNotFoundException.
   */
  async lookUpUser(email: string): Promise<CognitoUserLookup> {
    try {
      const result = await this.client.send(
        new AdminGetUserCommand({ UserPoolId: this.userPoolId, Username: email }),
      );
      // AdminGetUser always returns a status for an existing user; UNKNOWN is
      // Cognito's own value for a status it cannot report.
      return { kind: 'found', status: result.UserStatus ?? 'UNKNOWN' };
    } catch (err) {
      if (awsErrorInfo(err).errorName === 'UserNotFoundException') {
        return { kind: 'not-found' };
      }
      throw err;
    }
  }

  /**
   * Creates the user and has Cognito email them a temporary password.
   * TemporaryPassword is omitted so Cognito generates it.
   * MessageAction is omitted so Cognito sends the invitation.
   */
  async createInvitedUser(email: string): Promise<UserType> {
    const result = await this.client.send(
      new AdminCreateUserCommand({
        UserPoolId: this.userPoolId,
        Username: email,
        UserAttributes: [
          { Name: 'email', Value: email },
          { Name: 'email_verified', Value: 'true' },
        ],
        DesiredDeliveryMediums: ['EMAIL'],
      }),
    );

    if (!result.User) {
      throw new Error('AdminCreateUser returned no user.');
    }
    return result.User;
  }

  /**
   * Has Cognito email a fresh temporary password to a user whose account is
   * still in `FORCE_CHANGE_PASSWORD`. Cognito generates the password; the
   * backend never sees it. Used when a patient who never finished sign up
   * tries to sign up again.
   *
   * @param email The email (Cognito username) of the existing account.
   * @throws any Cognito error, e.g. UnsupportedUserStateException if the user
   * already set a password.
   */
  async resendInvitation(email: string): Promise<void> {
    await this.client.send(
      new AdminCreateUserCommand({
        UserPoolId: this.userPoolId,
        Username: email,
        MessageAction: 'RESEND',
        DesiredDeliveryMediums: ['EMAIL'],
      }),
    );
  }

  /** Deletes a user from the pool. Used only to roll back a failed invite or patient sign up. */
  async deleteUser(username: string): Promise<void> {
    await this.client.send(
      new AdminDeleteUserCommand({ UserPoolId: this.userPoolId, Username: username }),
    );
  }
}