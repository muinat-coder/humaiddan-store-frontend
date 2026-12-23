"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useWishlistStore = create(
  persist(
    (set, get) => ({
      productIds: ["prod-01", "prod-06"],

      toggleWishlist: (productId) => {
        const current = get().productIds;
        if (current.includes(productId)) {
          set({ productIds: current.filter((id) => id !== productId) });
          return false;
        }
        set({ productIds: [...current, productId] });
        return true;
      },

      hasItem: (productId) => get().productIds.includes(productId),
      clearWishlist: () => set({ productIds: [] }),
    }),
    { name: "humaiddan-wishlist" }
  )
);
