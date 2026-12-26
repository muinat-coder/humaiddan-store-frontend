"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { products as seedProducts } from "@/mocks/products";
import { categories as seedCategories } from "@/mocks/categories";
import { collections as seedCollections } from "@/mocks/collections";
import { customers as seedCustomers } from "@/mocks/customers";
import { orders as seedOrders } from "@/mocks/orders";
import {
  inventoryItems as seedInventory,
  stockMovements as seedMovements,
} from "@/mocks/inventory";
import { wholesaleApplications as seedWholesaleApps } from "@/mocks/wholesale";
import { promotions as seedPromotions } from "@/mocks/promotions";
import { reviews as seedReviews } from "@/mocks/reviews";
import { shippingZones as seedShipping } from "@/mocks/shipping";
import { payments as seedPayments } from "@/mocks/payments";

export const useAdminStore = create(
  persist(
    (set) => ({
      products: seedProducts,
      categories: seedCategories,
      collections: seedCollections,
      customers: seedCustomers,
      orders: seedOrders,
      inventory: seedInventory,
      movements: seedMovements,
      wholesaleApps: seedWholesaleApps,
      promotions: seedPromotions,
      reviews: seedReviews,
      shippingZones: seedShipping,
      payments: seedPayments,

      addProduct: (product) =>
        set((state) => ({
          products: [
            {
              ...product,
              id: `prod-${Date.now()}`,
              rating: 0,
              reviewCount: 0,
              images: product.images?.length
                ? product.images
                : ["/images/cat-kids-wear.webp"],
            },
            ...state.products,
          ],
        })),

      updateProduct: (id, patch) =>
        set((state) => ({
          products: state.products.map((item) =>
            item.id === id ? { ...item, ...patch } : item
          ),
        })),

      addCategory: (category) =>
        set((state) => ({
          categories: [
            ...state.categories,
            {
              ...category,
              id: `cat-${Date.now()}`,
              productCount: 0,
              status: "Active",
              image: category.image || "/images/cat-kids-wear.webp",
            },
          ],
        })),

      addCollection: (collection) =>
        set((state) => ({
          collections: [
            ...state.collections,
            {
              ...collection,
              id: `col-${Date.now()}`,
              productIds: collection.productIds || [],
              status: "Active",
              image: collection.image || "/images/hero.webp",
            },
          ],
        })),

      updateOrderStatus: (orderId, status) =>
        set((state) => ({
          orders: state.orders.map((order) =>
            order.id === orderId ? { ...order, status } : order
          ),
        })),

      addOrder: (order) =>
        set((state) => ({
          orders: [order, ...state.orders],
        })),

      adjustInventory: (invId, delta, reason) =>
        set((state) => {
          const target = state.inventory.find((entry) => entry.id === invId);
          if (!target) return state;
          const nextOnHand = Math.max(0, target.onHand + delta);
          return {
            inventory: state.inventory.map((entry) =>
              entry.id === invId
                ? {
                    ...entry,
                    onHand: nextOnHand,
                    updatedAt: new Date().toISOString().slice(0, 10),
                  }
                : entry
            ),
            movements: [
              {
                id: `mov-${Date.now()}`,
                sku: target.sku,
                productName: target.productName,
                change: delta,
                reason: reason || "Manual stock adjustment",
                actor: "Admin",
                date: new Date().toISOString().slice(0, 10),
              },
              ...state.movements,
            ],
          };
        }),

      addWholesaleApplication: (app) =>
        set((state) => ({
          wholesaleApps: [
            {
              ...app,
              id: `ws-app-${Date.now()}`,
              submittedAt: new Date().toISOString().slice(0, 10),
              status: "Pending",
              assignedGroup: null,
            },
            ...state.wholesaleApps,
          ],
        })),

      updateWholesaleApplication: (appId, status, assignedGroup = null) =>
        set((state) => ({
          wholesaleApps: state.wholesaleApps.map((app) =>
            app.id === appId
              ? { ...app, status, assignedGroup: assignedGroup || app.assignedGroup }
              : app
          ),
        })),

      addPromotion: (promo) =>
        set((state) => ({
          promotions: [
            {
              ...promo,
              id: `promo-${Date.now()}`,
              usageCount: 0,
              status: promo.status || "Active",
            },
            ...state.promotions,
          ],
        })),

      togglePromotionStatus: (id) =>
        set((state) => ({
          promotions: state.promotions.map((promo) =>
            promo.id === id
              ? {
                  ...promo,
                  status: promo.status === "Active" ? "Paused" : "Active",
                }
              : promo
          ),
        })),

      updateReviewStatus: (id, status) =>
        set((state) => ({
          reviews: state.reviews.map((rev) =>
            rev.id === id ? { ...rev, status } : rev
          ),
        })),

      toggleShippingZone: (id) =>
        set((state) => ({
          shippingZones: state.shippingZones.map((zone) =>
            zone.id === id ? { ...zone, active: !zone.active } : zone
          ),
        })),

      resetDemoData: () =>
        set({
          products: seedProducts,
          categories: seedCategories,
          collections: seedCollections,
          customers: seedCustomers,
          orders: seedOrders,
          inventory: seedInventory,
          movements: seedMovements,
          wholesaleApps: seedWholesaleApps,
          promotions: seedPromotions,
          reviews: seedReviews,
          shippingZones: seedShipping,
          payments: seedPayments,
        }),
    }),
    { name: "humaiddan-admin-demo" }
  )
);
