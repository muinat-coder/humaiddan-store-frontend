"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  MessageSquare,
  PackageCheck,
  Plus,
  RefreshCw,
  ShoppingBag,
  Warehouse,
} from "lucide-react";
import { KpiCard } from "@/components/admin/AdminWidgets";
import { AdminInventoryAlerts } from "@/components/admin/AdminInventoryAlerts";
import { Button } from "@/components/ui/button";

const AdminShopPickups = dynamic(
  () =>
    import("@/components/admin/AdminShopPickups").then(
      (m) => m.AdminShopPickups
    ),
  {
    loading: () => (
      <div className="h-44 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
    ),
  }
);

const AdminRecentOrders = dynamic(
  () =>
    import("@/components/admin/AdminRecentOrders").then(
      (m) => m.AdminRecentOrders
    ),
  {
    loading: () => (
      <div className="h-60 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
    ),
  }
);

export function AdminStaffWorkspace({
  firstName,
  contentSummary,
  recentOrders = [],
  loadingLive = false,
  refreshing = false,
  loadError = "",
  onRefresh = null,
}) {
  const pendingReviewsCount = Number(contentSummary?.pendingReviews || 0);
  const activeOrdersCount = contentSummary?.activeOrders ?? null;
  const shippingQueueCount = contentSummary?.shippingQueue ?? null;
  const lowStockCount = contentSummary?.lowStockProducts ?? null;
  const lowStockItems = Array.isArray(contentSummary?.lowStockItems)
    ? contentSummary.lowStockItems
    : [];
  const shopPickups = contentSummary?.shopPickups || null;

  return (
    <div
      data-pos-staff-workspace
      className="flex min-w-0 flex-col gap-4 sm:gap-5 xl:gap-6"
    >
      {/* Simple Header */}
      <div className="flex items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
          <h1 className="truncate font-display text-[1.2rem] font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-2xl 2xl:text-[1.65rem]">
            Welcome back, {firstName}
          </h1>
          <span className="hidden shrink-0 rounded-full bg-[#FEF8EA] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0] sm:inline-flex">
            Staff
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh staff dashboard"
              title="Refresh"
              className="inline-flex size-10 shrink-0 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#0D1A3D] transition-[color,background-color,border-color,transform] active:scale-[0.96] hover:border-[#0D1A3D]/40 disabled:opacity-60"
            >
              <RefreshCw
                className={`size-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
            </button>
          )}
          <Button
            asChild
            size="sm"
            shape="pill"
            className="h-10 touch-manipulation select-none bg-[#0D1A3D] px-3.5 text-xs font-semibold normal-case tracking-normal text-white active:scale-[0.97] hover:bg-[#162857] sm:px-5"
          >
            <Link href="/admin/orders?new=order">
              <Plus className="size-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">New Order</span>
            </Link>
          </Button>
        </div>
      </div>

      {/* Inline Error / Retry */}
      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800"
        >
          <span>{loadError}</span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex h-9 cursor-pointer touch-manipulation select-none items-center rounded-full border border-rose-300 bg-white px-3.5 text-xs font-semibold text-rose-700 active:scale-[0.97] hover:bg-rose-100"
            >
              Try again
            </button>
          )}
        </div>
      )}

      {/* 4 Key Numbers */}
      <div
        data-staff-kpi-grid
        className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4 2xl:gap-4"
      >
        {[
          {
            label: "Active Orders",
            value: activeOrdersCount !== null ? activeOrdersCount : "-",
            href: "/admin/orders",
            icon: ShoppingBag,
            tone: "navy",
          },
          {
            label: "Shipping Queue",
            value: shippingQueueCount !== null ? shippingQueueCount : "-",
            href: "/admin/orders/shipping",
            icon: PackageCheck,
            tone: "sky",
          },
          {
            label: "Low / Out of Stock",
            value: lowStockCount !== null ? lowStockCount : "-",
            href: "/admin/inventory",
            icon: Warehouse,
            tone: "emerald",
          },
          {
            label: "Pending Reviews",
            value: pendingReviewsCount,
            href:
              pendingReviewsCount > 0
                ? "/admin/reviews?status=Pending"
                : "/admin/reviews",
            icon: MessageSquare,
            tone: "gold",
          },
        ].map(({ label, value, href, icon, tone }) => (
          <Link
            key={label}
            href={href}
            className="block min-w-0 touch-manipulation select-none rounded-2xl transition-transform duration-150 active:scale-[0.985]"
          >
            <KpiCard
              label={label}
              value={value}
              icon={icon}
              tone={tone}
              loading={loadingLive && !contentSummary}
              className="h-full hover:border-[#0D1A3D]/30"
            />
          </Link>
        ))}
      </div>

      {/* Side-by-Side: Shop Pickups + Inventory Alerts (matches Admin dashboard, equal height) */}
      <div className="grid gap-4 sm:gap-5 xl:grid-cols-[1.45fr_0.55fr]">
        <AdminShopPickups
          shopPickups={shopPickups}
          loading={loadingLive && !contentSummary}
          isStaff
        />
        <AdminInventoryAlerts
          items={lowStockItems}
          lowStockCount={lowStockCount}
          loading={loadingLive && !contentSummary}
          footerLabel="View stock"
          isStaff
        />
      </div>

      {/* Full-Width Recent Orders */}
      <AdminRecentOrders
        orders={recentOrders}
        loading={loadingLive && !contentSummary}
        isStaff
      />
    </div>
  );
}
