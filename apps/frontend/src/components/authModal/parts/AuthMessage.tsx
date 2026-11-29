interface AuthMessageProps {
  /** `error` is announced immediately and shown in red; `notice` is a polite confirmation. */
  kind: 'error' | 'notice';
  /** The message text. */
  children: string;
}

/**
 * A short form-level message: an error from the server or a confirmation such as "Your password was changed".
 * Field-level validation messages belong on `AuthField` instead.
 *
 * @param props - Whether it is an error or a notice, and the text.
 * @returns The message paragraph.
 */
const AuthMessage = ({ kind, children }: AuthMessageProps) => (
  <p
    role={kind === 'error' ? 'alert' : 'status'}
    className={`auth-message auth-message-${kind}`}
  >
    {children}
  </p>
);

export default AuthMessage;
