"use client";

import { create } from "zustand";
import { toast } from "sonner";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";

const MAX_RECENT = 8;
const LEGACY_STORAGE_KEY = "humaiddan-recently-viewed";

function clearLegacyStorage() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}

function normalizeSlugs(list) {
  return Array.from(
    new Set(
      (Array.isArray(list) ? list : [])
        .map((item) => String(item || "").trim().toLowerCase())
        .filter(Boolean)
    )
  ).slice(0, MAX_RECENT);
}

// Clear legacy localStorage history (recently viewed is synced to MongoDB).
clearLegacyStorage();

export const useRecentlyViewedStore = create((set, get) => ({
  productSlugs: [],
  loading: false,
  syncedForUserId: null,

  setRecentlyViewed: (slugs, userId = null) =>
    set({
      productSlugs: normalizeSlugs(slugs),
      ...(userId ? { syncedForUserId: String(userId) } : {}),
    }),

  resetRecentlyViewed: () =>
    set({
      productSlugs: [],
      loading: false,
      syncedForUserId: null,
    }),

  syncRecentlyViewed: async () => {
    const session = useSessionStore.getState();
    const userId = session.user?._id || session.user?.id || null;
    if (session.role === "guest" || !userId) {
      set({ productSlugs: [], loading: false, syncedForUserId: null });
      return [];
    }
    if (!isApiConfigured()) {
      const slugs = normalizeSlugs(session.user?.recentlyViewedSlugs);
      set({ productSlugs: slugs, loading: false, syncedForUserId: String(userId) });
      return slugs;
    }

    set({ loading: true });
    try {
      const token = await session.getValidAccessToken();
      if (!token) {
        set({ loading: false });
        return get().productSlugs;
      }
      const res = await commerceApi.getMyRecentlyViewed(token);
      const slugs = normalizeSlugs(res?.productSlugs);
      set({ productSlugs: slugs, loading: false, syncedForUserId: String(userId) });
      const latestSession = useSessionStore.getState();
      if (latestSession.role !== "guest" && latestSession.user) {
        latestSession.setUser({
          ...latestSession.user,
          recentlyViewedSlugs: slugs,
        });
      }
      return slugs;
    } catch {
      set({ loading: false });
      return get().productSlugs;
    }
  },

  /**
   * Moves slug to front, removes any earlier duplicate, caps list at 8,
   * and syncs to MongoDB when signed in.
   */
  recordView: (slug) => {
    const clean = String(slug || "").trim().toLowerCase();
    if (!clean) return;

    const current = get().productSlugs.filter((item) => item !== clean);
    const next = [clean, ...current].slice(0, MAX_RECENT);
    set({ productSlugs: next });

    const session = useSessionStore.getState();
    if (session.role === "guest" || !isApiConfigured()) return;

    void (async () => {
      try {
        const token = await session.getValidAccessToken();
        if (!token) return;
        const res = await commerceApi.recordMyRecentlyViewed(clean, token);
        const savedSlugs = normalizeSlugs(res?.productSlugs ?? next);
        set({ productSlugs: savedSlugs });
        const latestUser = useSessionStore.getState().user;
        if (latestUser) {
          useSessionStore.getState().setUser({
            ...latestUser,
            recentlyViewedSlugs: savedSlugs,
          });
        }
      } catch {
        // Keep optimistic in-memory list for the current tab session.
      }
    })();
  },

  clearRecentlyViewed: () => {
    const session = useSessionStore.getState();
    const previous = get().productSlugs;
    set({ productSlugs: [] });

    if (session.role === "guest" || !isApiConfigured()) return;

    void (async () => {
      try {
        const token = await session.getValidAccessToken();
        if (!token) throw new Error("Please sign in again.");
        await commerceApi.clearMyRecentlyViewed(token);
        const latestUser = useSessionStore.getState().user;
        if (latestUser) {
          useSessionStore.getState().setUser({
            ...latestUser,
            recentlyViewedSlugs: [],
          });
        }
      } catch (err) {
        set({ productSlugs: previous });
        toast.error(err?.message || "Could not clear your viewing history.");
      }
    })();
  },
}));

// Automatically hydrate from session user / reset on logout without circular imports.
if (typeof window !== "undefined") {
  const applyFromSession = (state) => {
    const userId = state.user?._id || state.user?.id || null;
    if (state.role === "guest" || !userId) {
      if (useRecentlyViewedStore.getState().syncedForUserId) {
        useRecentlyViewedStore.getState().resetRecentlyViewed();
      }
      return;
    }
    const store = useRecentlyViewedStore.getState();
    if (store.syncedForUserId !== String(userId)) {
      if (Array.isArray(state.user?.recentlyViewedSlugs)) {
        store.setRecentlyViewed(state.user.recentlyViewedSlugs, userId);
      }
      if (isApiConfigured()) {
        void store.syncRecentlyViewed();
      }
    }
  };

  applyFromSession(useSessionStore.getState());
  useSessionStore.subscribe(applyFromSession);
}
