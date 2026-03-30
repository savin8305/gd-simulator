'use client';

import { create } from 'zustand';
import type { User, AuthResponse, LoginRequest, RegisterRequest } from '@arenagd/shared';
import api from '@/lib/api';
import { setToken, removeToken, isAuthenticated, decodeToken, getToken } from '@/lib/auth';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (credentials: LoginRequest) => Promise<void>;
  register: (data: RegisterRequest) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  initialize: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  initialize: () => {
    const authenticated = isAuthenticated();
    if (authenticated) {
      const token = getToken();
      if (token) {
        const payload = decodeToken(token);
        if (payload) {
          set({
            isAuthenticated: true,
            isLoading: false,
          });
          api
            .get<User>('/auth/me')
            .then((user) => {
              set({ user, isAuthenticated: true });
            })
            .catch(() => {
              removeToken();
              set({ user: null, isAuthenticated: false });
            });
          return;
        }
      }
    }
    set({ isLoading: false, isAuthenticated: false, user: null });
  },

  login: async (credentials: LoginRequest) => {
    set({ isLoading: true });
    try {
      const response = await api.post<AuthResponse>('/auth/login', credentials);
      setToken(response.accessToken, response.refreshToken);
      const user: User = {
        ...response.user,
        updatedAt: new Date().toISOString(),
      };
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  register: async (data: RegisterRequest) => {
    set({ isLoading: true });
    try {
      const response = await api.post<AuthResponse>('/auth/register', data);
      setToken(response.accessToken, response.refreshToken);
      const user: User = {
        ...response.user,
        updatedAt: new Date().toISOString(),
      };
      set({ user, isAuthenticated: true, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: () => {
    removeToken();
    set({ user: null, isAuthenticated: false, isLoading: false });
    if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  },

  refreshUser: async () => {
    try {
      const user = await api.get<User>('/auth/me');
      set({ user, isAuthenticated: true });
    } catch {
      removeToken();
      set({ user: null, isAuthenticated: false });
    }
  },
}));
