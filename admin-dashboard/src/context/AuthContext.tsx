import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { adminApi } from '../api/admin.api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(
    localStorage.getItem('wastewatch_admin_token')
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('wastewatch_admin_token');
      if (storedToken) {
        try {
          const profile = await adminApi.getMe();
          if (profile.role !== 'ADMIN') {
            throw new Error('Unauthorized role');
          }
          setUser(profile);
        } catch {
          logout();
        }
      }
      setIsLoading(false);
    };
    initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const res = await adminApi.login(email, password);
    const { token: receivedToken, user: receivedUser } = res.data;

    if (receivedUser.role !== 'ADMIN') {
      throw new Error('Access denied. Administrator privileges are required.');
    }

    localStorage.setItem('wastewatch_admin_token', receivedToken);
    localStorage.setItem('wastewatch_admin_user', JSON.stringify(receivedUser));
    setToken(receivedToken);
    setUser(receivedUser);
  };

  const logout = () => {
    localStorage.removeItem('wastewatch_admin_token');
    localStorage.removeItem('wastewatch_admin_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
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
