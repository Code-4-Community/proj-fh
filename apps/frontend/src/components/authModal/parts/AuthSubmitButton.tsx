import { Button } from '@chakra-ui/react';

interface AuthSubmitButtonProps {
  /** Label shown normally, e.g. "Log In". */
  label: string;
  /** Label shown while the request is in flight, e.g. "Logging in...". */
  busyLabel: string;
  /** Whether a request is in flight. Disables the button to prevent double submits. */
  busy: boolean;
}

/**
 * The full-width primary button that submits an authentication form.
 * Must be rendered inside a `<form>`; it submits it on click.
 *
 * @param props - The idle label, busy label and busy flag.
 * @returns The submit button.
 */
const AuthSubmitButton = ({
  label,
  busyLabel,
  busy,
}: AuthSubmitButtonProps) => (
  <Button unstyled type="submit" className="auth-submit" disabled={busy}>
    {busy ? busyLabel : label}
  </Button>
);

export default AuthSubmitButton;
