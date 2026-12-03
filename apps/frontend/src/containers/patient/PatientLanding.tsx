//TODO: Remove Stubbed Patient Landing
import { useNavigate } from 'react-router-dom';
import Navbar from '@components/navbar/Navbar';
import { useAuth } from '../../auth/AuthProvider';
import { signOutUser } from '../../auth/cognito';

/**
 * Stub landing page for signed-in patients (`/patient-home`), so patient sign up and log in have
 * somewhere to go until the real patient pages exist. Only patients can reach it (see app.tsx).
 *
 * @returns The stub page with the patient's name and a sign out button.
 */
const PatientLanding = () => {
  const navigate = useNavigate();
  const { user, clear } = useAuth();

  const handleSignOut = async () => {
    await signOutUser();
    clear();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <Navbar items={[]} logoTo="/" />
      <main>
        <h1>Patient landing (stub)</h1>
        <p>
          Signed in as {user?.firstName} {user?.lastName} ({user?.email})
        </p>
        <button type="button" onClick={handleSignOut}>
          Sign out
        </button>
      </main>
    </>
  );
};

export default PatientLanding;
