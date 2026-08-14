import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api';
import type { VendorUser } from '../types/index';

interface AuthState {
  user: VendorUser | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: VendorUser) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,

      login: async (username: string, password: string) => {
        try {
          const response = await api.post('/auth/login', { username, password });
          const { accessToken, user } = response.data;

          // Verify user is a vendor
          if (user.role !== 'vendor') {
            throw new Error('Access denied. Vendor credentials required.');
          }

          localStorage.setItem('vendor_token', accessToken);
          localStorage.setItem('vendor_user', JSON.stringify(user));

          set({
            user,
            token: accessToken,
            isAuthenticated: true,
          });
        } catch (error: any) {
          throw new Error(error.response?.data?.error || 'Login failed');
        }
      },

      logout: () => {
        localStorage.removeItem('vendor_token');
        localStorage.removeItem('vendor_user');
        set({
          user: null,
          token: null,
          isAuthenticated: false,
        });
        const loginUrl = import.meta.env.VITE_LOGIN_URL || 'http://localhost:5175';
        window.location.href = `${loginUrl}/vendor-login`;
      },

      setUser: (user: VendorUser) => {
        set({ user });
      },
    }),
    {
      name: 'vendor-auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
