import {
  BarChart3,
  Boxes,
  CreditCard,
  FolderTree,
  Handshake,
  LayoutDashboard,
  Mail,
  MessageSquare,
  MessageSquareText,
  Package,
  Percent,
  Settings,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";

/**
 * Single source of truth for grouped admin navigation and TopNav titles
 * (patterned after blissville-v2/frontend/src/components/admin/adminNav.js).
 */
export const ADMIN_NAV_GROUPS = [
  {
    group: null,
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
      { label: "Reports", href: "/admin/reports", icon: BarChart3 },
    ],
  },
  {
    group: "Orders & Trade",
    items: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
      { label: "Wholesale", href: "/admin/wholesale", icon: Handshake },
      { label: "Customers", href: "/admin/customers", icon: Users },
      { label: "Payments", href: "/admin/payments", icon: CreditCard },
      { label: "Reviews", href: "/admin/reviews", icon: MessageSquare },
      { label: "Enquiries", href: "/admin/enquiries", icon: MessageSquareText },
      { label: "Newsletter", href: "/admin/newsletter", icon: Mail },
    ],
  },
  {
    group: "Catalogue",
    items: [
      { label: "Products", href: "/admin/products", icon: Package },
      { label: "Categories", href: "/admin/categories", icon: FolderTree },
      { label: "Collections", href: "/admin/collections", icon: Boxes },
      { label: "Inventory", href: "/admin/inventory", icon: Warehouse },
    ],
  },
  {
    group: "Pricing & Logistics",
    items: [
      { label: "Pricing", href: "/admin/pricing", icon: Tag },
      { label: "Promotions", href: "/admin/promotions", icon: Percent },
      { label: "Shipping", href: "/admin/shipping", icon: Truck },
    ],
  },
  {
    group: "System",
    items: [{ label: "Settings", href: "/admin/settings", icon: Settings }],
  },
];

export function findAdminNavItem(pathname) {
  for (const section of ADMIN_NAV_GROUPS) {
    for (const item of section.items) {
      if (
        pathname === item.href ||
        (item.href !== "/admin" && pathname.startsWith(`${item.href}/`))
      ) {
        return { ...item, group: section.group };
      }
    }
  }
  return { label: "Dashboard", href: "/admin", group: null };
}
