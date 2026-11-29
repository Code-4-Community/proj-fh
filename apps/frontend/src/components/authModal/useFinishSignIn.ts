import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthProvider';
import { getIdentityAfterSignIn } from '../../auth/backendIdentity';
import { navigateHome } from '../../auth/homePath';

/**
 * Returns the function the modal runs once Cognito has signed the user in. It loads the user's identity
 * from the backend, refreshes the auth context so route guards see them, closes the modal and sends them
 * to the home page for their role. This mirrors what LoginForm does after sign in.
 *
 * @param onDone Called after the identity is loaded, just before navigating (the modal passes its close handler).
 * @returns An async function to call after a successful Cognito sign in.
 */
export const useFinishSignIn = (onDone: () => void) => {
  const navigate = useNavigate();
  const { refresh } = useAuth();

  return async () => {
    const identity = await getIdentityAfterSignIn();
    await refresh();
    onDone();
    navigateHome(navigate, identity);
  };
};
