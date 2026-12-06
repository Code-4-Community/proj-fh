import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import PatientSignUpForm from './PatientSignUpForm';
import {
  choosePatientPassword,
  startPatientSignUp,
  verifyEmailCode,
} from '../auth/patientSignUp';
import { getIdentityAfterSignIn } from '../auth/backendIdentity';
import { Status } from '../types';

/**
 * Behaviour tests for the plain "Sign Up As a Patient" page: details, then the emailed verification
 * code, then the password. The sign up flow, the backend identity lookup and the auth context are
 * mocked; the form is driven the way a user would.
 */

jest.mock('../auth/patientSignUp', () => ({
  startPatientSignUp: jest.fn(),
  verifyEmailCode: jest.fn(),
  choosePatientPassword: jest.fn(),
}));
jest.mock('../auth/backendIdentity', () => ({
  getIdentityAfterSignIn: jest.fn(),
}));
jest.mock('../auth/amplify', () => ({
  isAmplifyConfigured: () => true,
}));

const refresh = jest.fn();
jest.mock('../auth/AuthProvider', () => ({
  useAuth: () => ({ refresh }),
}));

// React Router needs browser APIs jsdom lacks, so only the two pieces the form uses are stubbed.
const navigate = jest.fn();
jest.mock('react-router-dom', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createElement } = require('react');
  return {
    useNavigate: () => navigate,
    Link: ({ to, children }: { to: string; children: unknown }) =>
      createElement('a', { href: to }, children),
  };
});

const mockStart = jest.mocked(startPatientSignUp);
const mockVerify = jest.mocked(verifyEmailCode);
const mockChoosePassword = jest.mocked(choosePatientPassword);
const mockIdentity = jest.mocked(getIdentityAfterSignIn);

const VALID_PASSWORD = 'Passw0rd!';
const INSTRUCTIONS =
  'If this email can be used for a new account, we emailed it a verification code.';
const PATIENT = {
  id: 9,
  status: Status.PATIENT,
  firstName: 'Pat',
  lastName: 'Lee',
  email: 'pat@example.com',
};

const renderForm = () => render(<PatientSignUpForm />);

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

const heading = (name: string) => screen.findByRole('heading', { name });

const fillDetails = (overrides: Partial<Record<string, string>> = {}) => {
  const values = {
    first: 'Pat',
    last: 'Lee',
    email: 'pat@example.com',
    ...overrides,
  };
  type(/^First name/, values.first);
  type(/^Last name/, values.last);
  type(/^Email/, values.email);
};

const alertText = () => screen.getByRole('alert').textContent;

/** Completes the details step and waits for the verify step. */
const reachVerifyStep = async () => {
  mockStart.mockResolvedValue(INSTRUCTIONS);
  renderForm();
  fillDetails();
  click('Send verification code');
  await heading('Verify your email');
};

/** Completes the details and verify steps and waits for the password step. */
const reachPasswordStep = async () => {
  mockVerify.mockResolvedValue({ kind: 'PASSWORD_NEEDED' });
  await reachVerifyStep();
  type(/^Verification code/, ' Code-123 ');
  click('Verify email');
  await heading('Choose your password');
};

