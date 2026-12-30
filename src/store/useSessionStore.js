"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  apiRequest,
  isApiConfigured,
  setAuthRefreshHandler,
} from "@/lib/api-client";

let inFlightRefresh = null;
const AUTH_CHANNEL_NAME = "humaiddan-auth";
const SESSION_STORAGE_KEY = "humaiddan-session";

function broadcastAuthLogout() {
  if (typeof window === "undefined") return;
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(AUTH_CHANNEL_NAME);
      ch.postMessage({ type: "logout", at: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel errors in restricted contexts
  }
}

function wipePersistedSession() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

function isTokenExpiredOrExpiring(token, skewSeconds = 60) {
  if (!token || typeof token !== "string") return true;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return true;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const payload = JSON.parse(atob(padded));
    if (!payload?.exp) return false;
    return payload.exp * 1000 <= Date.now() + skewSeconds * 1000;
  } catch {
    return true;
  }
}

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
    emailVerified: false,
  },
  wholesale_applicant: {
    name: "Ngozi Eze",
    email: "ngozi@littleroyals.ng",
    phone: "+234 812 889 3412",
    businessName: "Little Royals Closet",
    emailVerified: true,
  },
  wholesale: {
    name: "Zainab Musa",
    email: "orders@zainabstylehub.ng",
    phone: "+234 802 553 9901",
    businessName: "Zainab Style Hub",
    emailVerified: true,
  },
  premium_wholesale: {
    name: "Chinedu Okafor",
    email: "chinedu@okaforboutique.ng",
    phone: "+234 809 442 7810",
    businessName: "Okafor Kids Boutique",
    emailVerified: true,
  },
};

export const useSessionStore = create(
  persist(
    (set, get) => ({
      role: "guest",
      user: ROLE_PROFILES.guest,
      // Memory-only JWT access token (never persisted to localStorage - XSS-safe).
      accessToken: null,
      // Memory-only admin impersonation context (never replaces admin HttpOnly cookie).
      impersonation: null,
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

      login: async ({ email, password, rememberMe = true }) => {
        const res = await apiRequest("/api/auth/login", {
          method: "POST",
          body: { email, password, rememberMe: Boolean(rememberMe) },
        });
        set({
          role: res.user?.role || "retail",
          user: res.user,
          accessToken: res.accessToken,
        });
        return res.user;
      },

      loginWithGoogle: async (credential, { rememberMe } = {}) => {
        const body = { credential };
        if (typeof rememberMe === "boolean") {
          body.rememberMe = rememberMe;
        }
        const res = await apiRequest("/api/auth/google", {
          method: "POST",
          body,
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

      registerDistributor: async (payload) => {
        const res = await apiRequest("/api/auth/register-distributor", {
          method: "POST",
          body: payload,
        });
        set({
          role: res.user?.role || "wholesale_applicant",
          user: res.user,
          accessToken: res.accessToken,
        });
        return res.user;
      },

      refreshSession: async () => {
        if (!isApiConfigured()) return null;
        if (inFlightRefresh) return inFlightRefresh;

        inFlightRefresh = (async () => {
          const attemptRefresh = () => apiRequest("/api/auth/refresh", { method: "POST" });
          try {
            let res;
            const backoffs = [250, 600];
            for (let attempt = 0; attempt <= backoffs.length; attempt += 1) {
              try {
                res = await attemptRefresh();
                break;
              } catch (err) {
                const retryable =
                  err?.code === "REFRESH_CONCURRENT" ||
                  err?.code === "NETWORK_ERROR" ||
                  (typeof err?.status === "number" && err.status >= 500);
                if (retryable && attempt < backoffs.length) {
                  await new Promise((resolve) => setTimeout(resolve, backoffs[attempt]));
                  continue;
                }
                throw err;
              }
            }

            set({
              role: res.user?.role || "retail",
              user: res.user,
              accessToken: res.accessToken,
            });
            return res.accessToken;
          } catch (err) {
            // Only clear session when the server definitively rejects the refresh token (401).
            // Never log users out on temporary network blips, 403 endpoint guards, or 5xx restarts.
            const isTerminalAuthError =
              err?.status === 401 && err?.code !== "REFRESH_CONCURRENT";
            if (isTerminalAuthError) {
              get().clearSession({ broadcast: true });
            }
            return null;
          } finally {
            inFlightRefresh = null;
          }
        })();

        return inFlightRefresh;
      },

      startImpersonation: async (targetUserId, reason) => {
        const adminToken = await get().getValidAccessToken();
        if (!adminToken) {
          throw new Error("Please sign in again before impersonating a user.");
        }
        const res = await apiRequest(
          `/api/admin/customers/${encodeURIComponent(targetUserId)}/impersonate`,
          {
            method: "POST",
            body: { reason },
            accessToken: adminToken,
          }
        );
        set({
          role: res.user?.role || "retail",
          user: res.user,
          accessToken: res.accessToken,
          impersonation: res.impersonation || null,
          addresses: Array.isArray(res.user?.addresses) ? res.user.addresses : [],
        });
        return res;
      },

      stopImpersonation: async () => {
        const currentImp = get().impersonation;
        const currentToken = get().accessToken;
        if (isApiConfigured() && currentImp && currentToken) {
          await apiRequest("/api/admin/impersonation/stop", {
            method: "POST",
            accessToken: currentToken,
          }).catch(() => {});
        }
        const targetId = currentImp?.targetUser?.id || "";
        set({ impersonation: null, accessToken: null });
        await get().refreshSession();
        return targetId;
      },

      clearSession: ({ broadcast = false } = {}) => {
        set({
          role: "guest",
          user: ROLE_PROFILES.guest,
          accessToken: null,
          impersonation: null,
          addresses: [],
        });
        wipePersistedSession();
        if (broadcast) broadcastAuthLogout();
      },

      logout: async () => {
        // Never accidentally log the admin out when clicking logout during impersonation.
        if (get().impersonation) {
          await get().stopImpersonation();
          return;
        }
        if (isApiConfigured()) {
          await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
        }
        get().clearSession({ broadcast: true });
      },

      getValidAccessToken: async () => {
        const current = get().accessToken;
        const imp = get().impersonation;
        if (imp) {
          if (current && !isTokenExpiredOrExpiring(current, 30)) {
            return current;
          }
          // Impersonation token expired -> safely revert to real admin session.
          await get().stopImpersonation();
          return get().accessToken;
        }
        if (current && !isTokenExpiredOrExpiring(current, 60)) return current;
        return get().refreshSession();
      },

      setUser: (user) =>
        set((state) => {
          if (!user || state.role === "guest") return state;
          return {
            user,
            role: user?.role || state.role,
          };
        }),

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

setAuthRefreshHandler(() => useSessionStore.getState().refreshSession());

// Keep every open browser tab in sync on sign-out or terminal session expiry.
if (typeof window !== "undefined") {
  try {
    if ("BroadcastChannel" in window) {
      const ch = new BroadcastChannel(AUTH_CHANNEL_NAME);
      ch.addEventListener("message", (event) => {
        if (event?.data?.type === "logout") {
          useSessionStore.getState().clearSession({ broadcast: false });
        }
      });
    }
  } catch {
    // Ignore BroadcastChannel errors
  }

  window.addEventListener("storage", (event) => {
    if (event.key === SESSION_STORAGE_KEY && event.newValue === null) {
      useSessionStore.getState().clearSession({ broadcast: false });
    }
  });
}
