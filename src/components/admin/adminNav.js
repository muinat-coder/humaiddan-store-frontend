import {
  BarChart3,
  Bell,
  CreditCard,
  FolderTree,
  Handshake,
  Images,
  Layers,
  LayoutDashboard,
  Mail,
  MessageSquare,
  MessageSquareText,
  Newspaper,
  Package,
  PackageCheck,
  Percent,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  Warehouse,
} from "lucide-react";

const ADMIN_ONLY = ["admin"];
const STAFF_OR_ADMIN = ["admin", "staff"];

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
    group: "Orders",
    items: [
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag, roles: ADMIN_ONLY },
      { label: "Shipping Orders", href: "/admin/orders/shipping", icon: PackageCheck, roles: ADMIN_ONLY },
      { label: "Payments", href: "/admin/payments", icon: CreditCard, roles: ADMIN_ONLY },
      { label: "Distributors", href: "/admin/wholesale", icon: Handshake, roles: ADMIN_ONLY },
    ],
  },
  {
    group: "Catalog & Content",
    items: [
      { label: "Products", href: "/admin/products", icon: Package, roles: STAFF_OR_ADMIN },
      { label: "Categories", href: "/admin/categories", icon: FolderTree, roles: STAFF_OR_ADMIN },
      { label: "Collections", href: "/admin/collections", icon: Layers, roles: STAFF_OR_ADMIN },
      { label: "Inventory", href: "/admin/inventory", icon: Warehouse, roles: STAFF_OR_ADMIN, readOnlyForStaff: true },
      { label: "Waitlist", href: "/admin/waitlist", icon: Bell, roles: ADMIN_ONLY },
      { label: "Reviews", href: "/admin/reviews", icon: MessageSquare, roles: STAFF_OR_ADMIN },
      { label: "Media Library", href: "/admin/media", icon: Images, roles: ADMIN_ONLY },
    ],
  },
  {
    group: "Customers & Pricing",
    items: [
      { label: "Users & Roles", href: "/admin/customers", icon: Users, roles: ADMIN_ONLY },
      { label: "Enquiries", href: "/admin/enquiries", icon: MessageSquareText, roles: ADMIN_ONLY },
      { label: "Newsletter", href: "/admin/newsletter", icon: Newspaper, roles: ADMIN_ONLY },
      { label: "Pricing", href: "/admin/pricing", icon: Tag, roles: STAFF_OR_ADMIN, readOnlyForStaff: true },
      { label: "Promotions", href: "/admin/promotions", icon: Percent, roles: STAFF_OR_ADMIN, readOnlyForStaff: true },
      { label: "Shipping", href: "/admin/shipping", icon: Truck, roles: ADMIN_ONLY },
    ],
  },
  {
    group: "System",
    items: [
      { label: "Emails", href: "/admin/emails", icon: Mail, roles: ADMIN_ONLY },
      { label: "Audit Log", href: "/admin/audit-logs", icon: ShieldAlert, roles: ADMIN_ONLY },
      { label: "Settings", href: "/admin/settings", icon: Settings, roles: STAFF_OR_ADMIN },
    ],
  },
];

export function filterAdminNavGroups(role = "admin") {
  const effectiveRole = role === "staff" ? "staff" : "admin";
  return ADMIN_NAV_GROUPS.map((section) => ({
    ...section,
    items: section.items.filter((item) => item.roles.includes(effectiveRole)),
  })).filter((section) => section.items.length > 0);
}

export function isAdminRouteAllowed(pathname = "/admin", role = "admin") {
  if (role === "admin") return true;
  if (role !== "staff") return false;
  if (pathname === "/admin" || pathname === "/admin/") return true;

  for (const section of ADMIN_NAV_GROUPS) {
    for (const item of section.items) {
      if (item.href === "/admin") continue;
      if (pathname === item.href || pathname.startsWith(`${item.href}/`)) {
        return item.roles.includes("staff");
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
