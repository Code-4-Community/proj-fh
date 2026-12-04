import { describe, expect, it, jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RequireStatus } from './RequireStatus';
import { Status } from '../types';

jest.mock('./AuthProvider', () => ({
  useAuth: () => ({ authState: 'unauthenticated', user: null }),
}));

describe('RequireStatus', () => {
  it('sends unauthenticated users to the landing page', async () => {
    render(
      <MemoryRouter initialEntries={['/protected']}>
        <Routes>
          <Route element={<RequireStatus allowed={[Status.ADMIN]} />}>
            <Route path="/protected" element={<p>Protected</p>} />
          </Route>
          <Route path="/" element={<p>Landing page</p>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Landing page')).not.toBeNull();
    expect(screen.queryByText('Protected')).toBeNull();
  });
});
