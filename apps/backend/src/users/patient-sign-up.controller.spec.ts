jest.mock('../utils/env', () => ({
  envUtility: {
    REGION: 'us-east-2',
    AUTH_COGNITO_USER_POOL_ID: 'us-east-2_test',
    AWS_ACCESS_KEY_ID: 'test-key',
    AWS_SECRET_ACCESS_KEY: 'test-secret',
  },
}));

import {
  ArgumentMetadata,
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
  PipeTransform,
} from '@nestjs/common';
import {
  GUARDS_METADATA,
  HTTP_CODE_METADATA,
  ROUTE_ARGS_METADATA,
} from '@nestjs/common/constants';
import { PatientSignUpController } from './patient-sign-up.controller';
import { PatientSignUpService } from './patient-sign-up.service';
import { PatientSignUpDto } from './dto/patient-sign-up.dto';
import { PATIENT_SIGN_UP_ACCEPTED_MESSAGE } from './dto/patient-sign-up.response';
import { Status } from './types';

/**
 * Unit tests for POST /sign-up/patient.
 * PatientSignUpService is mocked. The request body runs through the exact
 * ValidationPipe declared on the route, so these tests fail if its options change.
 */
describe('PatientSignUpController', () => {
  let service: { signUp: jest.Mock };
  let controller: PatientSignUpController;

  const handler = PatientSignUpController.prototype.signUpPatient;
  const valid = {
    email: 'pat.patient@example.com',
    firstName: 'Pat',
    lastName: 'Patient',
  };

  /** The ValidationPipe attached to the route's @Body() parameter. */
  const bodyPipe = (): PipeTransform => {
    const args = Reflect.getMetadata(
      ROUTE_ARGS_METADATA,
      PatientSignUpController,
      'signUpPatient',
    ) as Record<string, { pipes: PipeTransform[] }>;
    const [param] = Object.values(args);
    return param.pipes[0];
  };

  const bodyMetadata: ArgumentMetadata = {
    type: 'body',
    metatype: PatientSignUpDto,
    data: undefined,
  };

  /** Runs a raw body through the route's pipe, like Nest does before calling the handler. */
  const validate = (body: unknown) => bodyPipe().transform(body, bodyMetadata);

  /** Returns the validation messages for a body the pipe rejects. */
  async function rejectionMessages(body: unknown): Promise<string[]> {
    try {
      await validate(body);
    } catch (err) {
      expect(err).toBeInstanceOf(BadRequestException);
      const response = (err as BadRequestException).getResponse() as {
        message: string[];
      };
      return response.message;
    }
    throw new Error('Expected the body to be rejected.');
  }

  beforeEach(() => {
    service = {
      signUp: jest
        .fn()
        .mockResolvedValue({ message: PATIENT_SIGN_UP_ACCEPTED_MESSAGE }),
    };
    controller = new PatientSignUpController(
      service as unknown as PatientSignUpService,
    );
  });

  describe('route setup', () => {
    it('is public: no auth or role guards', () => {
      expect(Reflect.getMetadata(GUARDS_METADATA, handler)).toBeUndefined();
      expect(
        Reflect.getMetadata(GUARDS_METADATA, PatientSignUpController),
      ).toBeUndefined();
    });

    it('answers 202 Accepted', () => {
      expect(Reflect.getMetadata(HTTP_CODE_METADATA, handler)).toBe(
        HttpStatus.ACCEPTED,
      );
    });
  });

  describe('delegation', () => {
    it('passes the validated DTO to the service and returns its generic message', async () => {
      const dto = (await validate(valid)) as PatientSignUpDto;

      await expect(controller.signUpPatient(dto)).resolves.toEqual({
        message: PATIENT_SIGN_UP_ACCEPTED_MESSAGE,
      });
      expect(service.signUp).toHaveBeenCalledWith(dto);
    });

    it('propagates service failures (e.g. a rolled-back database error)', async () => {
      service.signUp.mockRejectedValue(
        new InternalServerErrorException('rolled back'),
      );

      await expect(
        controller.signUpPatient(valid as PatientSignUpDto),
      ).rejects.toBeInstanceOf(InternalServerErrorException);
    });
  });

  describe('body validation', () => {
    it('trims the names and trims and lowercases the email', async () => {
      const dto = await validate({
        email: '  Pat.Patient@Example.COM ',
        firstName: '  Pat ',
        lastName: ' Patient  ',
      });

      expect(dto).toBeInstanceOf(PatientSignUpDto);
      expect(dto).toEqual(valid);
    });

    it.each([
      ['an empty body', {}],
      ['empty strings', { email: '', firstName: '', lastName: '' }],
      ['whitespace only', { email: '   ', firstName: '   ', lastName: '   ' }],
    ])('rejects %s, naming every field', async (_label, body) => {
      const messages = (await rejectionMessages(body)).join(' ');

      expect(messages).toContain('email must be a valid email address');
      expect(messages).toContain('firstName must not be blank');
      expect(messages).toContain('lastName must not be blank');
    });

    it.each([
      'not-an-email',
      'pat@',
      '@example.com',
      'pat@example',
      'pat patient@example.com',
      'pat@@example.com',
    ])('rejects the malformed email %p', async (email) => {
      expect(await rejectionMessages({ ...valid, email })).toContain(
        'email must be a valid email address',
      );
    });

    it('rejects non-string names', async () => {
      const messages = await rejectionMessages({
        ...valid,
        firstName: 42,
        lastName: null,
      });

      expect(messages.join(' ')).toMatch(/firstName/);
      expect(messages.join(' ')).toMatch(/lastName/);
    });

    it('rejects names over 100 characters', async () => {
      expect(
        (
          await rejectionMessages({ ...valid, firstName: 'a'.repeat(101) })
        ).join(' '),
      ).toMatch(/firstName/);
    });

    it.each([
      ['role', Status.ADMIN],
      ['role', Status.COMMUNITY_STAFF],
      ['status', Status.ADMIN],
      ['status', Status.PATIENT],
    ])(
      'rejects a %s field (%s): this endpoint can only create patients',
      async (field, value) => {
        expect(await rejectionMessages({ ...valid, [field]: value })).toContain(
          `property ${field} should not exist`,
        );
      },
    );

    it('rejects a password field: passwords only ever go to Cognito', async () => {
      expect(
        await rejectionMessages({ ...valid, password: 'Secret-password1!' }),
      ).toContain('property password should not exist');
    });

    it('does not call the service when validation fails', async () => {
      await rejectionMessages({ ...valid, role: Status.ADMIN });

      expect(service.signUp).not.toHaveBeenCalled();
    });
  });
});
