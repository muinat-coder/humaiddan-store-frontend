"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      discountCode: "",
      isOpen: false,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      setDiscountCode: (code) => set({ discountCode: String(code || "").toUpperCase().trim() }),

      addItem: (item, options = {}) => {
        const shouldOpen = options.openDrawer ?? true;
        const key = `${item.productId}::${item.size || "bundle"}::${item.color || "assorted"}`;
        const current = get().items;
        const existing = current.find((entry) => entry.key === key);

        if (existing) {
          set({
            items: current.map((entry) =>
              entry.key === key
                ? { ...entry, quantity: entry.quantity + (item.quantity || 1) }
                : entry
            ),
            ...(shouldOpen ? { isOpen: true } : {}),
          });
        } else {
          set({
            items: [
              ...current,
              {
                key,
                productId: item.productId,
                slug: item.slug,
                name: item.name,
                sku: item.sku,
                image: item.image,
                size: item.size || "",
                color: item.color || "",
                retailPrice: item.retailPrice,
                wholesalePrice: item.wholesalePrice,
                moq: item.moq || 1,
                bundleSize: item.bundleSize || 10,
                tiers: item.tiers || [],
                quantity: item.quantity || 1,
              },
            ],
            ...(shouldOpen ? { isOpen: true } : {}),
          });
        }
      },

      updateQuantity: (key, quantity) => {
        const safeQty = Math.max(1, Number(quantity) || 1);
        set({
          items: get().items.map((entry) =>
            entry.key === key ? { ...entry, quantity: safeQty } : entry
          ),
        });
      },

      removeItem: (key) => {
        set({ items: get().items.filter((entry) => entry.key !== key) });
      },

      clearCart: () => set({ items: [], discountCode: "" }),
    }),
    {
      name: "humaiddan-cart",
      partialize: (state) => ({
        items: state.items,
        discountCode: state.discountCode,
      }),
    }
  )
);
