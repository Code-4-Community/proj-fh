import { Dialog } from '@chakra-ui/react';

interface AuthHeaderProps {
  /** Heading of the current view, e.g. "Log In". */
  title: string;
  /** One or two sentences under the heading explaining the view. */
  description: string;
}

/**
 * The title and description at the top of every authentication view. They are the dialog's accessible
 * name and description, so screen readers announce them when the modal opens or the view changes.
 *
 * @param props - The title and description text.
 * @returns The header block.
 */
const AuthHeader = ({ title, description }: AuthHeaderProps) => (
  <header className="auth-header">
    <Dialog.Title className="auth-title">{title}</Dialog.Title>
    <Dialog.Description className="auth-description">
      {description}
    </Dialog.Description>
  </header>
);

export default AuthHeader;
