import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Role } from '../types';
import { api } from '../api/client';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password?: string) => Promise<void>;
  register: (name: string, email: string, password?: string, role?: Role) => Promise<void>;
  logout: () => void;
  switchUser: (user: User) => Promise<void>;
  demoUsers: User[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('access_token'));
  const [loading, setLoading] = useState(true);
  const [demoUsers, setDemoUsers] = useState<User[]>([]);

  useEffect(() => {
    fetchDemoUsers();
    checkAuth();
  }, []);

  const fetchDemoUsers = async () => {
    try {
      const res = await api.get('/auth/demo-users');
      if (res.data.success) {
        setDemoUsers(res.data.data);
      }
    } catch (err) {
      console.warn('Failed to load demo users', err);
    }
  };

  const checkAuth = async () => {
    const savedToken = localStorage.getItem('access_token');
    if (!savedToken) {
      setLoading(false);
      return;
    }

    try {
      const res = await api.get('/auth/me');
      if (res.data.success) {
        setUser(res.data.data);
      }
    } catch {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password = 'customer123') => {
    const res = await api.post('/auth/login', { email, password });
    if (res.data.success) {
      const { user, accessToken, refreshToken } = res.data.data;
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('refresh_token', refreshToken);
      setUser(user);
      setToken(accessToken);
    }
  };

  const register = async (name: string, email: string, password = 'customer123', role: Role = 'CUSTOMER') => {
    const res = await api.post('/auth/register', { name, email, password, role });
    if (res.data.success) {
      const { user, accessToken, refreshToken } = res.data.data;
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('refresh_token', refreshToken);
      setUser(user);
      setToken(accessToken);
    }
  };

  const logout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setUser(null);
    setToken(null);
  };

  // Demo user fast-switcher (auto-logins as that user)
  const switchUser = async (targetUser: User) => {
    let password = 'customer123';
    if (targetUser.role === 'ADMIN') password = 'admin123';
    if (targetUser.role === 'ORGANISER') password = 'organiser123';
    await login(targetUser.email, password);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout,
        switchUser,
        demoUsers,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
