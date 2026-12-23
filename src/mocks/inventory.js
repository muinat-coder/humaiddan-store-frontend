export const inventoryItems = [
  { id: "inv-01", productId: "prod-01", sku: "HMD-KD-101-BL-6Y", productName: "Blush Satin Bow Party Dress", variant: "Blush / 6Y", onHand: 48, reserved: 8, reorderLevel: 15, updatedAt: "2026-12-22" },
  { id: "inv-02", productId: "prod-01", sku: "HMD-KD-101-NV-8Y", productName: "Blush Satin Bow Party Dress", variant: "Navy / 8Y", onHand: 36, reserved: 4, reorderLevel: 12, updatedAt: "2026-12-21" },
  { id: "inv-03", productId: "prod-02", sku: "HMD-KD-102-NV-8Y", productName: "Boys' Navy Contrast Set", variant: "Deep Navy / 8Y", onHand: 52, reserved: 6, reorderLevel: 15, updatedAt: "2026-12-20" },
  { id: "inv-04", productId: "prod-04", sku: "HMD-KD-104-IV-32", productName: "Kids' Ivory Bow Mary-Janes", variant: "Ivory / EU 32", onHand: 9, reserved: 2, reorderLevel: 12, updatedAt: "2026-12-19" },
  { id: "inv-05", productId: "prod-05", sku: "HMD-WM-201-CR-M", productName: "Crimson Pleated Midi Dress", variant: "Crimson / M", onHand: 31, reserved: 3, reorderLevel: 10, updatedAt: "2026-12-22" },
  { id: "inv-06", productId: "prod-07", sku: "HMD-WM-203-NV-L", productName: "Double-Breasted Navy Suit", variant: "Midnight Navy / L", onHand: 6, reserved: 1, reorderLevel: 10, updatedAt: "2026-12-18" },
  { id: "inv-07", productId: "prod-08", sku: "HMD-MN-301-NV-L", productName: "Navy Wool-Touch Overshirt", variant: "Deep Navy / L", onHand: 44, reserved: 5, reorderLevel: 12, updatedAt: "2026-12-21" },
  { id: "inv-08", productId: "prod-14", sku: "HMD-BG-502-NV-OS", productName: "Navy Structured Tote Bag", variant: "Navy / One Size", onHand: 8, reserved: 2, reorderLevel: 12, updatedAt: "2026-12-20" },
  { id: "inv-09", productId: "prod-15", sku: "HMD-AC-601-NC-OS", productName: "Geometric Silk Scarf", variant: "Navy / Crimson", onHand: 118, reserved: 12, reorderLevel: 25, updatedAt: "2026-12-22" },
  { id: "inv-10", productId: "prod-16", sku: "HMD-AC-602-GD-OS", productName: "Minimal Watch & Hoop Set", variant: "Gold / Espresso", onHand: 0, reserved: 0, reorderLevel: 10, updatedAt: "2026-12-15" },
];

export const stockMovements = [
  { id: "mov-01", sku: "HMD-KD-101-BL-6Y", productName: "Blush Satin Bow Party Dress", change: 60, reason: "Restock shipment", actor: "Admin", date: "2026-12-17" },
  { id: "mov-02", sku: "HMD-KD-101-BL-6Y", productName: "Blush Satin Bow Party Dress", change: -16, reason: "Wholesale order HMD-2026-1048", actor: "System (Simulated)", date: "2026-12-22" },
  { id: "mov-03", sku: "HMD-BG-502-NV-OS", productName: "Navy Structured Tote Bag", change: -6, reason: "Bulk order fulfillment", actor: "Admin", date: "2026-12-20" },
  { id: "mov-04", sku: "HMD-AC-602-GD-OS", productName: "Minimal Watch & Hoop Set", change: -4, reason: "Inventory count adjustment", actor: "Admin", date: "2026-12-15" },
];
