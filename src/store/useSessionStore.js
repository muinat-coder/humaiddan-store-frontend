"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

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
  },
  wholesale_applicant: {
    name: "Ngozi Eze",
    email: "ngozi@littleroyals.ng",
    phone: "+234 812 889 3412",
    businessName: "Little Royals Closet",
  },
  wholesale: {
    name: "Zainab Musa",
    email: "orders@zainabstylehub.ng",
    phone: "+234 802 553 9901",
    businessName: "Zainab Style Hub",
  },
  premium_wholesale: {
    name: "Chinedu Okafor",
    email: "chinedu@okaforboutique.ng",
    phone: "+234 809 442 7810",
    businessName: "Okafor Kids Boutique",
  },
};

export const useSessionStore = create(
  persist(
    (set) => ({
      role: "guest",
      user: ROLE_PROFILES.guest,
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
    { name: "humaiddan-session" }
  )
);