describe('PatientSignUpForm', () => {
  afterEach(() => jest.clearAllMocks());

  describe('details step', () => {
    it('asks only for name and email: no password yet', () => {
      renderForm();

      expect(screen.queryByLabelText(/^Password/)).toBeNull();
      expect(
        screen.getByRole('link', { name: 'Log in' }).getAttribute('href'),
      ).toBe('/login');
    });

    it('lists every missing field and sends nothing', () => {
      renderForm();
      click('Send verification code');

      expect(alertText()).toContain('Enter your first name.');
      expect(alertText()).toContain('Enter your last name.');
      expect(alertText()).toContain('Enter your email.');
      expect(mockStart).not.toHaveBeenCalled();
    });

    it('treats whitespace-only names as missing', () => {
      renderForm();
      fillDetails({ first: '   ', last: '  ' });
      click('Send verification code');

      expect(alertText()).toContain('Enter your first name.');
      expect(alertText()).toContain('Enter your last name.');
      expect(mockStart).not.toHaveBeenCalled();
    });

    it.each(['not-an-email', 'pat@', '@example.com', 'pat@example'])(
      'rejects the malformed email %p',
      (email) => {
        renderForm();
        fillDetails({ email });
        click('Send verification code');

        expect(alertText()).toContain('Enter a valid email address.');
        expect(mockStart).not.toHaveBeenCalled();
      },
    );

    it('sends the trimmed name and email', async () => {
      mockStart.mockResolvedValue(INSTRUCTIONS);
      renderForm();
      fillDetails({
        first: ' Pat ',
        last: ' Lee ',
        email: ' pat@example.com ',
      });
      click('Send verification code');

      await waitFor(() =>
        expect(mockStart).toHaveBeenCalledWith({
          firstName: 'Pat',
          lastName: 'Lee',
          email: 'pat@example.com',
        }),
      );
    });

    it('shows the backend error and stays on the form', async () => {
      mockStart.mockRejectedValue(new Error('Too many sign ups right now.'));
      renderForm();
      fillDetails();
      click('Send verification code');

      expect((await screen.findByRole('alert')).textContent).toContain(
        'Too many sign ups right now.',
      );
      expect(
        screen.getByRole('heading', { name: 'Sign Up As a Patient' }),
      ).toBeTruthy();
    });
  });

  describe('verify step', () => {
    it('shows the generic instructions from the backend', async () => {
      await reachVerifyStep();

      expect(screen.getByText(INSTRUCTIONS)).toBeTruthy();
    });

    it('asks for the code before calling Cognito', async () => {
      await reachVerifyStep();
      click('Verify email');

      expect(alertText()).toContain(
        'Enter the verification code from your email.',
      );
      expect(mockVerify).not.toHaveBeenCalled();
    });

    it('verifies the trimmed code, then asks for a password', async () => {
      await reachPasswordStep();

      expect(mockVerify).toHaveBeenCalledWith('pat@example.com', 'Code-123');
      expect(mockChoosePassword).not.toHaveBeenCalled();
    });

    it('finishes sign in directly if the code signed the patient straight in', async () => {
      mockVerify.mockResolvedValue({ kind: 'SIGNED_IN' });
      mockIdentity.mockResolvedValue(PATIENT);
      await reachVerifyStep();
      type(/^Verification code/, 'Code-123');
      click('Verify email');

      await waitFor(() =>
        expect(navigate).toHaveBeenCalledWith('/patient-home', {
          replace: true,
        }),
      );
    });

    it('shows the Cognito error and lets the user retry', async () => {
      mockVerify.mockRejectedValue(
        new Error('That verification code is incorrect.'),
      );
      await reachVerifyStep();
      type(/^Verification code/, 'wrong');
      click('Verify email');

      expect((await screen.findByRole('alert')).textContent).toContain(
        'That verification code is incorrect.',
      );
      expect(
        (
          screen.getByRole('button', {
            name: 'Verify email',
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(false);
    });

    it('can ask for a new code', async () => {
      await reachVerifyStep();
      mockStart.mockClear();
      click('Send a new code');

      await waitFor(() => expect(mockStart).toHaveBeenCalledTimes(1));
      expect(
        await screen.findByText(
          'If this email can be used, a new verification code was sent.',
        ),
      ).toBeTruthy();
    });

    it('goes back to the details step with the values kept', async () => {
      await reachVerifyStep();
      click('Back');

      expect(
        screen.getByRole('heading', { name: 'Sign Up As a Patient' }),
      ).toBeTruthy();
      expect((screen.getByLabelText(/^Email/) as HTMLInputElement).value).toBe(
        'pat@example.com',
      );
    });
  });

  describe('password step', () => {
    const fillPassword = (password: string, confirm = password) => {
      type(/^Password/, password);
      type(/^Confirm password/, confirm);
    };

    it('shows the full requirements as helper text, separate from the errors', async () => {
      await reachPasswordStep();

      expect(
        screen.getByText(
          'Password requirements: at least 8 characters, one lowercase letter, one uppercase letter, one number, one symbol.',
        ),
      ).toBeTruthy();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('asks for a password when it is blank', async () => {
      await reachPasswordStep();
      click('Create account');

      expect(alertText()).toContain('Enter a password.');
      expect(mockChoosePassword).not.toHaveBeenCalled();
    });

    it.each([
      ['too short', 'Pa1!', 'at least 8 characters'],
      ['no lowercase', 'PASSW0RD!', 'one lowercase letter'],
      ['no uppercase', 'passw0rd!', 'one uppercase letter'],
      ['no number', 'Password!', 'one number'],
      ['no symbol', 'Passw0rdd', 'one symbol'],
    ])(
      'enforces the reset-password rules (%s) and names only the broken rule',
      async (_rule, password, broken) => {
        await reachPasswordStep();
        fillPassword(password);
        click('Create account');

        expect(alertText()).toContain(`Your password needs: ${broken}.`);
        expect(mockChoosePassword).not.toHaveBeenCalled();
      },
    );

    it('names every broken rule at once', async () => {
      await reachPasswordStep();
      fillPassword('    ');
      click('Create account');

      expect(alertText()).toContain(
        'Your password needs: at least 8 characters, one lowercase letter, one uppercase letter, one number.',
      );
    });

    it('reports mismatched passwords', async () => {
      await reachPasswordStep();
      fillPassword(VALID_PASSWORD, 'Different-1!');
      click('Create account');

      expect(alertText()).toContain('The passwords do not match.');
      expect(mockChoosePassword).not.toHaveBeenCalled();
    });

    it('sets the password with Cognito and goes to the patient landing', async () => {
      mockChoosePassword.mockResolvedValue();
      mockIdentity.mockResolvedValue(PATIENT);
      await reachPasswordStep();
      fillPassword(VALID_PASSWORD);
      click('Create account');

      await waitFor(() =>
        expect(navigate).toHaveBeenCalledWith('/patient-home', {
          replace: true,
        }),
      );
      expect(mockChoosePassword).toHaveBeenCalledWith(
        'pat@example.com',
        'Code-123',
        VALID_PASSWORD,
      );
      expect(refresh).toHaveBeenCalled();
    });

    it('never sends the password to the backend sign up request', async () => {
      mockChoosePassword.mockResolvedValue();
      mockIdentity.mockResolvedValue(PATIENT);
      await reachPasswordStep();
      fillPassword(VALID_PASSWORD);
      click('Create account');

      await waitFor(() => expect(mockChoosePassword).toHaveBeenCalled());
      expect(JSON.stringify(mockStart.mock.calls)).not.toContain(
        VALID_PASSWORD,
      );
    });

    it('shows the Cognito error and stays on the step', async () => {
      mockChoosePassword.mockRejectedValue(
        new Error('Too many attempts, try again later.'),
      );
      await reachPasswordStep();
      fillPassword(VALID_PASSWORD);
      click('Create account');

      expect((await screen.findByRole('alert')).textContent).toContain(
        'Too many attempts, try again later.',
      );
      expect(
        screen.getByRole('heading', { name: 'Choose your password' }),
      ).toBeTruthy();
    });
  });
});
