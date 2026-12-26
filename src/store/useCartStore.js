"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      discountCode: "",
      appliedPromo: null,
      isOpen: false,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      setDiscountCode: (code, promo = null) =>
        set({
          discountCode: String(code || "").toUpperCase().trim(),
          appliedPromo: promo,
        }),
      clearPromo: () => set({ discountCode: "", appliedPromo: null }),

      addItem: (item, options = {}) => {
        const shouldOpen = options.openDrawer ?? true;
        const key = `${item.productId}::${item.size || "bundle"}::${item.color || "assorted"}`;
        const current = get().items;
        const existing = current.find((entry) => entry.key === key);

        if (existing) {
          const updated = {
            ...existing,
            quantity: existing.quantity + (item.quantity || 1),
          };
          set({
            items: [updated, ...current.filter((entry) => entry.key !== key)],
            ...(shouldOpen ? { isOpen: true } : {}),
          });
        } else {
          set({
            items: [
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
                premiumWholesalePrice: item.premiumWholesalePrice ?? null,
                moq: Number(item.moq) >= 1 ? Math.floor(Number(item.moq)) : 10,
                distributorMoq: Number(item.distributorMoq) >= 1 ? Math.floor(Number(item.distributorMoq)) : 50,
                premiumDistributorMoq:
                  Number(item.premiumDistributorMoq) >= 1
                    ? Math.floor(Number(item.premiumDistributorMoq))
                    : 100,
                bundleSize: item.bundleSize || 10,
                tiers: item.tiers || [],
                quantity: item.quantity || 1,
              },
              ...current,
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

      clearCart: () => set({ items: [], discountCode: "", appliedPromo: null }),
    }),
    {
      name: "humaiddan-cart",
      partialize: (state) => ({
        items: state.items,
        discountCode: state.discountCode,
        appliedPromo: state.appliedPromo,
      }),
    }
  )
);
