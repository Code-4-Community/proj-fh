import { describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { confirmPasswordReset } from '../auth/cognito';
import ForgotPasswordConfirmForm from './ForgotPasswordConfirmForm';

jest.mock('../auth/amplify', () => ({ isAmplifyConfigured: () => true }));
jest.mock('../auth/cognito', () => ({
  confirmPasswordReset: jest.fn(),
  requestPasswordReset: jest.fn(),
}));
jest.mock(
  '@containers/auth/forgotPassword',
  () => ({
    useForgotPasswordContext: () => ({ email: 'sam@example.com' }),
  }),
  { virtual: true },
);

const LoginPage = () => {
  const { state } = useLocation();
  return <p>{state?.passwordReset ? 'Password reset complete' : 'Login'}</p>;
};

describe('ForgotPasswordConfirmForm', () => {
  it('returns to login with the reset confirmation after a successful reset', async () => {
    jest.mocked(confirmPasswordReset).mockResolvedValue();
    render(
      <MemoryRouter initialEntries={['/forgot-password/confirm']}>
        <Routes>
          <Route
            path="/forgot-password/confirm"
            element={<ForgotPasswordConfirmForm />}
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<p>Landing page</p>} />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.change(screen.getByLabelText('Verification code'), {
      target: { value: '123456' },
    });
    fireEvent.change(screen.getByLabelText('New password'), {
      target: { value: 'Passw0rd!' },
    });
    fireEvent.change(screen.getByLabelText('Confirm new password'), {
      target: { value: 'Passw0rd!' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Reset password' }));

    expect(await screen.findByText('Password reset complete')).not.toBeNull();
  });
});
