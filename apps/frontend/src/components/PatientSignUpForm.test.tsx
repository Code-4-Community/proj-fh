import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import PatientSignUpForm from './PatientSignUpForm';
import {
  startPatientSignUp,
  verifyEmailAndSetPassword,
} from '../auth/patientSignUp';
import { getIdentityAfterSignIn } from '../auth/backendIdentity';
import { Status } from '../types';

/**
 * Behaviour tests for the plain "Sign Up As a Patient" page. The sign up flow, the backend identity
 * lookup and the auth context are mocked; the form is driven the way a user would.
 */

jest.mock('../auth/patientSignUp', () => ({
  startPatientSignUp: jest.fn(),
  verifyEmailAndSetPassword: jest.fn(),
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
const mockVerify = jest.mocked(verifyEmailAndSetPassword);
const mockIdentity = jest.mocked(getIdentityAfterSignIn);

const VALID_PASSWORD = 'Passw0rd!';
const INSTRUCTIONS =
  'If this email can be used for a new account, we emailed it.';

const renderForm = () => render(<PatientSignUpForm />);

const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

const fillDetails = (overrides: Partial<Record<string, string>> = {}) => {
  const values = {
    first: 'Pat',
    last: 'Lee',
    email: 'pat@example.com',
    password: VALID_PASSWORD,
    confirm: VALID_PASSWORD,
    ...overrides,
  };
  type(/^First name/, values.first);
  type(/^Last name/, values.last);
  type(/^Email/, values.email);
  type(/^Password/, values.password);
  type(/^Confirm password/, values.confirm);
};

const alertText = () => screen.getByRole('alert').textContent;

describe('PatientSignUpForm', () => {
  afterEach(() => jest.clearAllMocks());

  describe('details step', () => {
    it('lists every missing field and sends nothing', () => {
      renderForm();
      click('Sign up');

      expect(alertText()).toContain('Enter your first name.');
      expect(alertText()).toContain('Enter your last name.');
      expect(alertText()).toContain('Enter your email.');
      expect(alertText()).toContain('Enter a password.');
      expect(mockStart).not.toHaveBeenCalled();
    });

    it('treats whitespace-only names as missing', () => {
      renderForm();
      fillDetails({ first: '   ', last: '  ' });
      click('Sign up');

      expect(alertText()).toContain('Enter your first name.');
      expect(alertText()).toContain('Enter your last name.');
      expect(mockStart).not.toHaveBeenCalled();
    });

    it.each(['not-an-email', 'pat@', '@example.com', 'pat@example'])(
      'rejects the malformed email %p',
      (email) => {
        renderForm();
        fillDetails({ email });
        click('Sign up');

        expect(alertText()).toContain('Enter a valid email address.');
        expect(mockStart).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['too short', 'Pa1!', 'at least 8 characters'],
      ['no lowercase', 'PASSW0RD!', 'one lowercase letter'],
      ['no uppercase', 'passw0rd!', 'one uppercase letter'],
      ['no number', 'Password!', 'one number'],
      ['no symbol', 'Passw0rdd', 'one symbol'],
    ])(
      'enforces the reset-password rules (%s) and names only the broken rule',
      (_rule, password, broken) => {
        renderForm();
        fillDetails({ password, confirm: password });
        click('Sign up');

        expect(alertText()).toContain(`Your password needs: ${broken}.`);
        expect(mockStart).not.toHaveBeenCalled();
      },
    );

    it('names every broken rule at once', () => {
      renderForm();
      fillDetails({ password: '    ', confirm: '    ' });
      click('Sign up');

      expect(alertText()).toContain(
        'Your password needs: at least 8 characters, one lowercase letter, one uppercase letter, one number.',
      );
    });

    it('shows the full requirements as helper text, separate from the errors', () => {
      renderForm();

      expect(
        screen.getByText(
          'Password requirements: at least 8 characters, one lowercase letter, one uppercase letter, one number, one symbol.',
        ),
      ).toBeTruthy();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('reports mismatched passwords', () => {
      renderForm();
      fillDetails({ confirm: 'Different-1!' });
      click('Sign up');

      expect(alertText()).toContain('The passwords do not match.');
      expect(mockStart).not.toHaveBeenCalled();
    });

    it('sends the trimmed name and email, but never the password', async () => {
      mockStart.mockResolvedValue(INSTRUCTIONS);
      renderForm();
      fillDetails({
        first: ' Pat ',
        last: ' Lee ',
        email: ' pat@example.com ',
      });
      click('Sign up');

      await waitFor(() =>
        expect(mockStart).toHaveBeenCalledWith({
          firstName: 'Pat',
          lastName: 'Lee',
          email: 'pat@example.com',
        }),
      );
      expect(JSON.stringify(mockStart.mock.calls)).not.toContain(
        VALID_PASSWORD,
      );
    });

    it('shows the backend error and stays on the form', async () => {
      mockStart.mockRejectedValue(new Error('Too many sign ups right now.'));
      renderForm();
      fillDetails();
      click('Sign up');

      expect((await screen.findByRole('alert')).textContent).toContain(
        'Too many sign ups right now.',
      );
      expect(
        screen.getByRole('heading', { name: 'Sign Up As a Patient' }),
      ).toBeTruthy();
    });
  });

  describe('verify step', () => {
    /** Completes the details step and waits for the verify step. */
    const reachVerifyStep = async () => {
      mockStart.mockResolvedValue(INSTRUCTIONS);
      renderForm();
      fillDetails();
      click('Sign up');
      await screen.findByRole('heading', { name: 'Verify your email' });
    };

    it('shows the generic instructions from the backend', async () => {
      await reachVerifyStep();

      expect(screen.getByText(INSTRUCTIONS)).toBeTruthy();
    });

    it('asks for the temporary password before calling Cognito', async () => {
      await reachVerifyStep();
      click('Verify and create account');

      expect(alertText()).toContain(
        'Enter the temporary password from your email.',
      );
      expect(mockVerify).not.toHaveBeenCalled();
    });

    it('verifies with the temporary password, sets the chosen password, and goes to the patient landing', async () => {
      mockVerify.mockResolvedValue();
      mockIdentity.mockResolvedValue({
        id: 9,
        status: Status.PATIENT,
        firstName: 'Pat',
        lastName: 'Lee',
        email: 'pat@example.com',
      });
      await reachVerifyStep();
      type(/^Temporary password/, ' Temp-123 ');
      click('Verify and create account');

      await waitFor(() =>
        expect(navigate).toHaveBeenCalledWith('/patient-home', {
          replace: true,
        }),
      );
      expect(mockVerify).toHaveBeenCalledWith(
        'pat@example.com',
        'Temp-123',
        VALID_PASSWORD,
      );
      expect(refresh).toHaveBeenCalled();
    });

    it('shows the Cognito error and lets the user retry', async () => {
      mockVerify.mockRejectedValue(
        new Error('That temporary password is incorrect.'),
      );
      await reachVerifyStep();
      type(/^Temporary password/, 'wrong');
      click('Verify and create account');

      expect((await screen.findByRole('alert')).textContent).toContain(
        'That temporary password is incorrect.',
      );
      expect(
        (
          screen.getByRole('button', {
            name: 'Verify and create account',
          }) as HTMLButtonElement
        ).disabled,
      ).toBe(false);
    });

    it('can ask for a new temporary password', async () => {
      await reachVerifyStep();
      mockStart.mockClear();
      click('Send a new temporary password');

      await waitFor(() => expect(mockStart).toHaveBeenCalledTimes(1));
      expect(
        await screen.findByText(
          'If this email can be used, a new temporary password was sent.',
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
});
