import { ReactNode } from 'react';
import { Button } from '@chakra-ui/react';

interface AuthLinkButtonProps {
  /** Called when the link is clicked. */
  onClick: () => void;
  /** Disables the link, e.g. while a request is in flight. Defaults to false. */
  disabled?: boolean;
  /** The link text. */
  children: ReactNode;
}

/**
 * A button that looks like a blue text link, used to switch between views ("Sign up", "Forgot Password").
 * It is a real button rather than an anchor because it changes the modal's view instead of navigating.
 * It never submits the surrounding form.
 *
 * @param props - The click handler, optional disabled flag and link text.
 * @returns The link-styled button.
 */
const AuthLinkButton = ({
  onClick,
  disabled = false,
  children,
}: AuthLinkButtonProps) => (
  <Button
    unstyled
    type="button"
    className="auth-link"
    disabled={disabled}
    onClick={onClick}
  >
    {children}
  </Button>
);

export default AuthLinkButton;
