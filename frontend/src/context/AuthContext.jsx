import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import PropTypes from 'prop-types';
import api from '../services/api';

const AuthContext = createContext(null);

/**
 * Decode the payload segment of a JWT (base64url → JSON).
 * Returns null when the token is malformed.
 */
function decodeTokenPayload(token) {
  try {
    const base64Url = token.split('.')[1];
    if (!base64Url) return null;
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * Extract the user object we care about from a JWT payload.
 */
function userFromPayload(payload) {
  if (!payload) return null;
  return {
    id: payload.sub ?? null,
    email:
      payload.email ??
      payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'] ??
      null,
    role:
      payload.role ??
      payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ??
      null,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  /* Hydrate user from stored token on mount */
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (token) {
      const payload = decodeTokenPayload(token);
      setUser(userFromPayload(payload));
    }
    setLoading(false);
  }, []);

  const login = useCallback(async (email, password) => {
    const response = await api.post('/api/v1/auth/login', { email, password });
    const { token } = response.data;
    localStorage.setItem('authToken', token);
    const payload = decodeTokenPayload(token);
    setUser(userFromPayload(payload));
    return response.data;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('authToken');
    setUser(null);
    window.location.href = '/login';
  }, []);

  const isAuthenticated = !!user;

  const value = useMemo(
    () => ({ user, loading, login, logout, isAuthenticated }),
    [user, loading, login, logout, isAuthenticated]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

AuthProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

export default AuthContext;
