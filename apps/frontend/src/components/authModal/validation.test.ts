import {
  hasErrors,
  validateEmail,
  validateNewPassword,
  validatePasswordConfirmation,
  validateRequired,
} from './validation';

describe('authModal validation', () => {
  describe('validateRequired', () => {
    it('returns the message for blank and whitespace-only values', () => {
      expect(validateRequired('', 'Required.')).toBe('Required.');
      expect(validateRequired('   ', 'Required.')).toBe('Required.');
    });

    it('accepts a value with content', () => {
      expect(validateRequired('Sam', 'Required.')).toBeUndefined();
    });
  });

  describe('validateEmail', () => {
    it('asks for an email when blank', () => {
      expect(validateEmail('  ')).toBe('Enter your email.');
    });

    it.each(['sam', 'sam@', 'sam@gmail', '@gmail.com', 'sam @gmail.com'])(
      'rejects the malformed address %p',
      (value) => {
        expect(validateEmail(value)).toBe('Enter a valid email address.');
      },
    );

    it('accepts a well-formed address, ignoring surrounding spaces', () => {
      expect(validateEmail(' sam@gmail.com ')).toBeUndefined();
    });
  });

  describe('validateNewPassword', () => {
    it('asks for a password when blank', () => {
      expect(validateNewPassword('')).toBe('Enter a password.');
    });

    it.each([
      ['too short', 'Aa1!'],
      ['no lowercase', 'PASSWORD1!'],
      ['no uppercase', 'password1!'],
      ['no number', 'Password!!'],
      ['no symbol', 'Password11'],
    ])('rejects a password with %s', (_reason, password) => {
      expect(validateNewPassword(password)).toContain(
        'Your password must contain',
      );
    });

    it('accepts a password that satisfies every rule', () => {
      expect(validateNewPassword('Passw0rd!')).toBeUndefined();
    });
  });

  describe('validatePasswordConfirmation', () => {
    it('asks to re-enter when the confirmation is blank', () => {
      expect(validatePasswordConfirmation('Passw0rd!', '')).toBe(
        'Re-enter your password.',
      );
    });

    it('reports a mismatch', () => {
      expect(validatePasswordConfirmation('Passw0rd!', 'Passw0rd?')).toBe(
        'The passwords do not match.',
      );
    });

    it('accepts a matching confirmation', () => {
      expect(
        validatePasswordConfirmation('Passw0rd!', 'Passw0rd!'),
      ).toBeUndefined();
    });
  });

  describe('hasErrors', () => {
    it('is false when every field is valid', () => {
      expect(hasErrors({ email: undefined, password: undefined })).toBe(false);
    });

    it('is true when any field has a message', () => {
      expect(hasErrors({ email: undefined, password: 'Bad.' })).toBe(true);
    });
  });
});
