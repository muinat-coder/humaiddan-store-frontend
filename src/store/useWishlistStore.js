"use client";

import { create } from "zustand";
import { toast } from "sonner";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";

const LEGACY_STORAGE_KEY = "humaiddan-wishlist";

function clearLegacyLocalStorage() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage access errors.
  }
}

function normalizeIds(ids) {
  return Array.from(
    new Set(
      (Array.isArray(ids) ? ids : [])
        .map((id) => String(id || "").trim())
        .filter(Boolean)
    )
  );
}

// Clear any legacy localStorage wishlist immediately on load (now stored in MongoDB).
clearLegacyLocalStorage();

export const useWishlistStore = create((set, get) => ({
  productIds: [],
  loading: false,
  syncedForUserId: null,

  setWishlist: (ids, userId = null) =>
    set({
      productIds: normalizeIds(ids),
      ...(userId ? { syncedForUserId: String(userId) } : {}),
    }),

  resetWishlist: () =>
    set({
      productIds: [],
      loading: false,
      syncedForUserId: null,
    }),

  syncWishlist: async () => {
    const session = useSessionStore.getState();
    const userId = session.user?._id || session.user?.id || null;
    if (session.role === "guest" || !userId) {
      set({ productIds: [], loading: false, syncedForUserId: null });
      return [];
    }
    if (!isApiConfigured()) {
      const ids = normalizeIds(session.user?.wishlistProductIds);
      set({ productIds: ids, loading: false, syncedForUserId: String(userId) });
      return ids;
    }

    set({ loading: true });
    try {
      const token = await session.getValidAccessToken();
      if (!token) {
        set({ loading: false });
        return get().productIds;
      }
      const res = await commerceApi.getMyWishlist(token);
      const ids = normalizeIds(res?.productIds);
      set({ productIds: ids, loading: false, syncedForUserId: String(userId) });
      const latestSession = useSessionStore.getState();
      if (latestSession.role !== "guest" && latestSession.user) {
        latestSession.setUser({
          ...latestSession.user,
          wishlistProductIds: ids,
        });
      }
      return ids;
    } catch {
      set({ loading: false });
      return get().productIds;
    }
  },

  /**
   * Optimistically toggles a product ID in memory and persists it to MongoDB.
   * Returns true (added), false (removed), or null (user is signed out).
   */
  toggleWishlist: (productId) => {
    const id = String(productId || "").trim();
    if (!id) return null;

    const session = useSessionStore.getState();
    if (session.role === "guest") {
      toast.info("Sign in to save items to your wishlist");
      return null;
    }

    const previous = get().productIds;
    const exists = previous.includes(id);
    const next = exists
      ? previous.filter((item) => item !== id)
      : [...previous, id];

    set({ productIds: next });

    if (isApiConfigured()) {
      void (async () => {
        try {
          const token = await session.getValidAccessToken();
          if (!token) throw new Error("Please sign in again to save items.");
          const res = await commerceApi.updateMyWishlist(next, token);
          const savedIds = normalizeIds(res?.productIds ?? next);
          set({ productIds: savedIds });
          const latestUser = useSessionStore.getState().user;
          if (latestUser) {
            useSessionStore.getState().setUser({
              ...latestUser,
              wishlistProductIds: savedIds,
            });
          }
        } catch (err) {
          set({ productIds: previous });
          toast.error(err?.message || "Could not update your wishlist.");
        }
      })();
    }

    return !exists;
  },

  hasItem: (productId) => get().productIds.includes(String(productId || "")),

  clearWishlist: () => {
    const session = useSessionStore.getState();
    const previous = get().productIds;
    set({ productIds: [] });

    if (session.role === "guest" || !isApiConfigured()) {
      return;
    }

    void (async () => {
      try {
        const token = await session.getValidAccessToken();
        if (!token) throw new Error("Please sign in again.");
        await commerceApi.clearMyWishlist(token);
        const latestUser = useSessionStore.getState().user;
        if (latestUser) {
          useSessionStore.getState().setUser({
            ...latestUser,
            wishlistProductIds: [],
          });
        }
      } catch (err) {
        set({ productIds: previous });
        toast.error(err?.message || "Could not clear your wishlist.");
      }
    })();
  },
}));

// Automatically hydrate from session user / reset on logout without circular imports.
if (typeof window !== "undefined") {
  const applyFromSession = (state) => {
    const userId = state.user?._id || state.user?.id || null;
    if (state.role === "guest" || !userId) {
      if (useWishlistStore.getState().productIds.length > 0 || useWishlistStore.getState().syncedForUserId) {
        useWishlistStore.getState().resetWishlist();
      }
      return;
    }
    const store = useWishlistStore.getState();
    if (store.syncedForUserId !== String(userId)) {
      if (Array.isArray(state.user?.wishlistProductIds)) {
        store.setWishlist(state.user.wishlistProductIds, userId);
      }
      if (isApiConfigured()) {
        void store.syncWishlist();
      }
    }
  };

  applyFromSession(useSessionStore.getState());
  useSessionStore.subscribe(applyFromSession);
}
