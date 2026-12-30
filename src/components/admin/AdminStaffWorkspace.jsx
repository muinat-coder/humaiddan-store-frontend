"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ChevronRight,
  CreditCard,
  Eye,
  FolderTree,
  Layers,
  MessageSquare,
  Package,
  PackageCheck,
  Percent,
  Plus,
  RefreshCw,
  ShoppingBag,
  Tag,
  Warehouse,
} from "lucide-react";
import { KpiCard } from "@/components/admin/AdminWidgets";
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

export function AdminStaffWorkspace({
  firstName,
  contentSummary,
  productsCount = 0,
  loadingLive = false,
  refreshing = false,
  loadError = "",
  onRefresh = null,
}) {
  const activeCount = contentSummary ? contentSummary.activeProducts : productsCount;
  const pendingReviewsCount = Number(contentSummary?.pendingReviews || 0);
  const activeOrdersCount = contentSummary?.activeOrders ?? null;
  const shippingQueueCount = contentSummary?.shippingQueue ?? null;
  const lowStockCount = contentSummary?.lowStockProducts ?? null;
  const shopPickups = contentSummary?.shopPickups || null;

  const quickLinks = [
    {
      title: "Orders",
      href: "/admin/orders",
      icon: ShoppingBag,
      iconBox: "bg-[#EEF2FA] text-[#0D1A3D]",
      badge: activeOrdersCount !== null ? `${activeOrdersCount}` : null,
    },
    {
      title: "Shipping",
      href: "/admin/orders/shipping",
      icon: PackageCheck,
      iconBox: "bg-sky-50 text-sky-700",
      badge: shippingQueueCount !== null ? `${shippingQueueCount}` : null,
    },
    {
      title: "Products",
      href: "/admin/products",
      icon: Package,
      iconBox: "bg-emerald-50 text-emerald-700",
      badge: contentSummary ? `${activeCount}` : null,
    },
    {
      title: "Categories",
      href: "/admin/categories",
      icon: FolderTree,
      iconBox: "bg-indigo-50 text-indigo-700",
      badge:
        contentSummary?.totalCategories !== undefined
          ? `${contentSummary.totalCategories}`
          : null,
    },
    {
      title: "Collections",
      href: "/admin/collections",
      icon: Layers,
      iconBox: "bg-violet-50 text-violet-700",
      badge:
        contentSummary?.totalCollections !== undefined
          ? `${contentSummary.totalCollections}`
          : null,
    },
    {
      title: "Reviews",
      href:
        pendingReviewsCount > 0
          ? "/admin/reviews?status=Pending"
          : "/admin/reviews",
      icon: MessageSquare,
      iconBox: "bg-[#FEF8EA] text-[#8E6514]",
      badge: pendingReviewsCount > 0 ? `${pendingReviewsCount}` : null,
      badgeTone: pendingReviewsCount > 0 ? "amber" : null,
    },
  ];

  const viewOnlyLinks = [
    { label: "Payments", href: "/admin/payments", icon: CreditCard },
    { label: "Inventory", href: "/admin/inventory", icon: Warehouse },
    { label: "Pricing", href: "/admin/pricing", icon: Tag },
    { label: "Promotions", href: "/admin/promotions", icon: Percent },
  ];

  return (
    <div data-pos-staff-workspace className="space-y-5">
      {/* Simple Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <h1 className="truncate font-display text-xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-2xl">
            Welcome back, {firstName}
          </h1>
          <span className="shrink-0 rounded-full bg-[#FEF8EA] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
            Staff
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh staff dashboard"
              title="Refresh"
              className="inline-flex size-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#0D1A3D] transition-colors active:scale-[0.97] hover:border-[#0D1A3D]/40 disabled:opacity-60"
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
            className="h-10 bg-[#0D1A3D] px-4 text-xs font-semibold normal-case tracking-normal text-white active:scale-[0.98] hover:bg-[#162857] sm:px-5"
          >
            <Link href="/admin/orders?new=order">
              <Plus className="size-4" />
              <span>New Order</span>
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
              className="inline-flex h-8 cursor-pointer items-center rounded-full border border-rose-300 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Try again
            </button>
          )}
        </div>
      )}

      {/* 4 Key Numbers */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4">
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
            className="block min-w-0 rounded-2xl transition-transform active:scale-[0.99]"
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

      {/* Shop Pickups (Today / Tomorrow) */}
      {(shopPickups || loadingLive) && (
        <AdminShopPickups
          shopPickups={shopPickups}
          loading={loadingLive && !contentSummary}
          isStaff
        />
      )}

      {/* Essential Quick Links */}
      <section className="space-y-3">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          {quickLinks.map(({ title, href, icon: Icon, iconBox, badge, badgeTone }) => (
            <Link
              key={href}
              href={href}
              data-pos-tile
              className="group flex min-h-[56px] touch-manipulation items-center gap-2.5 rounded-2xl border border-[#E3EAF4] bg-white px-3.5 py-3 shadow-[0_1px_2px_rgba(13,26,61,0.03)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] hover:border-[#0D1A3D]/30 sm:gap-3 sm:px-4"
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${iconBox}`}
              >
                <Icon className="size-4" strokeWidth={1.85} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 truncate font-display text-[13.5px] font-semibold text-[#0D1A3D]">
                {title}
              </span>
              {badge && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                    badgeTone === "amber"
                      ? "bg-[#FEF3D1] text-[#8E6514]"
                      : "bg-[#F1F5FA] text-[#526379]"
                  }`}
                >
                  {badge}
                </span>
              )}
              <ChevronRight
                className="hidden size-3.5 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0D1A3D] sm:block"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>

        {/* Quiet View-Only Row */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="inline-flex items-center gap-1 pr-1 text-[11px] font-semibold text-[#64748B]">
            <Eye className="size-3" aria-hidden="true" />
            View only:
          </span>
          {viewOnlyLinks.map(({ label, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex h-9 touch-manipulation items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-medium text-[#475569] transition-colors active:scale-[0.98] hover:border-[#0D1A3D]/30 hover:text-[#0D1A3D]"
            >
              <Icon className="size-3.5 text-[#64748B]" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
