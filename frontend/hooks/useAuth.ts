"use client";

import { create } from "zustand";
import { api } from "@/lib/api";
import type { User, ApiResponse } from "@/types";

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  loadProfile: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  login: async (email, password) => {
    const res = await api.fetch<ApiResponse<{ accessToken: string; user: User }>>(
      "/api/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) },
    );
    api.setToken(res.data.accessToken);
    set({ user: res.data.user, isAuthenticated: true, isLoading: false });
  },

  loginWithGoogle: async (credential) => {
    const res = await api.fetch<ApiResponse<{ accessToken: string; user: User; isNewUser: boolean }>>(
      "/api/auth/google",
      { method: "POST", body: JSON.stringify({ credential }) },
    );
    api.setToken(res.data.accessToken);
    set({ user: res.data.user, isAuthenticated: true, isLoading: false });
  },

  register: async (name, email, password) => {
    await api.fetch<ApiResponse<User>>("/api/users/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
  },

  logout: async () => {
    try {
      await api.fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    api.setToken(null);
    set({ user: null, isAuthenticated: false, isLoading: false });
  },

  loadProfile: async () => {
    try {
      const res = await api.fetch<ApiResponse<User>>("/api/users/me");
      set({ user: res.data, isAuthenticated: true, isLoading: false });
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));
