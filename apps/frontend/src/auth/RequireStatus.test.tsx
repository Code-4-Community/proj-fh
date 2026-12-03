import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RequireStatus } from './RequireStatus';
import { Status } from '../types';

jest.mock('./AuthProvider', () => ({
  useAuth: () => ({ authState: 'unauthenticated', user: null }),
}));

describe('RequireStatus', () => {
  it('sends unauthenticated users to the login page', async () => {
    render(
      <MemoryRouter initialEntries={['/protected']}>
        <Routes>
          <Route element={<RequireStatus allowed={[Status.ADMIN]} />}>
            <Route path="/protected" element={<p>Protected</p>} />
          </Route>
          <Route path="/login" element={<p>Login page</p>} />
          <Route path="/" element={<p>Landing page</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Login page')).not.toBeNull();
    expect(screen.queryByText('Protected')).toBeNull();
  });
});
