import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadCurrentUser() {
    const token = localStorage.getItem('campuspass_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await api.get('/auth/me');
      setUser(res.data.data.user);
    } catch {
      localStorage.removeItem('campuspass_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadCurrentUser();
  }, []);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    const { user: loggedUser, token } = res.data.data;
    localStorage.setItem('campuspass_token', token);
    setUser(loggedUser);
    return loggedUser;
  }

  async function register(payload) {
    const res = await api.post('/auth/register', payload);
    const { user: newUser, token } = res.data.data;
    localStorage.setItem('campuspass_token', token);
    setUser(newUser);
    return newUser;
  }

  async function loginWithGoogle(credential, role = 'attendee') {
    const res = await api.post('/auth/google', { credential, role });
    const { user: googleUser, token } = res.data.data;
    localStorage.setItem('campuspass_token', token);
    setUser(googleUser);
    return googleUser;
  }

  function logout() {
    localStorage.removeItem('campuspass_token');
    setUser(null);
  }

  function getDashboardPath(role = user?.role) {
    if (role === 'admin') return '/admin';
    if (role === 'organiser') return '/organiser';
    return '/attendee';
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        loginWithGoogle,
        logout,
        refreshUser: loadCurrentUser,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
