import { AxiosError } from 'axios';
import { confirmSignIn, signIn } from 'aws-amplify/auth';
import apiClient from '../api/apiClient';
import {
  ALREADY_SIGNED_IN_MESSAGE,
  INVALID_TEMPORARY_PASSWORD_MESSAGE,
  VERIFY_EMAIL_INSTRUCTIONS,
  startPatientSignUp,
  verifyEmailAndSetPassword,
} from './patientSignUp';
import {
  GENERIC_ERROR_MESSAGE,
  PASSWORD_REQUIREMENTS_MESSAGE,
  TOO_MANY_ATTEMPTS_MESSAGE,
} from './passwordReset';

/**
 * Unit tests for the patient sign up flow. Amplify's Cognito calls and the backend API client are
 * mocked at the module boundary, so these run the real `auth/cognito.ts` wrappers and check exactly
 * what reaches Cognito and what reaches the backend.
 */

jest.mock('aws-amplify/auth', () => ({
  confirmResetPassword: jest.fn(),
  confirmSignIn: jest.fn(),
  fetchAuthSession: jest.fn(),
  fetchUserAttributes: jest.fn(),
  getCurrentUser: jest.fn(),
  resetPassword: jest.fn(),
  signIn: jest.fn(),
  signOut: jest.fn(),
}));

jest.mock('./amplify', () => ({
  isAmplifyConfigured: () => true,
}));

jest.mock('../api/apiClient', () => ({
  __esModule: true,
  default: { signUpPatient: jest.fn() },
}));

const mockSignIn = jest.mocked(signIn);
const mockConfirmSignIn = jest.mocked(confirmSignIn);
const mockSignUpPatient = jest.mocked(apiClient.signUpPatient);

const EMAIL = 'pat@example.com';
const TEMPORARY_PASSWORD = 'Temp-from-email1';
const CHOSEN_PASSWORD = 'Chosen-password1!';
const BACKEND_MESSAGE = 'If this email can be used for a new account...';

/** An error shaped like the ones Amplify throws for Cognito failures. */
const cognitoError = (name: string) =>
  Object.assign(new Error(`${name} from Cognito`), { name });

/** An axios error carrying a backend response. */
const backendError = (status: number, message?: unknown) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    data: message === undefined ? {} : { message },
    status,
    statusText: '',
    headers: {},
    config: {} as never,
  });

