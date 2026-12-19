import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import FullScreenLoader from '../ui/FullScreenLoader';

export default function PublicOnlyRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (isAuthenticated) return <Navigate to={location.state?.from?.pathname || '/'} replace />;
  return <Outlet />;
}
