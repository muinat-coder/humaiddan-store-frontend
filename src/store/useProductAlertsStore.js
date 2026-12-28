"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";

function getKeys(product) {
  if (!product) return [];
  if (typeof product === "string") {
    const clean = product.trim();
    return clean ? [clean] : [];
  }
  return Array.from(
    new Set(
      [product.id, product._id, product.productId, product.externalId, product.slug]
        .map((v) => String(v || "").trim())
        .filter(Boolean)
    )
  );
}

/**
 * Persists product alert subscriptions in localStorage for BOTH guest (signed-out)
 * and signed-in shoppers so buttons show "Alert set" immediately across reloads.
 *
 * When a user signs in, active waiting alerts matching their userId OR email address
 * are merged from MongoDB so alerts made as a guest or on another browser stay synced.
 */
export const useProductAlertsStore = create(
  persist(
    (set, get) => ({
      subscriptions: {},
      alerts: [],
      syncedForUserKey: null,

      markSubscribed: (product, details = {}) => {
        const keys = getKeys(product);
        if (keys.length === 0) return;
        const entry = {
          phone: String(details.phone || "").trim(),
          email: String(details.email || "").trim().toLowerCase(),
          subscribedAt: details.subscribedAt || new Date().toISOString(),
        };
        set((state) => {
          const next = { ...state.subscriptions };
          for (const key of keys) {
            next[key] = entry;
          }
          return { subscriptions: next };
        });
      },

      syncFromServer: async () => {
        if (!isApiConfigured()) return;
        const session = useSessionStore.getState();
        const userId = session.user?._id || session.user?.id || "";
        const email = String(session.user?.email || "").trim().toLowerCase();
        const userKey = userId ? `${userId}:${email}` : "";
        if (session.role === "guest" || !userKey) return;

        try {
          const token = await session.getValidAccessToken();
          if (!token) return;
          const res = await commerceApi.getMyProductAlerts(token);
          const rows = Array.isArray(res?.data) ? res.data : [];

          set((state) => {
            const next = { ...state.subscriptions };
            for (const row of rows) {
              const keys = getKeys(row);
              const entry = {
                phone: String(row.phone || "").trim(),
                email: String(row.email || "").trim().toLowerCase(),
                subscribedAt: row.subscribedAt || new Date().toISOString(),
              };
              for (const key of keys) {
                next[key] = entry;
              }
            }
            return { subscriptions: next, alerts: rows, syncedForUserKey: userKey };
          });
        } catch {
          // Non-blocking: localStorage entries remain available.
        }
      },

      getSubscription: (product) => {
        const map = get().subscriptions || {};
        for (const key of getKeys(product)) {
          if (map[key]) return map[key];
        }
        return null;
      },

      isSubscribed: (product) => Boolean(get().getSubscription(product)),

      removeSubscription: (product) => {
        const keys = getKeys(product);
        if (keys.length === 0) return;
        set((state) => {
          const next = { ...state.subscriptions };
          for (const key of keys) {
            delete next[key];
          }
          return { subscriptions: next };
        });
      },

      removeAlertById: async (alert) => {
        const alertId = alert?.id || "";
        const keys = getKeys(alert);
        if (isApiConfigured() && alertId) {
          const session = useSessionStore.getState();
          const token = await session.getValidAccessToken();
          if (!token) throw new Error("Please sign in again.");
          await commerceApi.removeMyProductAlert(alertId, token);
        }
        set((state) => {
          const nextSubs = { ...state.subscriptions };
          for (const key of keys) {
            delete nextSubs[key];
          }
          const nextAlerts = (state.alerts || []).filter(
            (a) => a.id !== alertId
          );
          return { subscriptions: nextSubs, alerts: nextAlerts };
        });
      },
    }),
    {
      name: "humaiddan-product-alerts",
      partialize: (state) => ({ subscriptions: state.subscriptions }),
    }
  )
);

// Automatically sync signed-in user's waiting alerts (by userId OR email) into localStorage.
if (typeof window !== "undefined") {
  const syncIfSignedIn = (state) => {
    const userId = state.user?._id || state.user?.id || "";
    const email = String(state.user?.email || "").trim().toLowerCase();
    const userKey = userId ? `${userId}:${email}` : "";
    const store = useProductAlertsStore.getState();

    if (state.role === "guest" || !userKey) {
      if (store.syncedForUserKey || (store.alerts && store.alerts.length > 0)) {
        useProductAlertsStore.setState({ syncedForUserKey: null, alerts: [] });
      }
      return;
    }

    if (store.syncedForUserKey !== userKey && isApiConfigured()) {
      void store.syncFromServer();
    }
  };

  syncIfSignedIn(useSessionStore.getState());
  useSessionStore.subscribe(syncIfSignedIn);
}
