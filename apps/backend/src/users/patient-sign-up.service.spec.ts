import { HttpException, Logger } from '@nestjs/common';
import { Repository } from 'typeorm';

jest.mock('../utils/env', () => ({
  envUtility: {
    REGION: 'us-east-2',
    AUTH_COGNITO_USER_POOL_ID: 'us-east-2_test',
    AWS_ACCESS_KEY_ID: 'test-key',
    AWS_SECRET_ACCESS_KEY: 'test-secret',
  },
}));

import { PatientSignUpService } from './patient-sign-up.service';
import { CognitoAdminService } from './cognito-admin.service';
import { User } from './user.entity';
import { Status } from './types';
import { PatientSignUpDto } from './dto/patient-sign-up.dto';
import { PATIENT_SIGN_UP_ACCEPTED_MESSAGE } from './dto/patient-sign-up.response';

/**
 * Unit tests for PatientSignUpService.
 * The repository and Cognito are mocked, so no database or AWS access is needed.
 */

/** Builds an error shaped like an AWS SDK error. */
const awsError = (name: string) =>
  Object.assign(new Error(`${name} from Cognito`), {
    name,
    $metadata: { requestId: 'aws-req-1' },
  });

/** Returns the HTTP status a rejected promise carries. */
async function statusOf(promise: Promise<unknown>): Promise<number> {
  try {
    await promise;
  } catch (err) {
    return (err as HttpException).getStatus();
  }
  throw new Error('Expected the promise to reject.');
}

