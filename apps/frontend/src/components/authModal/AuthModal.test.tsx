import { ReactElement } from 'react';
import { ChakraProvider, createSystem, defaultConfig } from '@chakra-ui/react';
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import AuthModal from './AuthModal';
import { AuthView, SignUpValues } from './types';
import { SIGN_UP_UNAVAILABLE_MESSAGE } from './views/SignUpView';
import {
  completeNewPasswordChallenge,
  confirmPasswordReset,
  requestPasswordReset,
  signInWithEmailPassword,
} from '../../auth/cognito';
import { getIdentityAfterSignIn } from '../../auth/backendIdentity';
import {
  GENERIC_ERROR_MESSAGE,
  INVALID_OR_EXPIRED_CODE_MESSAGE,
} from '../../auth/passwordReset';
import {
  INVALID_VERIFICATION_CODE_MESSAGE,
  VERIFY_EMAIL_INSTRUCTIONS,
} from './signUpSteps';
import { Status } from '../../types';

/**
 * Behaviour tests for the authentication modal. Cognito, the backend identity lookup, the auth context
 * and the router's navigate function are mocked, so no network, Amplify or router setup is needed.
 * Each test drives the real views the way a user would: typing into labeled fields and clicking buttons.
 */

jest.mock('../../auth/cognito', () => ({
  signInWithEmailPassword: jest.fn(),
  completeNewPasswordChallenge: jest.fn(),
  requestPasswordReset: jest.fn(),
  confirmPasswordReset: jest.fn(),
}));
jest.mock('../../auth/backendIdentity', () => ({
  getIdentityAfterSignIn: jest.fn(),
}));

const refresh = jest.fn();
jest.mock('../../auth/AuthProvider', () => ({
  useAuth: () => ({ refresh }),
}));

const navigate = jest.fn();
jest.mock('react-router-dom', () => ({
  useNavigate: () => navigate,
}));

const mockSignIn = jest.mocked(signInWithEmailPassword);
const mockCompleteNewPassword = jest.mocked(completeNewPasswordChallenge);
const mockRequestReset = jest.mocked(requestPasswordReset);
const mockConfirmReset = jest.mocked(confirmPasswordReset);
const mockIdentity = jest.mocked(getIdentityAfterSignIn);

// Chakra's global reset is off in the app (see main.tsx); the same system is used here.
const system = createSystem(defaultConfig, { preflight: false });

const VALID_PASSWORD = 'Passw0rd!';

/** Renders the modal open on the given view inside the Chakra provider it needs. */
const renderModal = (
  props: {
    initialView?: AuthView;
    onClose?: () => void;
    onSignUp?: (values: SignUpValues) => Promise<string | void>;
  } = {},
) => {
  const onClose = props.onClose ?? jest.fn();
  const ui = (isOpen: boolean): ReactElement => (
    <ChakraProvider value={system}>
      <AuthModal
        isOpen={isOpen}
        onClose={onClose}
        initialView={props.initialView}
        onSignUp={props.onSignUp}
      />
    </ChakraProvider>
  );
  const utils = render(ui(true));
  return {
    ...utils,
    onClose,
    rerenderModal: (isOpen: boolean) => utils.rerender(ui(isOpen)),
  };
};

/** Types into the field with this label (matched from the start so "Password" skips "Confirm Password"). */
const type = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));

/** The current view's heading, which is the dialog's accessible title. */
const heading = () =>
  screen.getByRole('dialog').querySelector('h2')?.textContent;