const newPasswordChallenge = () =>
  mockSignIn.mockResolvedValue({
    isSignedIn: false,
    nextStep: { signInStep: 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED' },
  } as Awaited<ReturnType<typeof signIn>>);

describe('startPatientSignUp', () => {
  afterEach(() => jest.clearAllMocks());

  it('sends only the name and email to the backend and returns its message', async () => {
    mockSignUpPatient.mockResolvedValue({ message: BACKEND_MESSAGE });

    await expect(
      startPatientSignUp({ firstName: 'Pat', lastName: 'Lee', email: EMAIL }),
    ).resolves.toBe(BACKEND_MESSAGE);
    expect(mockSignUpPatient).toHaveBeenCalledWith({
      firstName: 'Pat',
      lastName: 'Lee',
      email: EMAIL,
    });
  });

  it('never calls Cognito: the account is created by the backend', async () => {
    mockSignUpPatient.mockResolvedValue({ message: BACKEND_MESSAGE });

    await startPatientSignUp({
      firstName: 'Pat',
      lastName: 'Lee',
      email: EMAIL,
    });

    expect(mockSignIn).not.toHaveBeenCalled();
    expect(mockConfirmSignIn).not.toHaveBeenCalled();
  });

  it('falls back to the standard instructions when the backend sends no message', async () => {
    mockSignUpPatient.mockResolvedValue({} as { message: string });

    await expect(
      startPatientSignUp({ firstName: 'Pat', lastName: 'Lee', email: EMAIL }),
    ).resolves.toBe(VERIFY_EMAIL_INSTRUCTIONS);
  });

  it.each([
    [
      400,
      ['email must be a valid email address'],
      'email must be a valid email address',
    ],
    [429, 'Too many sign ups right now.', 'Too many sign ups right now.'],
    [
      502,
      'We could not send an email to that address.',
      'We could not send an email to that address.',
    ],
    [500, undefined, GENERIC_ERROR_MESSAGE],
  ])(
    'shows a user-facing message for a %i response',
    async (status, message, expected) => {
      mockSignUpPatient.mockRejectedValue(backendError(status, message));

      await expect(
        startPatientSignUp({ firstName: 'Pat', lastName: 'Lee', email: EMAIL }),
      ).rejects.toThrow(expected);
    },
  );

  it('shows the generic message when the backend cannot be reached', async () => {
    mockSignUpPatient.mockRejectedValue(new Error('Network Error'));

    await expect(
      startPatientSignUp({ firstName: 'Pat', lastName: 'Lee', email: EMAIL }),
    ).rejects.toThrow(GENERIC_ERROR_MESSAGE);
  });
});

describe('verifyEmailAndSetPassword', () => {
  afterEach(() => jest.clearAllMocks());

  it('signs in to Cognito with the emailed temporary password, then sets the chosen password', async () => {
    newPasswordChallenge();
    mockConfirmSignIn.mockResolvedValue({
      isSignedIn: true,
      nextStep: { signInStep: 'DONE' },
    } as Awaited<ReturnType<typeof confirmSignIn>>);

    await expect(
      verifyEmailAndSetPassword(EMAIL, TEMPORARY_PASSWORD, CHOSEN_PASSWORD),
    ).resolves.toBeUndefined();

    expect(mockSignIn).toHaveBeenCalledWith({
      username: EMAIL,
      password: TEMPORARY_PASSWORD,
    });
    expect(mockConfirmSignIn).toHaveBeenCalledWith({
      challengeResponse: CHOSEN_PASSWORD,
    });
    expect(mockSignIn.mock.invocationCallOrder[0]).toBeLessThan(
      mockConfirmSignIn.mock.invocationCallOrder[0],
    );
  });

  it('never sends either password to the backend', async () => {
    newPasswordChallenge();
    mockConfirmSignIn.mockResolvedValue({
      isSignedIn: true,
      nextStep: { signInStep: 'DONE' },
    } as Awaited<ReturnType<typeof confirmSignIn>>);

    await verifyEmailAndSetPassword(EMAIL, TEMPORARY_PASSWORD, CHOSEN_PASSWORD);

    expect(mockSignUpPatient).not.toHaveBeenCalled();
  });

  it('does not answer a challenge when Cognito signs the user straight in', async () => {
    mockSignIn.mockResolvedValue({
      isSignedIn: true,
      nextStep: { signInStep: 'DONE' },
    } as Awaited<ReturnType<typeof signIn>>);

    await verifyEmailAndSetPassword(EMAIL, TEMPORARY_PASSWORD, CHOSEN_PASSWORD);

    expect(mockConfirmSignIn).not.toHaveBeenCalled();
  });

  it.each(['NotAuthorizedException', 'UserNotFoundException'])(
    'shows the same message for %s, so it never reveals whether the account exists',
    async (name) => {
      mockSignIn.mockRejectedValue(cognitoError(name));

      await expect(
        verifyEmailAndSetPassword(EMAIL, 'wrong', CHOSEN_PASSWORD),
      ).rejects.toThrow(INVALID_TEMPORARY_PASSWORD_MESSAGE);
      expect(mockConfirmSignIn).not.toHaveBeenCalled();
    },
  );

  it('explains the password rules when Cognito rejects the chosen password', async () => {
    newPasswordChallenge();
    mockConfirmSignIn.mockRejectedValue(
      cognitoError('InvalidPasswordException'),
    );

    await expect(
      verifyEmailAndSetPassword(EMAIL, TEMPORARY_PASSWORD, 'weak'),
    ).rejects.toThrow(PASSWORD_REQUIREMENTS_MESSAGE);
  });

  it.each(['LimitExceededException', 'TooManyRequestsException'])(
    'asks the user to wait on %s',
    async (name) => {
      mockSignIn.mockRejectedValue(cognitoError(name));

      await expect(
        verifyEmailAndSetPassword(EMAIL, TEMPORARY_PASSWORD, CHOSEN_PASSWORD),
      ).rejects.toThrow(TOO_MANY_ATTEMPTS_MESSAGE);
    },
  );

  it('asks the user to sign out when someone is already signed in', async () => {
    mockSignIn.mockRejectedValue(
      cognitoError('UserAlreadyAuthenticatedException'),
    );

    await expect(
      verifyEmailAndSetPassword(EMAIL, TEMPORARY_PASSWORD, CHOSEN_PASSWORD),
    ).rejects.toThrow(ALREADY_SIGNED_IN_MESSAGE);
  });

  it('shows the generic message for an unexpected Cognito step or error', async () => {
    mockSignIn.mockResolvedValue({
      isSignedIn: false,
      nextStep: { signInStep: 'CONFIRM_SIGN_UP' },
    } as Awaited<ReturnType<typeof signIn>>);

    await expect(
      verifyEmailAndSetPassword(EMAIL, TEMPORARY_PASSWORD, CHOSEN_PASSWORD),
    ).rejects.toThrow(GENERIC_ERROR_MESSAGE);
  });
});
