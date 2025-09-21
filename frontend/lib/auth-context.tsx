import React, { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useQuery, useQueryClient } from 'react-query';
import { toast } from 'react-hot-toast';

import { authApi, tokenManager } from './api';
import type { User, LoginRequest, RegisterRequest } from '../types';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Query for current user
  const { data: userData, isLoading, error } = useQuery(
    'currentUser',
    authApi.getCurrentUser,
    {
      enabled: !!tokenManager.getToken() && isInitialized,
      retry: false,
      onSuccess: (data) => {
        setUser(data);
      },
      onError: () => {
        // Token is invalid, clear it
        tokenManager.clearTokens();
        setUser(null);
      },
    }
  );

  useEffect(() => {
    // Check for existing token on mount
    const token = tokenManager.getToken();
    setIsInitialized(true);
    
    if (!token) {
      setUser(null);
    }
  }, []);

  const login = async (data: LoginRequest) => {
    try {
      const response = await authApi.login(data);
      setUser(response.user);
      queryClient.invalidateQueries('currentUser');
      toast.success('Welcome back!');
      router.push('/dashboard');
    } catch (error: any) {
      // Error is already handled by the API interceptor
      throw error;
    }
  };

  const register = async (data: RegisterRequest) => {
    try {
      const response = await authApi.register(data);
      setUser(response.user);
      queryClient.invalidateQueries('currentUser');
      toast.success(`Welcome, ${response.user.firstName}!`);
      router.push('/dashboard');
    } catch (error: any) {
      // Error is already handled by the API interceptor
      throw error;
    }
  };

  const logout = async () => {
    try {
      await authApi.logout();
      setUser(null);
      queryClient.clear();
      toast.success('Logged out successfully');
    } catch (error) {
      // Even if the API call fails, we still want to clear local state
      tokenManager.clearTokens();
      setUser(null);
      queryClient.clear();
      router.push('/');
    }
  };

  const value: AuthContextType = {
    user,
    isLoading: !isInitialized || isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
