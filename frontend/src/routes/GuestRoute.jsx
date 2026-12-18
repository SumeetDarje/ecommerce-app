import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth.js';
import PageLoader from '../components/common/PageLoader.jsx';
import { getPostLoginPath } from '../utils/navigation.js';

// Login/Register pages: if you're already logged in, you get redirected.
// This is also what performs the redirect right AFTER a successful login.
export default function GuestRoute() {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <PageLoader />;
  if (user) return <Navigate to={getPostLoginPath(user, location)} replace />;
  return <Outlet />;
}