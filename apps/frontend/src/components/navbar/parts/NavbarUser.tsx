import { Avatar, Button, Menu, Text } from '@chakra-ui/react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../auth/AuthProvider';
import { signOutUser } from '../../../auth/cognito';

interface NavbarUserProps {
  /** The user's first name. */
  firstName: string;
  /** The user's last name. */
  lastName: string;
  /** Path to the user's profile. */
  to: string;
}

/**
 * The user section of the navbar, with links to the profile and sign out.
 * The full name is truncated with an ellipsis if too long.
 *
 * @param props - The user's first and last name and the path to link to.
 * @returns The user section and its menu.
 */
const NavbarUser = ({ firstName, lastName, to }: NavbarUserProps) => {
  const fullName = `${firstName} ${lastName}`.trim();
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`;
  const navigate = useNavigate();
  const { clear } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');

  const handleSignOut = async () => {
    setError('');
    setSigningOut(true);
    try {
      await signOutUser();
      clear();
      navigate('/login', { replace: true });
    } catch {
      setError("Couldn't sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="navbar-user-container">
      <Menu.Root
        positioning={{ placement: 'bottom-end' }}
        onOpenChange={({ open }) => {
          if (open) setError('');
        }}
      >
        <Menu.Trigger asChild>
          <Button
            unstyled
            display="flex"
            alignItems="center"
            minWidth={0}
            className="navbar-user"
            aria-label={`Account menu, ${fullName}`}
          >
            <Avatar.Root
              unstyled
              display="flex"
              alignItems="center"
              justifyContent="center"
              flexShrink={0}
              className="navbar-avatar"
              aria-hidden="true"
            >
              <Avatar.Fallback>{initials}</Avatar.Fallback>
            </Avatar.Root>
            <Text as="span" truncate className="navbar-user-name">
              {fullName}
            </Text>
            <span className="navbar-user-chevron" aria-hidden="true" />
          </Button>
        </Menu.Trigger>
        <Menu.Positioner>
          <Menu.Content unstyled className="navbar-user-menu">
            <Menu.Item
              unstyled
              value="profile"
              className="navbar-user-menu-item"
              onSelect={() => navigate(to)}
            >
              Profile
            </Menu.Item>
            <Menu.Item
              unstyled
              value="sign-out"
              className="navbar-user-menu-item"
              disabled={signingOut}
              onSelect={() => void handleSignOut()}
            >
              {signingOut ? 'Signing out...' : 'Sign out'}
            </Menu.Item>
          </Menu.Content>
        </Menu.Positioner>
      </Menu.Root>
      {error && (
        <p className="navbar-user-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
};

export default NavbarUser;
