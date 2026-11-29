import PatientSignUpForm from '@components/PatientSignUpForm';
import AnonymousLayout from '@containers/shared/AnonymousLayout';

/**
 * Public "Sign Up As a Patient" page (`/sign-up`), linked from the login page.
 * Shows the anonymous navbar above the unstyled sign up form.
 */
const PatientSignUp = () => (
  <AnonymousLayout>
    <PatientSignUpForm />
  </AnonymousLayout>
);

export default PatientSignUp;
