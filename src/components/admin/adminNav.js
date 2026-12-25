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

const ADMIN_ONLY = ["admin"];
const STAFF_OR_ADMIN = ["admin", "content_editor"];

/**
 * Single source of truth for grouped admin navigation, role visibility, and TopNav titles.
 */
export const ADMIN_NAV_GROUPS = [
  {
    group: null,
    items: [
      { label: "Dashboard", href: "/admin", icon: LayoutDashboard, roles: STAFF_OR_ADMIN },
      { label: "Reports", href: "/admin/reports", icon: BarChart3, roles: ADMIN_ONLY },
    ],
  },
  {
    group: "Orders & Trade",
    items: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag, roles: ADMIN_ONLY },
      { label: "Wholesale", href: "/admin/wholesale", icon: Handshake, roles: ADMIN_ONLY },
      { label: "Users & Roles", href: "/admin/customers", icon: Users, roles: ADMIN_ONLY },
      { label: "Payments", href: "/admin/payments", icon: CreditCard, roles: ADMIN_ONLY },
      { label: "Reviews", href: "/admin/reviews", icon: MessageSquare, roles: STAFF_OR_ADMIN },
      { label: "Enquiries", href: "/admin/enquiries", icon: MessageSquareText, roles: ADMIN_ONLY },
      { label: "Newsletter", href: "/admin/newsletter", icon: Mail, roles: ADMIN_ONLY },
    ],
  },
  {
    group: "Catalogue & Content",
    items: [
      { label: "Products", href: "/admin/products", icon: Package, roles: STAFF_OR_ADMIN },
      { label: "Categories", href: "/admin/categories", icon: FolderTree, roles: STAFF_OR_ADMIN },
      { label: "Collections", href: "/admin/collections", icon: Boxes, roles: STAFF_OR_ADMIN },
      { label: "Inventory", href: "/admin/inventory", icon: Warehouse, roles: ADMIN_ONLY },
    ],
  },
  {
    group: "Pricing & Logistics",
    items: [
      { label: "Pricing", href: "/admin/pricing", icon: Tag, roles: ADMIN_ONLY },
      { label: "Promotions", href: "/admin/promotions", icon: Percent, roles: ADMIN_ONLY },
      { label: "Shipping", href: "/admin/shipping", icon: Truck, roles: ADMIN_ONLY },
    ],
  },
  {
    group: "System",
    items: [{ label: "Settings", href: "/admin/settings", icon: Settings, roles: ADMIN_ONLY }],
  },
];

export function filterAdminNavGroups(role = "admin") {
  const effectiveRole = role === "content_editor" ? "content_editor" : "admin";
  return ADMIN_NAV_GROUPS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(effectiveRole)),
  })).filter((section) => section.items.length > 0);
}

export function isAdminRouteAllowed(pathname = "/admin", role = "admin") {
  if (role === "admin") return true;
  if (role !== "content_editor") return false;
  if (pathname === "/admin" || pathname === "/admin/") return true;

  for (const section of ADMIN_NAV_GROUPS) {
    for (const item of section.items) {
      if (item.href === "/admin") continue;
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        return item.roles.includes("content_editor");
      }
    }
  }
  return false;
}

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
