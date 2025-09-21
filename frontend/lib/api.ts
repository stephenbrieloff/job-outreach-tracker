import axios, { AxiosError, AxiosResponse } from 'axios';
import Cookies from 'js-cookie';
import { toast } from 'react-hot-toast';

import type { 
  User, 
  AuthResponse, 
  LoginRequest, 
  RegisterRequest,
  OutreachEntry,
  CreateOutreachRequest,
  DashboardSummary,
  OutreachFilters,
  PaginatedResponse,
  AIMessageRequest,
  AIMessageResponse,
  UserPreferences,
  ApiResponse
} from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// Create axios instance
const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token management
const TOKEN_KEY = 'auth_token';
const REFRESH_TOKEN_KEY = 'refresh_token';

export const tokenManager = {
  getToken: () => Cookies.get(TOKEN_KEY),
  setToken: (token: string) => {
    Cookies.set(TOKEN_KEY, token, { expires: 7, secure: true, sameSite: 'strict' });
  },
  getRefreshToken: () => Cookies.get(REFRESH_TOKEN_KEY),
  setRefreshToken: (token: string) => {
    Cookies.set(REFRESH_TOKEN_KEY, token, { expires: 30, secure: true, sameSite: 'strict' });
  },
  clearTokens: () => {
    Cookies.remove(TOKEN_KEY);
    Cookies.remove(REFRESH_TOKEN_KEY);
  },
};

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = tokenManager.getToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for token refresh and error handling
api.interceptors.response.use(
  (response: AxiosResponse) => {
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as any;

    // Handle token expiration
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = tokenManager.getRefreshToken();
        if (refreshToken) {
          const response = await axios.post(`${API_BASE_URL}/api/auth/refresh`, {
            refreshToken,
          });

          const { token, refreshToken: newRefreshToken } = response.data;
          tokenManager.setToken(token);
          tokenManager.setRefreshToken(newRefreshToken);

          // Retry the original request
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        tokenManager.clearTokens();
        window.location.href = '/auth/login';
        return Promise.reject(refreshError);
      }
    }

    // Handle other errors
    if (error.response?.data?.error) {
      const errorMessage = error.response.data.error.message || 'An error occurred';
      toast.error(errorMessage);
    } else if (error.message) {
      toast.error(error.message);
    }

    return Promise.reject(error);
  }
);

// Authentication API
export const authApi = {
  login: async (data: LoginRequest): Promise<AuthResponse> => {
    const response = await api.post('/auth/login', data);
    const authData = response.data;
    
    // Store tokens
    tokenManager.setToken(authData.token);
    tokenManager.setRefreshToken(authData.refreshToken);
    
    return authData;
  },

  register: async (data: RegisterRequest): Promise<AuthResponse> => {
    const response = await api.post('/auth/register', data);
    const authData = response.data;
    
    // Store tokens
    tokenManager.setToken(authData.token);
    tokenManager.setRefreshToken(authData.refreshToken);
    
    return authData;
  },

  logout: async () => {
    tokenManager.clearTokens();
    window.location.href = '/';
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await api.get('/auth/me');
    return response.data.user;
  },

  forgotPassword: async (email: string): Promise<string> => {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data.message;
  },
};

// Outreach API
export const outreachApi = {
  getEntries: async (filters: OutreachFilters = {}): Promise<PaginatedResponse<OutreachEntry>> => {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        params.append(key, value.toString());
      }
    });

    const response = await api.get(`/outreach?${params.toString()}`);
    return response.data;
  },

  getEntry: async (id: string): Promise<OutreachEntry> => {
    const response = await api.get(`/outreach/${id}`);
    return response.data.entry;
  },

  createEntry: async (data: CreateOutreachRequest): Promise<OutreachEntry> => {
    const response = await api.post('/outreach', data);
    return response.data.entry;
  },

  updateEntry: async (id: string, data: Partial<CreateOutreachRequest>): Promise<OutreachEntry> => {
    const response = await api.put(`/outreach/${id}`, data);
    return response.data.entry;
  },

  deleteEntry: async (id: string): Promise<void> => {
    await api.delete(`/outreach/${id}`);
  },

  getDashboard: async (): Promise<DashboardSummary> => {
    const response = await api.get('/outreach/dashboard');
    return response.data.summary;
  },
};

// AI API
export const aiApi = {
  generateMessage: async (data: AIMessageRequest): Promise<AIMessageResponse> => {
    const response = await api.post('/ai/generate-message', data);
    return response.data;
  },
};

// User API
export const userApi = {
  getPreferences: async (): Promise<UserPreferences> => {
    const response = await api.get('/user/preferences');
    return response.data.preferences;
  },

  updatePreferences: async (data: Partial<UserPreferences>): Promise<UserPreferences> => {
    const response = await api.put('/user/preferences', data);
    return response.data.preferences;
  },
};

// Analytics API
export const analyticsApi = {
  getSummary: async () => {
    const response = await api.get('/analytics/summary');
    return response.data;
  },
};

// Health check
export const healthCheck = async () => {
  const response = await axios.get(`${API_BASE_URL}/health`);
  return response.data;
};

export default api;
