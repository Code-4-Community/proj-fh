import { ReactNode } from 'react';

interface AuthFooterProps {
  /** Plain text before the link, e.g. "Need a patient account?". Omit for a link-only footer. */
  text?: string;
  /** The link, normally an `AuthLinkButton`. */
  children: ReactNode;
}

/**
 * The centered line at the bottom of a view that points to another view,
 * e.g. "Need a patient account? Sign up".
 *
 * @param props - Optional lead-in text and the link.
 * @returns The footer line.
 */
const AuthFooter = ({ text, children }: AuthFooterProps) => (
  <p className="auth-footer">
    {text && <span>{text}</span>}
    {children}
  </p>
);

export default AuthFooter;
