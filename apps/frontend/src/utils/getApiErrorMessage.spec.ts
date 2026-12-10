import { describe, expect, it, jest } from '@jest/globals';

jest.mock('axios', () => ({
  __esModule: true,
  default: {
    isAxiosError: (error: unknown) =>
      (error as { isAxiosError?: boolean } | null)?.isAxiosError === true,
  },
}));

const { getApiErrorMessage } =
  require('./getApiErrorMessage') as typeof import('./getApiErrorMessage');

const FALLBACK = 'Something went wrong';

// An error shaped like the one axios throws when the backend sends a body
const axiosError = (data: unknown) => ({
  isAxiosError: true,
  response: { status: 400, data },
});

describe('getApiErrorMessage', () => {
  it("returns the backend's message when it is a string", () => {
    const error = axiosError({
      message: 'A user with this email already exists.',
    });

    expect(getApiErrorMessage(error, FALLBACK)).toBe(
      'A user with this email already exists.',
    );
  });

  it('joins validation messages when the backend sends an array', () => {
    const error = axiosError({
      message: [
        'email must be a valid email address',
        'firstName must not be blank',
      ],
    });

    expect(getApiErrorMessage(error, FALLBACK)).toBe(
      'email must be a valid email address. firstName must not be blank',
    );
  });

  it('returns the fallback when the message array is empty', () => {
    expect(getApiErrorMessage(axiosError({ message: [] }), FALLBACK)).toBe(
      FALLBACK,
    );
  });

  it('returns the fallback when the message is empty', () => {
    expect(getApiErrorMessage(axiosError({ message: '' }), FALLBACK)).toBe(
      FALLBACK,
    );
  });

  it('returns the fallback when the body is not JSON', () => {
    const error = axiosError('<html>502 Bad Gateway</html>');

    expect(getApiErrorMessage(error, FALLBACK)).toBe(FALLBACK);
  });

  it('returns the fallback when the response has no body', () => {
    const error = { isAxiosError: true, response: undefined };

    expect(getApiErrorMessage(error, FALLBACK)).toBe(FALLBACK);
  });

  it('returns the fallback for an error that did not come from axios', () => {
    expect(getApiErrorMessage(new Error('Network error'), FALLBACK)).toBe(
      FALLBACK,
    );
  });
});
