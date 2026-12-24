"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

const MAX_RECENT = 8;

export const useRecentlyViewedStore = create(
  persist(
    (set, get) => ({
      productSlugs: [],

      recordView: (slug) => {
        if (!slug) return;
        const current = get().productSlugs.filter((item) => item !== slug);
        set({ productSlugs: [slug, ...current].slice(0, MAX_RECENT) });
      },

      clearRecentlyViewed: () => set({ productSlugs: [] }),
    }),
    {
      name: "humaiddan-recently-viewed",
      partialize: (state) => ({
        productSlugs: state.productSlugs,
      }),
    },
  ),
);
