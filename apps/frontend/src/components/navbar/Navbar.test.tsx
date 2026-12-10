import { describe, expect, it, jest } from '@jest/globals';
import { ChakraProvider, defaultSystem } from '@chakra-ui/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Navbar from './Navbar';

jest.mock('./navbar.css', () => ({}));
jest.mock('../../assets/logo.png', () => 'logo.png');
jest.mock('./parts/NavbarUser', () => ({
  __esModule: true,
  default: () => <span>Signed-in user</span>,
}));

describe('Navbar items', () => {
  it('calls onClick instead of navigating when an item has a click handler', () => {
    const onClick = jest.fn();
    render(
      <ChakraProvider value={defaultSystem}>
        <MemoryRouter initialEntries={['/other']}>
          <Routes>
            <Route
              path="/other"
              element={
                <Navbar
                  items={[{ label: 'Log In', path: '/login', onClick }]}
                />
              }
            />
            <Route path="/login" element={<p>Login page</p>} />
          </Routes>
        </MemoryRouter>
      </ChakraProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Log In' }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('Login page')).toBeNull();
  });
});

describe('Navbar logo', () => {
  it('navigates to the landing page when a logo destination is provided', async () => {
    render(
      <ChakraProvider value={defaultSystem}>
        <MemoryRouter initialEntries={['/other']}>
          <Routes>
            <Route path="/other" element={<Navbar items={[]} logoTo="/" />} />
            <Route path="/" element={<p>Landing page</p>} />
          </Routes>
        </MemoryRouter>
      </ChakraProvider>,
    );

    fireEvent.click(
      screen.getByRole('link', { name: 'Fenway Health landing page' }),
    );
    expect(await screen.findByText('Landing page')).not.toBeNull();
  });

  it('keeps the logo unlinked when no destination is provided', () => {
    render(
      <ChakraProvider value={defaultSystem}>
        <MemoryRouter>
          <Navbar
            items={[]}
            user={{
              firstName: 'Sam',
              lastName: 'Staff',
              profilePath: '/profile',
            }}
          />
        </MemoryRouter>
      </ChakraProvider>,
    );

    expect(screen.getByAltText('Fenway Health')).not.toBeNull();
    expect(
      screen.queryByRole('link', { name: 'Fenway Health landing page' }),
    ).toBeNull();
  });
});
