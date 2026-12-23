"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Boxes,
  CreditCard,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Package,
  RotateCcw,
  Settings,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { useAdminStore } from "@/store/useAdminStore";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/collections", label: "Collections", icon: Boxes },
  { href: "/admin/inventory", label: "Inventory", icon: Warehouse },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/wholesale", label: "Wholesale", icon: Boxes },
  { href: "/admin/pricing", label: "Pricing", icon: Tag },
  { href: "/admin/promotions", label: "Promotions", icon: Tag },
  { href: "/admin/shipping", label: "Shipping", icon: Truck },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquare },
  { href: "/admin/reports", label: "Reports", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({ children }) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const resetDemoData = useAdminStore((state) => state.resetDemoData);

  const navList = (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {ADMIN_NAV.map(({ href, label, icon: Icon }) => {
        const isActive =
          href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setSidebarOpen(false)}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
              isActive
                ? "bg-primary-500 text-white"
                : "text-gray-600 hover:bg-gray-200 hover:text-gray-900"
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-primary-50 text-gray-900">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-gray-300 bg-white lg:flex">
        <div className="flex h-16 items-center border-b border-gray-300 px-5">
          <BrandLogo href="/admin" imgClassName="h-9 w-auto" />
        </div>
        {navList}
        <div className="border-t border-gray-300 p-3 space-y-1.5">
          <Link
            href="/home"
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-primary-500 hover:bg-gray-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>View Storefront</span>
          </Link>
          <button
            type="button"
            onClick={() => {
              resetDemoData();
              toast.success("Demo data reset");
            }}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-200 hover:text-secondary-500 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Mock Data</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="absolute inset-0 bg-primary-900/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 flex h-full w-64 flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-gray-300 px-4">
              <BrandLogo href="/admin" imgClassName="h-8 w-auto" />
              <button type="button" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar" className="p-1.5">
                <X className="h-4 w-4" />
              </button>
            </div>
            {navList}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-gray-300 bg-white px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-300 lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="rounded-full bg-accent-500/25 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-accent-800">
              Stage 1 Admin Demo · Mock Data Only
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-semibold">
            <Link href="/" className="hidden text-gray-600 hover:text-primary-500 sm:inline">
              Coming Soon
            </Link>
            <Link href="/home" className="rounded-lg bg-primary-500 px-3.5 py-2 text-white hover:bg-primary-900">
              Storefront
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
