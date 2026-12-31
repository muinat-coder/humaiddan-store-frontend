"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getDefaultMoqForUnit } from "@/services";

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
                moq: Number(item.moq) >= 1 ? Math.floor(Number(item.moq)) : 1,
                distributorMoq:
                  Number(item.distributorMoq) >= 1
                    ? Math.floor(Number(item.distributorMoq))
                    : getDefaultMoqForUnit(item.unitType, "distributor"),
                premiumDistributorMoq:
                  Number(item.premiumDistributorMoq) >= 1
                    ? Math.floor(Number(item.premiumDistributorMoq))
                    : getDefaultMoqForUnit(item.unitType, "premium"),
                unitType: ["piece", "bundle", "bale"].includes(item.unitType)
                  ? item.unitType
                  : "bundle",
                baleSizeLabel:
                  item.unitType === "bale" ? String(item.baleSizeLabel || "").trim() : "",
                bundleSize:
                  item.unitType === "piece"
                    ? 1
                    : item.unitType === "bale"
                      ? 1
                      : item.bundleSize || 10,
                totalStock:
                  item.totalStock !== undefined && item.totalStock !== null
                    ? Number(item.totalStock)
                    : null,
                stockStatus: item.stockStatus || "In Stock",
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

      syncItemsFromServer: (liveItems = []) => {
        if (!Array.isArray(liveItems) || liveItems.length === 0) return;
        const byId = new Map();
        for (const live of liveItems) {
          if (live.productId) byId.set(live.productId, live);
          if (live.slug) byId.set(live.slug, live);
        }
        set({
          items: get().items.map((entry) => {
            const live = byId.get(entry.productId) || byId.get(entry.slug);
            if (!live) return entry;
            return {
              ...entry,
              name: live.name ?? entry.name,
              retailPrice: live.retailPrice ?? entry.retailPrice,
              wholesalePrice: live.wholesalePrice ?? entry.wholesalePrice,
              premiumWholesalePrice:
                live.premiumWholesalePrice ?? entry.premiumWholesalePrice,
              moq: live.moq ?? entry.moq,
              distributorMoq: live.distributorMoq ?? entry.distributorMoq,
              premiumDistributorMoq:
                live.premiumDistributorMoq ?? entry.premiumDistributorMoq,
              unitType: live.unitType ?? entry.unitType,
              baleSizeLabel: live.baleSizeLabel ?? entry.baleSizeLabel,
              bundleSize: live.bundleSize ?? entry.bundleSize,
              totalStock:
                live.totalStock !== undefined && live.totalStock !== null
                  ? Number(live.totalStock)
                  : entry.totalStock ?? null,
              stockStatus: live.stockStatus ?? entry.stockStatus ?? "In Stock",
            };
          }),
        });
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
