import { Navigate } from 'react-router-dom';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';

export default function ProtectedRoute({
  allowedRoles,
  requiredPermissions = [],
  requireAllPermissions = true,
  children,
}) {
  const { user, loading, hasPermission, hasAnyPermission } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Verifying session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  if (requiredPermissions.length > 0 && user.role === 'SUB_ADMIN') {
    const allowed = requireAllPermissions
      ? requiredPermissions.every((perm) => hasPermission(perm))
      : hasAnyPermission(requiredPermissions);

    if (!allowed) {
      return <Navigate to={getDashboardPathForRole(user.role)} replace />;
    }
  }

  return children;
}
