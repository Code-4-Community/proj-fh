import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import AuthModal from '@components/authModal/AuthModal';
import { AuthView } from '@components/authModal/types';

/** The views a `?view=` parameter may select, so reviewers can open the modal on any view that does not need an earlier step. */
const VIEWS: readonly AuthView[] = [
  'login',
  'newPassword',
  'forgotRequest',
  'forgotConfirm',
  'signUp',
];

/**
 * Temporary dev page (`/auth-modal-demo`, see app.tsx) with a single unstyled button that opens the authentication modal, so the modal
 * can be reviewed and tested before it is mounted on the landing page.
 *
 * Adding `?view=<name>` to the URL (`login`, `newPassword`, `forgotRequest`, `forgotConfirm`, `signUp`)
 * opens the modal on that view instead of Log In. This is a review aid only and goes away with this page.
 *
 * @returns The page with the button and the modal.
 */
const AuthModalDemo = () => {
  const [isOpen, setIsOpen] = useState(false);
  const requestedView = useSearchParams()[0].get('view');
  const initialView = VIEWS.find((view) => view === requestedView) ?? 'login';

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Open authentication modal
      </button>
      <AuthModal
        isOpen={isOpen}
        initialView={initialView}
        onClose={() => setIsOpen(false)}
      />
    </>
  );
};

export default AuthModalDemo;
