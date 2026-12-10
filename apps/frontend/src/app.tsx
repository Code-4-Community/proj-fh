import { createBrowserRouter, RouterProvider } from 'react-router-dom';

import Root from '@containers/auth/Root';
import NotFound from '@containers/NotFound';
import Test from '@containers/dev/Test';
import Success from '@containers/auth/Success';
import Home from '@containers/admin/Home';
import ReviewQueue from '@containers/admin/ReviewQueue';
import ManageResources from '@containers/admin/ManageResources';
import ResourceEdit from '@containers/admin/ResourceEdit';
import ManageStaff from '@containers/admin/ManageStaff';
import Profile from '@containers/shared/Profile';
import AdminLayout from '@containers/admin/AdminLayout';
import StaffLayout from '@containers/staff/StaffLayout';
import AllRoleLayout from '@containers/shared/AllRoleLayout';
import MyResources from '@containers/staff/MyResources';
import AllResources from '@containers/staff/AllResources';
import SubmitHousingResource from '@containers/staff/SubmitHousingResource';
import SubmitFoodResource from '@containers/staff/SubmitFoodResource';
import ForgotPasswordRequestForm from '@components/ForgotPasswordRequestForm';
import ForgotPasswordConfirmForm from '@components/ForgotPasswordConfirmForm';
import { AuthProvider } from './auth/AuthProvider';
import { RequireStatus } from './auth/RequireStatus';
import { Status } from './types';
import ModalDemo from '@containers/dev/ModalDemo';
import AuthModalDemo from '@containers/dev/AuthModalDemo';
import AnonymousLayout from '@containers/shared/AnonymousLayout';
import PublicResources from '@containers/public/PublicResources';
import EditResource from '@containers/EditResource';
import ForgotPassword from '@containers/auth/forgotPassword';
import PatientSignUp from '@containers/auth/PatientSignUp';
//TODO: Remove Stubbed Patient Landing
import PatientLanding from '@containers/patient/PatientLanding';
import { PATIENT_HOME_PATH } from './auth/homePath';
import Landing from '@containers/public/Landing';

/**
 * The main application component that sets up the router and provides it to the React application.
 * This component uses React Router to define the application's routes and their corresponding components.
 *
 * Public routes: Pages that don't require login, shown under the anonymous navbar (Resources, Log In)
 * 
 * Root route: Public landing page. The login page is available at /login.
 * Test route: Temporary test component that comes from Scaffolding
 * Success route: Temporary route that displays a success page, right now configured specifically for success in signing in.
 * Modal demo route: Unlinked page for trying the six Modal configurations
 * Auth modal demo route: Unlinked page with a button that opens the authentication modal; add ?view=signUp (or login,
 * newPassword, forgotRequest, forgotConfirm) to open it on that view
 * Edit resource route: The Edit Resource page for a given resource. Data is hardcoded for now, so any resourceId shows the same page.
 * Sign up route: Public "Sign Up As a Patient" page, linked from the login page.
 * Patient home route: Stubbed landing page for signed-in patients until the real patient pages exist.
 */
const router = createBrowserRouter([
  {
    path: '/',
    element: <Landing />,
    errorElement: <NotFound />,
  },
  {
    path: '/login',
    element: <Root />,
    errorElement: <NotFound />,
  },
  {
    path: '/test',
    element: <Test />,
  },
  {
    path: '/modal-demo',
    element: <ModalDemo />,
  },
    {
    path: '/landing',
    element: <Landing />,
  },
  {
    path: '/auth-modal-demo',
    element: <AuthModalDemo />,
  },
  {
    element: <AnonymousLayout />,
    children: [{ path: '/public-resources', element: <PublicResources /> }],
  },
  {
    element: <RequireStatus allowed={[Status.ADMIN]} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { path: '/success', element: <Success /> },
          { path: '/home', element: <Home /> },
          { path: '/review-queue', element: <ReviewQueue /> },
          { path: '/resources', element: <ManageResources /> },
          { path: '/resources/:resourceId/edit', element: <EditResource /> },
          { path: '/manage-staff', element: <ManageStaff /> },
        ],
      },
    ],
    errorElement: <NotFound />,
  },
  {
    element: <RequireStatus allowed={[Status.COMMUNITY_STAFF]} />,
    children: [
      {
        element: <StaffLayout />,
        children: [
          { path: '/my-resources', element: <MyResources /> },
          { path: '/my-resources/:resourceId/edit', element: <EditResource /> },
          { path: '/all-resources', element: <AllResources /> },
          {
            path: '/submit-resource/housing',
            element: <SubmitHousingResource />,
          },
          { path: '/submit-resource/food', element: <SubmitFoodResource /> },
        ],
      },
    ],
    errorElement: <NotFound />,
  },
  {
    element: (
      <RequireStatus allowed={[Status.ADMIN, Status.COMMUNITY_STAFF]} />
    ),
    children: [
      {
        element: <AllRoleLayout />,
        children: [{ path: '/profile', element: <Profile /> }],
      },
    ],
    errorElement: <NotFound />,
  },
  {
    element: <RequireStatus allowed={[Status.PATIENT]} />,
    children: [
      //TODO: Remove Stubbed Patient Landing
      { path: PATIENT_HOME_PATH, element: <PatientLanding /> },
    ],
    errorElement: <NotFound />,
  },
  {
    path: '/sign-up',
    element: <PatientSignUp />,
  },
  {
    path: '/forgot-password',
    element: <ForgotPassword />,
    children: [
      { index: true, element: <ForgotPasswordRequestForm /> },
      { path: 'confirm', element: <ForgotPasswordConfirmForm /> },
    ],
  }
]);

/**
 * The App component is responsible for initializing the router and providing it to the rest of the application.
 * This component is the entry point of the React application and ensures that the routing is properly configured.
 *
 * @returns The main application component that provides the router to the React application.
 */
export const App = () => {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
};

export default App;