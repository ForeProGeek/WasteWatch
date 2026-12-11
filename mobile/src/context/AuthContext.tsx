import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User, UserRole } from '../types';
import { authApi } from '../api/auth.api';
import { setUnauthorizedHandler } from '../api/client';

const TOKEN_KEY = 'user_token';
const USER_PROFILE_KEY = 'user_profile';

interface AuthContextType {
  user: User | null;
  token: string | null;
  role: UserRole | null;
  login: (email: string, pass: string) => Promise<void>;
  register: (payload: any) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(async () => {
    await AsyncStorage.multiRemove([TOKEN_KEY, USER_PROFILE_KEY]);
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  useEffect(() => {
    const loadStoredUser = async () => {
      try {
        const storedToken = await AsyncStorage.getItem(TOKEN_KEY);
        if (!storedToken) return;

        setToken(storedToken);

        try {
          const profile = await authApi.getMe();
          setUser(profile);
          await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(profile));
        } catch (err: any) {
          const status = err?.response?.status;
          if (status === 401 || status === 403) {
            // Token expired, invalid, or account deactivated
            await AsyncStorage.multiRemove([TOKEN_KEY, USER_PROFILE_KEY]);
            setToken(null);
            setUser(null);
          } else {
            // Offline or temporary server outage: restore cached user profile
            const cachedProfile = await AsyncStorage.getItem(USER_PROFILE_KEY);
            if (cachedProfile) {
              setUser(JSON.parse(cachedProfile));
            }
          }
        }
      } finally {
        setIsLoading(false);
      }
    };
    loadStoredUser();
  }, []);

  const login = async (email: string, pass: string) => {
    const res = await authApi.login(email, pass);
    const { token: receivedToken, user: receivedUser } = res.data;
    await AsyncStorage.setItem(TOKEN_KEY, receivedToken);
    await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(receivedUser));
    setToken(receivedToken);
    setUser(receivedUser);
  };

  const register = async (payload: any) => {
    const res = await authApi.register(payload);
    const { token: receivedToken, user: receivedUser } = res.data;
    await AsyncStorage.setItem(TOKEN_KEY, receivedToken);
    await AsyncStorage.setItem(USER_PROFILE_KEY, JSON.stringify(receivedUser));
    setToken(receivedToken);
    setUser(receivedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role || null,
        login,
        register,
        logout,
        isLoading,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