describe('PatientSignUpService', () => {
  let service: PatientSignUpService;
  let queryBuilder: { where: jest.Mock; getOne: jest.Mock };
  let repo: { createQueryBuilder: jest.Mock; insert: jest.Mock };
  let cognito: {
    userPoolId: string;
    lookUpUser: jest.Mock;
    createInvitedUser: jest.Mock;
    resendInvitation: jest.Mock;
    deleteUser: jest.Mock;
  };
  let loggerError: jest.SpyInstance;

  const dto: PatientSignUpDto = {
    email: '  Pat.Patient@Example.com ',
    firstName: ' Pat ',
    lastName: ' Patient ',
  };
  const accepted = { message: PATIENT_SIGN_UP_ACCEPTED_MESSAGE };

  beforeEach(() => {
    queryBuilder = {
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null),
    };
    repo = {
      createQueryBuilder: jest.fn(() => queryBuilder),
      insert: jest.fn().mockResolvedValue({ identifiers: [{ id: 7 }] }),
    };
    cognito = {
      userPoolId: 'us-east-2_test',
      lookUpUser: jest.fn().mockResolvedValue({ kind: 'not-found' }),
      createInvitedUser: jest.fn().mockResolvedValue({
        Username: 'cognito-sub-123',
        UserStatus: 'FORCE_CHANGE_PASSWORD',
      }),
      resendInvitation: jest.fn().mockResolvedValue(undefined),
      deleteUser: jest.fn().mockResolvedValue(undefined),
    };
    loggerError = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
    jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);

    service = new PatientSignUpService(
      repo as unknown as Repository<User>,
      cognito as unknown as CognitoAdminService,
    );
  });

  afterEach(() => jest.restoreAllMocks());

  describe('successful sign up', () => {
    it('creates the Cognito user, then a PATIENT row, and returns the generic message', async () => {
      await expect(service.signUp(dto)).resolves.toEqual(accepted);

      expect(cognito.createInvitedUser).toHaveBeenCalledWith(
        'pat.patient@example.com',
      );
      expect(repo.insert).toHaveBeenCalledWith({
        email: 'pat.patient@example.com',
        firstName: 'Pat',
        lastName: 'Patient',
        status: Status.PATIENT,
      });
      // Cognito must succeed before the database is touched.
      expect(
        cognito.createInvitedUser.mock.invocationCallOrder[0],
      ).toBeLessThan(repo.insert.mock.invocationCallOrder[0]);
      expect(cognito.deleteUser).not.toHaveBeenCalled();
    });

    it('always saves the PATIENT status, even if a caller smuggles a role onto the DTO', async () => {
      const sneaky = { ...dto, role: Status.ADMIN, status: Status.ADMIN };

      await service.signUp(sneaky as unknown as PatientSignUpDto);

      expect(repo.insert).toHaveBeenCalledWith(
        expect.objectContaining({ status: Status.PATIENT }),
      );
    });

    it('checks the database case-insensitively', async () => {
      await service.signUp(dto);

      expect(queryBuilder.where).toHaveBeenCalledWith(
        'LOWER(u.email) = :email',
        {
          email: 'pat.patient@example.com',
        },
      );
    });

    it('never returns user details, ids or secrets', async () => {
      const result = await service.signUp(dto);

      expect(Object.keys(result)).toEqual(['message']);
    });
  });

  describe('empty inputs', () => {
    it.each([
      ['email', { ...dto, email: '   ' }],
      ['firstName', { ...dto, firstName: '' }],
      ['lastName', { ...dto, lastName: '  ' }],
    ])(
      'rejects a blank %s with 400 before touching Cognito or the database',
      async (_field, body) => {
        expect(await statusOf(service.signUp(body))).toBe(400);
        expect(cognito.lookUpUser).not.toHaveBeenCalled();
        expect(cognito.createInvitedUser).not.toHaveBeenCalled();
        expect(repo.insert).not.toHaveBeenCalled();
      },
    );
  });

  describe('existing emails (no account enumeration)', () => {
    it('returns the same message and creates nothing when the email is in the database', async () => {
      queryBuilder.getOne.mockResolvedValue({
        id: 1,
        status: Status.COMMUNITY_STAFF,
      });
      cognito.lookUpUser.mockResolvedValue({
        kind: 'found',
        status: 'CONFIRMED',
      });

      await expect(service.signUp(dto)).resolves.toEqual(accepted);
      expect(cognito.createInvitedUser).not.toHaveBeenCalled();
      expect(cognito.resendInvitation).not.toHaveBeenCalled();
      expect(repo.insert).not.toHaveBeenCalled();
    });

    it('returns the same message and creates nothing when the email is only in Cognito', async () => {
      cognito.lookUpUser.mockResolvedValue({
        kind: 'found',
        status: 'CONFIRMED',
      });

      await expect(service.signUp(dto)).resolves.toEqual(accepted);
      expect(cognito.createInvitedUser).not.toHaveBeenCalled();
      expect(repo.insert).not.toHaveBeenCalled();
    });

    it('resends the verification code to a patient who never finished signing up', async () => {
      queryBuilder.getOne.mockResolvedValue({ id: 3, status: Status.PATIENT });
      cognito.lookUpUser.mockResolvedValue({
        kind: 'found',
        status: 'FORCE_CHANGE_PASSWORD',
      });

      await expect(service.signUp(dto)).resolves.toEqual(accepted);
      expect(cognito.resendInvitation).toHaveBeenCalledWith(
        'pat.patient@example.com',
      );
      expect(cognito.createInvitedUser).not.toHaveBeenCalled();
      expect(repo.insert).not.toHaveBeenCalled();
    });

    it('never resends a staff invitation', async () => {
      queryBuilder.getOne.mockResolvedValue({
        id: 4,
        status: Status.COMMUNITY_STAFF,
      });
      cognito.lookUpUser.mockResolvedValue({
        kind: 'found',
        status: 'FORCE_CHANGE_PASSWORD',
      });

      await expect(service.signUp(dto)).resolves.toEqual(accepted);
      expect(cognito.resendInvitation).not.toHaveBeenCalled();
    });

    it('still returns the same message when the resend fails', async () => {
      queryBuilder.getOne.mockResolvedValue({ id: 3, status: Status.PATIENT });
      cognito.lookUpUser.mockResolvedValue({
        kind: 'found',
        status: 'FORCE_CHANGE_PASSWORD',
      });
      cognito.resendInvitation.mockRejectedValue(
        awsError('LimitExceededException'),
      );

      await expect(service.signUp(dto)).resolves.toEqual(accepted);
    });

    it('treats a Cognito UsernameExistsException race as an existing email', async () => {
      cognito.createInvitedUser.mockRejectedValue(
        awsError('UsernameExistsException'),
      );

      await expect(service.signUp(dto)).resolves.toEqual(accepted);
      expect(repo.insert).not.toHaveBeenCalled();
      expect(cognito.deleteUser).not.toHaveBeenCalled();
    });
  });

  describe('lookup failures', () => {
    it('fails with 500 and creates nothing when the database lookup fails', async () => {
      queryBuilder.getOne.mockRejectedValue(new Error('connection refused'));

      expect(await statusOf(service.signUp(dto))).toBe(500);
      expect(cognito.createInvitedUser).not.toHaveBeenCalled();
      expect(repo.insert).not.toHaveBeenCalled();
    });

    it('fails with 500 and creates nothing when the Cognito lookup fails', async () => {
      cognito.lookUpUser.mockRejectedValue(awsError('AccessDeniedException'));

      expect(await statusOf(service.signUp(dto))).toBe(500);
      expect(cognito.createInvitedUser).not.toHaveBeenCalled();
      expect(repo.insert).not.toHaveBeenCalled();
    });
  });

  describe('Cognito failures (nothing written to the database)', () => {
    it.each([
      ['InvalidParameterException', 400],
      ['LimitExceededException', 429],
      ['TooManyRequestsException', 429],
      ['InternalErrorException', 500],
    ])(
      'maps %s to %i and never writes to the database',
      async (name, status) => {
        cognito.createInvitedUser.mockRejectedValue(awsError(name));

        expect(await statusOf(service.signUp(dto))).toBe(status);
        expect(repo.insert).not.toHaveBeenCalled();
      },
    );

    it('deletes any half-created user when the email cannot be delivered', async () => {
      cognito.createInvitedUser.mockRejectedValue(
        awsError('CodeDeliveryFailureException'),
      );

      expect(await statusOf(service.signUp(dto))).toBe(502);
      expect(cognito.deleteUser).toHaveBeenCalledWith(
        'pat.patient@example.com',
      );
      expect(repo.insert).not.toHaveBeenCalled();
    });

    it('rolls back a Cognito user that is not in FORCE_CHANGE_PASSWORD', async () => {
      cognito.createInvitedUser.mockResolvedValue({
        Username: 'cognito-sub-123',
        UserStatus: 'CONFIRMED',
      });

      expect(await statusOf(service.signUp(dto))).toBe(500);
      expect(cognito.deleteUser).toHaveBeenCalledWith('cognito-sub-123');
      expect(repo.insert).not.toHaveBeenCalled();
    });
  });

  describe('database failures (Cognito rolled back)', () => {
    it('deletes the new Cognito user and fails with 500 when the insert fails', async () => {
      repo.insert.mockRejectedValue(new Error('duplicate key'));

      expect(await statusOf(service.signUp(dto))).toBe(500);
      expect(cognito.deleteUser).toHaveBeenCalledWith('cognito-sub-123');
      expect(repo.insert.mock.invocationCallOrder[0]).toBeLessThan(
        cognito.deleteUser.mock.invocationCallOrder[0],
      );
    });

    it('falls back to the email as the Cognito username for the rollback', async () => {
      cognito.createInvitedUser.mockResolvedValue({
        UserStatus: 'FORCE_CHANGE_PASSWORD',
      });
      repo.insert.mockRejectedValue(new Error('db down'));

      await statusOf(service.signUp(dto));
      expect(cognito.deleteUser).toHaveBeenCalledWith(
        'pat.patient@example.com',
      );
    });

    it('still returns the database error when the rollback itself fails, and logs for manual cleanup', async () => {
      repo.insert.mockRejectedValue(new Error('db down'));
      cognito.deleteUser.mockRejectedValue(awsError('InternalErrorException'));

      expect(await statusOf(service.signUp(dto))).toBe(500);
      expect(loggerError).toHaveBeenCalledWith(
        expect.objectContaining({
          msg: expect.stringContaining('ROLLBACK FAILED'),
          cognitoUsername: 'cognito-sub-123',
        }),
      );
    });

    it('treats a rollback of an already-deleted Cognito user as done', async () => {
      repo.insert.mockRejectedValue(new Error('db down'));
      cognito.deleteUser.mockRejectedValue(awsError('UserNotFoundException'));

      expect(await statusOf(service.signUp(dto))).toBe(500);
      expect(loggerError).not.toHaveBeenCalledWith(
        expect.objectContaining({
          msg: expect.stringContaining('ROLLBACK FAILED'),
        }),
      );
    });
  });
});
