"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { apiRequest, isApiConfigured } from "@/lib/api-client";

const ROLE_PROFILES = {
  guest: {
    name: "Guest Visitor",
    email: "",
    phone: "",
    businessName: "",
  },
  retail: {
    name: "Amina Bello",
    email: "amina.bello@example.ng",
    phone: "+234 803 111 2244",
    businessName: "",
  },
  wholesale_applicant: {
    name: "Ngozi Eze",
    email: "ngozi@littleroyals.ng",
    phone: "+234 812 889 3412",
    businessName: "Little Royals Closet",
  },
  wholesale: {
    name: "Zainab Musa",
    email: "orders@zainabstylehub.ng",
    phone: "+234 802 553 9901",
    businessName: "Zainab Style Hub",
  },
  premium_wholesale: {
    name: "Chinedu Okafor",
    email: "chinedu@okaforboutique.ng",
    phone: "+234 809 442 7810",
    businessName: "Okafor Kids Boutique",
  },
};

export const useSessionStore = create(
  persist(
    (set, get) => ({
      role: "guest",
      user: ROLE_PROFILES.guest,
      // Memory-only JWT access token (never persisted to localStorage — XSS-safe).
      accessToken: null,
      addresses: [
        {
          id: "addr-1",
          label: "Primary Address",
          recipient: "Amina Bello",
          phone: "+234 803 111 2244",
          street: "14 Admiralty Way, Lekki Phase 1",
          city: "Lagos",
          state: "Lagos",
          isDefault: true,
        },
        {
          id: "addr-2",
          label: "Office / Pickup",
          recipient: "Amina Bello",
          phone: "+234 803 111 2244",
          street: "22 Adeola Odeku Street, Victoria Island",
          city: "Lagos",
          state: "Lagos",
          isDefault: false,
        },
      ],

      setRole: (role) =>
        set({
          role,
          user: ROLE_PROFILES[role] || ROLE_PROFILES.guest,
          accessToken: null,
        }),

      login: async ({ email, password }) => {
        const res = await apiRequest("/api/auth/login", {
          method: "POST",
          body: { email, password },
        });
        set({
          role: res.user?.role || "retail",
          user: res.user,
          accessToken: res.accessToken,
        });
        return res.user;
      },

      loginWithGoogle: async (credential) => {
        const res = await apiRequest("/api/auth/google", {
          method: "POST",
          body: { credential },
        });
        set({
          role: res.user?.role || "retail",
          user: res.user,
          accessToken: res.accessToken,
        });
        return {
          user: res.user,
          needsPassword: Boolean(res.needsPassword),
        };
      },

      setPassword: async (password) => {
        const token = await get().getValidAccessToken();
        if (!token) {
          throw new Error("Please sign in again to set your password.");
        }
        const res = await apiRequest("/api/auth/set-password", {
          method: "POST",
          body: { password },
          accessToken: token,
        });
        if (res.user) {
          set({ user: res.user });
        }
        return res;
      },

      register: async (payload) => {
        const res = await apiRequest("/api/auth/register", {
          method: "POST",
          body: payload,
        });
        set({
          role: res.user?.role || "retail",
          user: res.user,
          accessToken: res.accessToken,
        });
        return res.user;
      },

      refreshSession: async () => {
        if (!isApiConfigured()) return null;
        try {
          const res = await apiRequest("/api/auth/refresh", { method: "POST" });
          set({
            role: res.user?.role || "retail",
            user: res.user,
            accessToken: res.accessToken,
          });
          return res.accessToken;
        } catch {
          set({
            role: "guest",
            user: ROLE_PROFILES.guest,
            accessToken: null,
          });
          return null;
        }
      },

      logout: async () => {
        if (isApiConfigured()) {
          await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
        }
        set({
          role: "guest",
          user: ROLE_PROFILES.guest,
          accessToken: null,
        });
      },

      getValidAccessToken: async () => {
        const current = get().accessToken;
        if (current) return current;
        return get().refreshSession();
      },

      setUser: (user) =>
        set((state) => ({
          user: user || state.user,
          role: user?.role || state.role,
        })),

      updateProfile: (patch) =>
        set((state) => ({
          user: { ...state.user, ...patch },
        })),
      addAddress: (address) =>
        set((state) => ({
          addresses: [
            ...state.addresses,
            { ...address, id: `addr-${Date.now()}` },
          ],
        })),
      removeAddress: (id) =>
        set((state) => ({
          addresses: state.addresses.filter((addr) => addr.id !== id),
        })),
    }),
    {
      name: "humaiddan-session",
      // Never persist accessToken to localStorage.
      partialize: (state) => ({
        role: state.role,
        user: state.user,
        addresses: state.addresses,
      }),
    }
  )
);