describe('AuthModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    refresh.mockResolvedValue(undefined);
  });

  describe('shell', () => {
    it('renders nothing while closed', async () => {
      renderModal().rerenderModal(false);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    });

    it('opens on the Log In view by default', () => {
      renderModal();
      expect(heading()).toBe('Log In');
    });

    it.each([
      ['login', 'Log In'],
      ['newPassword', 'Set a New Password'],
      ['forgotRequest', 'Forgot Password'],
      ['forgotConfirm', 'Reset Password'],
      ['signUp', 'Sign Up'],
    ] as [AuthView, string][])('can open on the %s view', (view, title) => {
      renderModal({ initialView: view });
      expect(heading()).toBe(title);
    });

    it('calls onClose when Escape is pressed', async () => {
      const { onClose } = renderModal();
      // The dialog starts listening for Escape on the next animation frame, so keep pressing until it reacts.
      await waitFor(() => {
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(onClose).toHaveBeenCalled();
      });
    });

    it('starts again on the initial view with empty fields after closing and reopening', async () => {
      const { rerenderModal } = renderModal();
      type(/^Email/, 'sam@gmail.com');
      click('Sign up');
      expect(heading()).toBe('Sign Up');

      rerenderModal(false);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      rerenderModal(true);

      await screen.findByRole('dialog');
      expect(heading()).toBe('Log In');
      expect((screen.getByLabelText(/^Email/) as HTMLInputElement).value).toBe(
        '',
      );
    });
  });

  describe('Log In view', () => {
    it('shows an error under each blank field and does not call Cognito', () => {
      renderModal();
      click('Log In');

      expect(screen.getByText('Enter your email.')).toBeTruthy();
      expect(screen.getByText('Enter your password.')).toBeTruthy();
      expect(mockSignIn).not.toHaveBeenCalled();
    });

    it('rejects a malformed email', () => {
      renderModal();
      type(/^Email/, 'not-an-email');
      type(/^Password/, 'secret');
      click('Log In');

      expect(screen.getByText('Enter a valid email address.')).toBeTruthy();
      expect(mockSignIn).not.toHaveBeenCalled();
    });

    it.each([
      [Status.ADMIN, '/home', { replace: true }],
      [Status.COMMUNITY_STAFF, '/my-resources', { replace: true }],
      [
        Status.PATIENT,
        '/success',
        { replace: true, state: { email: 'sam@gmail.com' } },
      ],
    ])(
      'signs in a %s, closes the modal and goes to %s',
      async (status, path, options) => {
        mockSignIn.mockResolvedValue({ kind: 'SIGNED_IN' });
        mockIdentity.mockResolvedValue({
          id: 1,
          status,
          firstName: 'Sam',
          lastName: 'Lee',
          email: 'sam@gmail.com',
        });
        const { onClose } = renderModal();

        type(/^Email/, ' sam@gmail.com ');
        type(/^Password/, 'secret');
        click('Log In');

        await waitFor(() =>
          expect(navigate).toHaveBeenCalledWith(path, options),
        );
        expect(mockSignIn).toHaveBeenCalledWith('sam@gmail.com', 'secret');
        expect(refresh).toHaveBeenCalled();
        expect(onClose).toHaveBeenCalled();
      },
    );

    it('moves to Set a New Password when Cognito asks for it', async () => {
      mockSignIn.mockResolvedValue({ kind: 'NEW_PASSWORD_REQUIRED' });
      renderModal();

      type(/^Email/, 'staff@gmail.com');
      type(/^Password/, 'temporary');
      click('Log In');

      await waitFor(() => expect(heading()).toBe('Set a New Password'));
      expect(navigate).not.toHaveBeenCalled();
    });

    it('shows the error when sign in fails and lets the user retry', async () => {
      mockSignIn.mockRejectedValue(
        new Error('Incorrect username or password.'),
      );
      renderModal();

      type(/^Email/, 'sam@gmail.com');
      type(/^Password/, 'wrong');
      click('Log In');

      expect((await screen.findByRole('alert')).textContent).toBe(
        'Incorrect username or password.',
      );
      expect(
        (screen.getByRole('button', { name: 'Log In' }) as HTMLButtonElement)
          .disabled,
      ).toBe(false);
    });

    it('shows the error when the backend identity lookup fails', async () => {
      mockSignIn.mockResolvedValue({ kind: 'SIGNED_IN' });
      mockIdentity.mockRejectedValue(new Error('You have been signed out.'));
      const { onClose } = renderModal();

      type(/^Email/, 'sam@gmail.com');
      type(/^Password/, 'secret');
      click('Log In');

      expect((await screen.findByRole('alert')).textContent).toBe(
        'You have been signed out.',
      );
      expect(onClose).not.toHaveBeenCalled();
    });

    it('disables the button while signing in', async () => {
      mockSignIn.mockReturnValue(new Promise(() => undefined));
      renderModal();

      type(/^Email/, 'sam@gmail.com');
      type(/^Password/, 'secret');
      click('Log In');

      const button = await screen.findByRole('button', {
        name: 'Logging in...',
      });
      expect((button as HTMLButtonElement).disabled).toBe(true);
    });

    it('links to Forgot Password and Sign Up', () => {
      renderModal();
      click('Forgot Password');
      expect(heading()).toBe('Forgot Password');
    });

    it('links to Sign Up', () => {
      renderModal();
      click('Sign up');
      expect(heading()).toBe('Sign Up');
    });
  });

  describe('Set a New Password view', () => {
    it('reports a mismatch and an unacceptable password without calling Cognito', () => {
      renderModal({ initialView: 'newPassword' });
      type(/^New Password/, 'weak');
      type(/^Confirm New Password/, 'different');
      click('Set Password');

      expect(screen.getByText(/Your password must contain/)).toBeTruthy();
      expect(screen.getByText('The passwords do not match.')).toBeTruthy();
      expect(mockCompleteNewPassword).not.toHaveBeenCalled();
    });

    it('completes the challenge, then finishes sign in', async () => {
      mockCompleteNewPassword.mockResolvedValue(undefined);
      mockIdentity.mockResolvedValue({
        id: 2,
        status: Status.COMMUNITY_STAFF,
        firstName: 'Sta',
        lastName: 'Ff',
        email: 'staff@gmail.com',
      });
      const { onClose } = renderModal({ initialView: 'newPassword' });

      type(/^New Password/, VALID_PASSWORD);
      type(/^Confirm New Password/, VALID_PASSWORD);
      click('Set Password');

      await waitFor(() =>
        expect(navigate).toHaveBeenCalledWith('/my-resources', {
          replace: true,
        }),
      );
      expect(mockCompleteNewPassword).toHaveBeenCalledWith(VALID_PASSWORD);
      expect(onClose).toHaveBeenCalled();
    });

    it('shows the error when Cognito rejects the new password', async () => {
      mockCompleteNewPassword.mockRejectedValue(new Error('Session expired.'));
      renderModal({ initialView: 'newPassword' });

      type(/^New Password/, VALID_PASSWORD);
      type(/^Confirm New Password/, VALID_PASSWORD);
      click('Set Password');

      expect((await screen.findByRole('alert')).textContent).toBe(
        'Session expired.',
      );
    });

    it('goes back to Log In', () => {
      renderModal({ initialView: 'newPassword' });
      click('Back to Log In');
      expect(heading()).toBe('Log In');
    });
  });

  describe('Forgot Password: request a code', () => {
    it('asks for a valid email before calling Cognito', () => {
      renderModal({ initialView: 'forgotRequest' });
      click('Send Code');

      expect(screen.getByText('Enter your email.')).toBeTruthy();
      expect(mockRequestReset).not.toHaveBeenCalled();
    });

    it('requests a code and moves to the confirm step', async () => {
      mockRequestReset.mockResolvedValue(undefined);
      renderModal({ initialView: 'forgotRequest' });

      type(/^Email/, ' sam@gmail.com ');
      click('Send Code');

      await waitFor(() => expect(heading()).toBe('Reset Password'));
      expect(mockRequestReset).toHaveBeenCalledWith('sam@gmail.com');
    });

    it('moves on for an unknown account so it never reveals which accounts exist', async () => {
      mockRequestReset.mockRejectedValue({ name: 'UserNotFoundException' });
      renderModal({ initialView: 'forgotRequest' });

      type(/^Email/, 'nobody@gmail.com');
      click('Send Code');

      await waitFor(() => expect(heading()).toBe('Reset Password'));
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('stays on the step and shows a message for any other failure', async () => {
      mockRequestReset.mockRejectedValue({ name: 'LimitExceededException' });
      renderModal({ initialView: 'forgotRequest' });

      type(/^Email/, 'sam@gmail.com');
      click('Send Code');

      expect((await screen.findByRole('alert')).textContent).toBe(
        'Too many attempts, try again later.',
      );
      expect(heading()).toBe('Forgot Password');
    });

    it('carries the email typed on Log In over to this view', () => {
      renderModal();
      type(/^Email/, 'sam@gmail.com');
      click('Forgot Password');

      expect((screen.getByLabelText(/^Email/) as HTMLInputElement).value).toBe(
        'sam@gmail.com',
      );
    });

    it('goes back to Log In', () => {
      renderModal({ initialView: 'forgotRequest' });
      click('Log In');
      expect(heading()).toBe('Log In');
    });
  });

  describe('Forgot Password: confirm reset', () => {
    /** Walks the real flow so the email is shared the way it is in the app. */
    const openConfirmStep = async () => {
      mockRequestReset.mockResolvedValue(undefined);
      renderModal({ initialView: 'forgotRequest' });
      type(/^Email/, 'sam@gmail.com');
      click('Send Code');
      await waitFor(() => expect(heading()).toBe('Reset Password'));
      mockRequestReset.mockClear();
    };

    const fillForm = (
      code = '123456',
      password = VALID_PASSWORD,
      confirm = password,
    ) => {
      type(/^Verification Code/, code);
      type(/^New Password/, password);
      type(/^Confirm New Password/, confirm);
    };

    it('shows an error under each invalid field and does not call Cognito', async () => {
      await openConfirmStep();
      fillForm('', 'weak', 'different');
      click('Reset Password');

      expect(screen.getByText('Enter the verification code.')).toBeTruthy();
      expect(screen.getByText(/Your password must contain/)).toBeTruthy();
      expect(screen.getByText('The passwords do not match.')).toBeTruthy();
      expect(mockConfirmReset).not.toHaveBeenCalled();
    });

    it('resets the password and returns to Log In with a confirmation', async () => {
      mockConfirmReset.mockResolvedValue(undefined);
      await openConfirmStep();
      fillForm(' 123456 ');
      click('Reset Password');

      await waitFor(() => expect(heading()).toBe('Log In'));
      expect(mockConfirmReset).toHaveBeenCalledWith(
        'sam@gmail.com',
        '123456',
        VALID_PASSWORD,
      );
      expect(screen.getByRole('status').textContent).toBe(
        'Your password was changed. Please log in again.',
      );
    });

    it('shows the invalid or expired code message', async () => {
      mockConfirmReset.mockRejectedValue({ name: 'CodeMismatchException' });
      await openConfirmStep();
      fillForm();
      click('Reset Password');

      expect((await screen.findByRole('alert')).textContent).toBe(
        INVALID_OR_EXPIRED_CODE_MESSAGE,
      );
      expect(heading()).toBe('Reset Password');
    });

    it('shows a generic message for an unexpected failure', async () => {
      mockConfirmReset.mockRejectedValue(new Error('boom'));
      await openConfirmStep();
      fillForm();
      click('Reset Password');

      expect((await screen.findByRole('alert')).textContent).toBe(
        GENERIC_ERROR_MESSAGE,
      );
    });

    it('resends a code for the same email', async () => {
      await openConfirmStep();
      mockRequestReset.mockResolvedValue(undefined);
      click('Resend code');

      expect((await screen.findByRole('status')).textContent).toBe(
        'A new code was sent.',
      );
      expect(mockRequestReset).toHaveBeenCalledWith('sam@gmail.com');
    });

    it('reports a resend failure', async () => {
      await openConfirmStep();
      mockRequestReset.mockRejectedValue({ name: 'LimitExceededException' });
      click('Resend code');

      expect((await screen.findByRole('alert')).textContent).toBe(
        'Too many attempts, try again later.',
      );
    });

    it('goes back to Log In', async () => {
      await openConfirmStep();
      click('Back to Log In');
      expect(heading()).toBe('Log In');
    });
  });

  describe('Sign Up view', () => {
    const fillForm = (overrides: Partial<Record<string, string>> = {}) => {
      const values = {
        first: 'Sam',
        last: 'Lee',
        email: 'sam@gmail.com',
        ...overrides,
      };
      type(/^First name/, values.first);
      type(/^Last name/, values.last);
      type(/^Email/, values.email);
    };

    it('asks only for name and email: the password comes after verification', () => {
      renderModal({ initialView: 'signUp' });

      expect(screen.queryByLabelText(/^Password/)).toBeNull();
      expect(screen.queryByLabelText(/^Confirm Password/)).toBeNull();
    });

    it('shows an error under every blank field', () => {
      const onSignUp = jest.fn();
      renderModal({ initialView: 'signUp', onSignUp });
      click('Sign Up');

      expect(screen.getByText('Enter your first name.')).toBeTruthy();
      expect(screen.getByText('Enter your last name.')).toBeTruthy();
      expect(screen.getByText('Enter your email.')).toBeTruthy();
      expect(onSignUp).not.toHaveBeenCalled();
    });

    it('rejects a malformed email', () => {
      const onSignUp = jest.fn();
      renderModal({ initialView: 'signUp', onSignUp });
      fillForm({ email: 'sam@' });
      click('Sign Up');

      expect(screen.getByText('Enter a valid email address.')).toBeTruthy();
      expect(onSignUp).not.toHaveBeenCalled();
    });

    it('passes the trimmed name and email to onSignUp, then moves to Verify Email', async () => {
      const onSignUp = jest.fn().mockResolvedValue(undefined);
      renderModal({ initialView: 'signUp', onSignUp });
      fillForm({ first: ' Sam ', last: ' Lee ', email: ' sam@gmail.com ' });
      click('Sign Up');

      await waitFor(() => expect(heading()).toBe('Verify Your Email'));
      expect(onSignUp).toHaveBeenCalledWith({
        firstName: 'Sam',
        lastName: 'Lee',
        email: 'sam@gmail.com',
      });
      expect(screen.getByText(VERIFY_EMAIL_INSTRUCTIONS)).toBeTruthy();
    });

    it('shows the instructions onSignUp returns instead of the default ones', async () => {
      const onSignUp = jest.fn().mockResolvedValue('Check your inbox.');
      renderModal({ initialView: 'signUp', onSignUp });
      fillForm();
      click('Sign Up');

      expect(await screen.findByText('Check your inbox.')).toBeTruthy();
    });

    it('says sign up is unavailable when no handler is connected', () => {
      renderModal({ initialView: 'signUp' });
      fillForm();
      click('Sign Up');

      expect(screen.getByRole('alert').textContent).toBe(
        SIGN_UP_UNAVAILABLE_MESSAGE,
      );
    });

    it('shows the error when onSignUp rejects and stays on Sign Up', async () => {
      const onSignUp = jest
        .fn()
        .mockRejectedValue(new Error('Too many sign ups right now.'));
      renderModal({ initialView: 'signUp', onSignUp });
      fillForm();
      click('Sign Up');

      expect((await screen.findByRole('alert')).textContent).toBe(
        'Too many sign ups right now.',
      );
      expect(heading()).toBe('Sign Up');
    });

    it('links back to Log In', () => {
      renderModal({ initialView: 'signUp' });
      click('Log In');
      expect(heading()).toBe('Log In');
    });

    it.each(['signUpVerify', 'signUpPassword'] as const)(
      'cannot open on %s without the earlier steps',
      (view) => {
        renderModal({ initialView: view, onSignUp: jest.fn() });
        expect(heading()).toBe('Sign Up');
      },
    );
  });

  /** Fills in and submits the Sign Up view, then waits for Verify Email. */
  const reachVerify = async (
    onSignUp = jest.fn().mockResolvedValue(undefined),
  ) => {
    const utils = renderModal({ initialView: 'signUp', onSignUp });
    type(/^First name/, 'Sam');
    type(/^Last name/, 'Lee');
    type(/^Email/, 'sam@gmail.com');
    click('Sign Up');
    await waitFor(() => expect(heading()).toBe('Verify Your Email'));
    return { ...utils, onSignUp };
  };

  /** Gets through Verify Email with a code Cognito accepts, then waits for Choose Your Password. */
  const reachPassword = async () => {
    mockSignIn.mockResolvedValue({ kind: 'NEW_PASSWORD_REQUIRED' });
    const utils = await reachVerify();
    type(/^Verification Code/, ' Code-123 ');
    click('Verify Email');
    await waitFor(() => expect(heading()).toBe('Choose Your Password'));
    return utils;
  };

  describe('Verify Email view', () => {
    it('asks for the code before calling Cognito', async () => {
      await reachVerify();
      click('Verify Email');

      expect(
        screen.getByText('Enter the verification code from your email.'),
      ).toBeTruthy();
      expect(mockSignIn).not.toHaveBeenCalled();
    });

    it('signs in to Cognito with the trimmed code, then asks for a password', async () => {
      await reachPassword();

      expect(mockSignIn).toHaveBeenCalledWith('sam@gmail.com', 'Code-123');
      expect(mockCompleteNewPassword).not.toHaveBeenCalled();
    });

    it('finishes sign in directly if the code signed the user straight in', async () => {
      mockSignIn.mockResolvedValue({ kind: 'SIGNED_IN' });
      mockIdentity.mockResolvedValue({
        id: 4,
        status: Status.PATIENT,
        firstName: 'Sam',
        lastName: 'Lee',
        email: 'sam@gmail.com',
      });
      const { onClose } = await reachVerify();
      type(/^Verification Code/, 'Code-123');
      click('Verify Email');

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(mockCompleteNewPassword).not.toHaveBeenCalled();
    });

    it.each(['NotAuthorizedException', 'UserNotFoundException'])(
      'shows the same message for %s, so it never reveals whether the account exists',
      async (name) => {
        mockSignIn.mockRejectedValue(
          Object.assign(new Error('nope'), { name }),
        );
        await reachVerify();
        type(/^Verification Code/, 'wrong');
        click('Verify Email');

        expect((await screen.findByRole('alert')).textContent).toBe(
          INVALID_VERIFICATION_CODE_MESSAGE,
        );
        expect(heading()).toBe('Verify Your Email');
      },
    );

    it('asks onSignUp again for a new code', async () => {
      const { onSignUp } = await reachVerify();
      onSignUp.mockClear();
      click('Send a new code');

      await waitFor(() =>
        expect(onSignUp).toHaveBeenCalledWith({
          firstName: 'Sam',
          lastName: 'Lee',
          email: 'sam@gmail.com',
        }),
      );
      expect(
        await screen.findByText(
          'If this email can be used, a new verification code was sent.',
        ),
      ).toBeTruthy();
    });

    it('reports a resend failure', async () => {
      const onSignUp = jest
        .fn()
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(new Error('Too many sign ups right now.'));
      await reachVerify(onSignUp);
      click('Send a new code');

      expect((await screen.findByRole('alert')).textContent).toBe(
        'Too many sign ups right now.',
      );
    });

    it('goes back to Sign Up', async () => {
      await reachVerify();
      click('Back to Sign Up');
      expect(heading()).toBe('Sign Up');
    });
  });

  describe('Choose Your Password view', () => {
    it('shows the password rules as helper text', async () => {
      await reachPassword();
      expect(
        screen.getByText(
          'Must be at least 8 characters long, 1 lowercase, 1 uppercase, 1 number, 1 symbol',
        ),
      ).toBeTruthy();
    });

    it('reports a weak password and a mismatch without calling Cognito', async () => {
      await reachPassword();
      type(/^Password/, 'weak');
      type(/^Confirm Password/, 'different');
      click('Create Account');

      expect(screen.getByText(/Your password must contain/)).toBeTruthy();
      expect(screen.getByText('The passwords do not match.')).toBeTruthy();
      expect(mockCompleteNewPassword).not.toHaveBeenCalled();
    });

    it('sets the password with Cognito, then finishes sign in', async () => {
      mockCompleteNewPassword.mockResolvedValue();
      mockIdentity.mockResolvedValue({
        id: 4,
        status: Status.PATIENT,
        firstName: 'Sam',
        lastName: 'Lee',
        email: 'sam@gmail.com',
      });
      const { onClose, onSignUp } = await reachPassword();
      type(/^Password/, VALID_PASSWORD);
      type(/^Confirm Password/, VALID_PASSWORD);
      click('Create Account');

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(mockCompleteNewPassword).toHaveBeenCalledWith(VALID_PASSWORD);
      // The password never goes to the sign up handler (the backend).
      expect(JSON.stringify(onSignUp.mock.calls)).not.toContain(VALID_PASSWORD);
    });

    it("re-verifies with the code and retries once if Cognito's challenge expired", async () => {
      mockIdentity.mockResolvedValue({
        id: 4,
        status: Status.PATIENT,
        firstName: 'Sam',
        lastName: 'Lee',
        email: 'sam@gmail.com',
      });
      const { onClose } = await reachPassword();
      mockSignIn.mockClear();
      mockCompleteNewPassword
        .mockRejectedValueOnce(
          Object.assign(new Error('expired'), {
            name: 'NotAuthorizedException',
          }),
        )
        .mockResolvedValueOnce();
      type(/^Password/, VALID_PASSWORD);
      type(/^Confirm Password/, VALID_PASSWORD);
      click('Create Account');

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(mockSignIn).toHaveBeenCalledWith('sam@gmail.com', 'Code-123');
      expect(mockCompleteNewPassword).toHaveBeenCalledTimes(2);
    });

    it('shows the error when Cognito rejects the password', async () => {
      await reachPassword();
      mockCompleteNewPassword.mockRejectedValue(
        Object.assign(new Error('bad'), { name: 'LimitExceededException' }),
      );
      type(/^Password/, VALID_PASSWORD);
      type(/^Confirm Password/, VALID_PASSWORD);
      click('Create Account');

      expect((await screen.findByRole('alert')).textContent).toBe(
        'Too many attempts, try again later.',
      );
      expect(heading()).toBe('Choose Your Password');
    });
  });

  describe('accessibility', () => {
    it('names the dialog after the current view and describes it', () => {
      renderModal();
      const dialog = screen.getByRole('dialog');
      expect(
        within(dialog).getByRole('heading', { name: 'Log In' }),
      ).toBeTruthy();
      expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
      expect(dialog.getAttribute('aria-describedby')).toBeTruthy();
    });

    it('links an error message to its field', async () => {
      renderModal();
      click('Log In');

      const email = screen.getByLabelText(/^Email/);
      expect(email.getAttribute('aria-invalid')).toBe('true');
      // Chakra links the error to the input (aria-errormessage) in an effect, so it appears just after the error renders.
      await waitFor(() => {
        const errorId = email.getAttribute('aria-errormessage') ?? '';
        expect(document.getElementById(errorId)?.textContent).toBe(
          'Enter your email.',
        );
      });
    });
  });
});
