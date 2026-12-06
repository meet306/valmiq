import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCurrentUser,
  loginOrganizationUser,
  logoutUser,
} from '../services/auth';

const AuthContext = createContext(null);

export function getDashboardPathForRole(role) {
  switch (role) {
    case 'SUPERADMIN':
      return '/superadmin';
    case 'ORGANIZATION_ADMIN':
      return '/org';
    case 'SUB_ADMIN':
      return '/subadmin';
    case 'EMPLOYEE':
      return '/employee';
    default:
      return '/login';
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const current = await fetchCurrentUser();
      setUser(current);
      return current;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (payload) => {
    const authenticated = await loginOrganizationUser(payload);
    setUser(authenticated);
    return authenticated;
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
  }, []);

  const hasPermission = useCallback(
    (permissionName) => {
      if (!user) return false;
      if (user.role === 'ORGANIZATION_ADMIN') return true;
      if (user.role !== 'SUB_ADMIN') return false;
      return Array.isArray(user.permissions) && user.permissions.includes(permissionName);
    },
    [user]
  );

  const hasAnyPermission = useCallback(
    (permissionNames) => permissionNames.some((perm) => hasPermission(perm)),
    [hasPermission]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        logout,
        refreshUser,
        hasPermission,
        hasAnyPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
