import type { NavigateFunction } from 'react-router-dom';
import { Status, User } from '../types';

/** Where patients land after signing in. Points at the stubbed landing page for now. */
export const PATIENT_HOME_PATH = '/patient-home';

/**
 * The page a user is sent to right after signing in, based on their role.
 * Shared by the login page, the session check on `/` and the authentication modal so they stay in sync.
 *
 * @param status The signed-in user's Status from the backend.
 * @returns The path to navigate to. Unknown statuses fall back to the temporary `/success` page.
 */
export const homePathFor = (status: Status): string => {
  switch (status) {
    case Status.ADMIN:
      return '/home';
    case Status.COMMUNITY_STAFF:
      return '/my-resources';
    case Status.PATIENT:
      return PATIENT_HOME_PATH;
    default:
      return '/success';
  }
};

/**
 * Sends a just-signed-in user to their home page, replacing the login entry in history.
 * Only the temporary `/success` page needs the email, so only it receives navigation state.
 *
 * @param navigate The router's navigate function.
 * @param identity The signed-in user's backend record.
 */
export const navigateHome = (
  navigate: NavigateFunction,
  identity: Pick<User, 'status' | 'email'>,
): void => {
  const path = homePathFor(identity.status);
  if (path === '/success') {
    navigate(path, { replace: true, state: { email: identity.email } });
  } else {
    navigate(path, { replace: true });
  }
};
