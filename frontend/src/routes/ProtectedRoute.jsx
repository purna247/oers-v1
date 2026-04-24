import { Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute = ({ allowedRoles }) => {
  const { user, token } = useAuth();
  const location = useLocation();

  if (!token || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.must_change_password && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }

  if (user.must_change_password && location.pathname === '/change-password') {
    return <Outlet />;
  }

  if (!user.must_change_password && location.pathname === '/change-password') {
    // If they don't need to change password but try to go there
    return <Navigate to="/" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to their correct dashboard
    const dashboardPaths = {
      admin: '/admin/dashboard',
      advisor: '/advisor/students',
      student: '/student/dashboard'
    };
    return <Navigate to={dashboardPaths[user.role] || '/login'} replace />;
  }

  return <Outlet />;
};

export const PublicRoute = () => {
  const { user, token } = useAuth();
  
  if (token && user) {
    if (user.must_change_password) {
      return <Navigate to="/change-password" replace />;
    }
    // Auto redirect to appropriate dashboard
    const dashboardPaths = {
      admin: '/admin/dashboard',
      advisor: '/advisor/students',
      student: '/student/dashboard'
    };
    return <Navigate to={dashboardPaths[user.role] || '/'} replace />;
  }

  return <Outlet />;
};
