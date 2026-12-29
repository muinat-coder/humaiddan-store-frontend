"use client";

import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Eye,
  FolderTree,
  Layers,
  MessageSquare,
  Package,
  Percent,
  Plus,
  RefreshCw,
  Settings,
  Tag,
  Warehouse,
} from "lucide-react";
import { KpiCard } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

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
  const draftCount = contentSummary ? contentSummary.draftProducts : 0;
  const categoriesCount = contentSummary ? contentSummary.totalCategories : "-";
  const collectionsCount = contentSummary ? contentSummary.totalCollections : "-";
  const pendingReviewsCount = contentSummary ? contentSummary.pendingReviews : 0;
  const publishedReviewsCount = contentSummary ? contentSummary.publishedReviews : "-";
  const pendingTotal = Number(pendingReviewsCount || 0) + Number(draftCount || 0);

  const manageLinks = [
    {
      title: "Add New Product",
      description:
        "Upload photos, drag to reorder, and publish straight to the storefront.",
      href: "/admin/products/new",
      icon: Plus,
      iconBox: "bg-[#EEF2FA] text-[#0D1A3D]",
      cta: "Create",
    },
    {
      title: "Manage Products",
      description:
        "Edit descriptions, galleries, publish drafts, or update sizing details.",
      href: "/admin/products",
      icon: Package,
      iconBox: "bg-sky-50 text-sky-700",
      badge: contentSummary ? `${activeCount} live` : null,
      cta: "Open",
    },
    {
      title: "Categories",
      description:
        "Organize storefront categories, cover photos, and subcategories.",
      href: "/admin/categories",
      icon: FolderTree,
      iconBox: "bg-emerald-50 text-emerald-700",
      badge: contentSummary ? `${categoriesCount}` : null,
      cta: "Open",
    },
    {
      title: "Collections",
      description:
        "Update curated edits like New Arrivals, Best Sellers, and Kids' Edit.",
      href: "/admin/collections",
      icon: Layers,
      iconBox: "bg-indigo-50 text-indigo-700",
      badge: contentSummary ? `${collectionsCount}` : null,
      cta: "Open",
    },
    {
      title: "Moderate Reviews",
      description:
        "Approve or hide customer reviews submitted by verified buyers.",
      href: pendingReviewsCount > 0 ? "/admin/reviews?status=Pending" : "/admin/reviews",
      icon: MessageSquare,
      iconBox: "bg-[#FEF8EA] text-[#8E6514]",
      badge: pendingReviewsCount > 0 ? `${pendingReviewsCount} pending` : null,
      badgeTone: pendingReviewsCount > 0 ? "amber" : null,
      cta: pendingReviewsCount > 0 ? "Review now" : "Open",
    },
  ];

  const referenceLinks = [
    {
      title: "Inventory Stock",
      description: "Check live stock on hand, pack sizes, and low-stock products.",
      href: "/admin/inventory",
      icon: Warehouse,
    },
    {
      title: "Pricing & Tiers",
      description: "View Bundle Base, Distributor, and Premium (-8%) rates.",
      href: "/admin/pricing",
      icon: Tag,
    },
    {
      title: "Active Promotions",
      description: "Check active discount codes, audience roles, and expiry dates.",
      href: "/admin/promotions",
      icon: Percent,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-[1.75rem]">
              Welcome back, {firstName}
            </h1>
            <span className="rounded-full bg-[#FEF8EA] px-2.5 py-0.5 text-[11px] font-semibold text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
              Staff Workspace
            </span>
          </div>
          <p className="mt-1 text-[13.5px] leading-relaxed text-gray-500">
            Manage products, categories, collections, and reviews, plus view-only access to inventory, pricing, and promotions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D]/40 disabled:opacity-60"
            >
              <RefreshCw
                className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>{refreshing ? "Refreshing…" : "Refresh"}</span>
            </button>
          )}
          <Button
            asChild
            size="sm"
            shape="pill"
            className="h-10 flex-1 bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white active:scale-[0.98] hover:bg-[#162857] sm:flex-none"
          >
            <Link href="/admin/products/new">
              <Plus className="size-4" />
              <span>Add Product</span>
            </Link>
          </Button>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 sm:flex-row sm:items-center"
        >
          <span>{loadError}</span>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex h-8 w-fit cursor-pointer items-center rounded-full border border-rose-300 bg-white px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Try again
            </button>
          )}
        </div>
      )}

      {(pendingReviewsCount > 0 || draftCount > 0) && (
        <div
          role="status"
          className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] py-4 pl-5 pr-4 sm:flex-row sm:items-center sm:pl-6 sm:pr-5"
        >
          <span
            aria-hidden="true"
            className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#C9A24B]"
          />
          <div className="flex items-start gap-3 sm:items-center sm:gap-3.5">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7A2E] ring-1 ring-[#EADCC0]">
              <Clock className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[13.5px] font-semibold text-[#0D1A3D]">
                Pending tasks
              </p>
              <p className="mt-0.5 text-xs text-[#6B5D42]">
                Tap an item below to open the filtered list directly.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {pendingReviewsCount > 0 && (
              <Link
                href="/admin/reviews?status=Pending"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#DFCFA8] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors active:scale-[0.98] hover:border-[#8E6514] hover:bg-[#FFF9EA] sm:h-9"
              >
                <span className="rounded-full bg-[#FEF3D1] px-2 py-0.5 text-[11px] font-bold text-[#8E6514] tabular-nums">
                  {pendingReviewsCount}
                </span>
                <span>{pendingReviewsCount === 1 ? "Review" : "Reviews"}</span>
                <ArrowRight className="size-3.5 text-[#9A7A2E]" aria-hidden="true" />
              </Link>
            )}
            {draftCount > 0 && (
              <Link
                href="/admin/products?status=Draft"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#DFCFA8] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] shadow-2xs transition-colors active:scale-[0.98] hover:border-[#8E6514] hover:bg-[#FFF9EA] sm:h-9"
              >
                <span className="rounded-full bg-[#FEF3D1] px-2 py-0.5 text-[11px] font-bold text-[#8E6514] tabular-nums">
                  {draftCount}
                </span>
                <span>{draftCount === 1 ? "Draft product" : "Draft products"}</span>
                <ArrowRight className="size-3.5 text-[#9A7A2E]" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {
            label: "Published Products",
            value: activeCount,
            sub: `${draftCount} drafts`,
            href: "/admin/products?status=Active",
            icon: Package,
            tone: "navy",
          },
          {
            label: "Categories",
            value: categoriesCount,
            sub: contentSummary ? `${collectionsCount} collections` : "Storefront navigation",
            href: "/admin/categories",
            icon: FolderTree,
            tone: "sky",
          },
          {
            label: "Published Reviews",
            value: publishedReviewsCount,
            sub: `${pendingReviewsCount} pending approval`,
            href: "/admin/reviews?status=Published",
            icon: MessageSquare,
            tone: "emerald",
          },
          {
            label: "Pending Tasks",
            value: pendingTotal,
            sub: "Drafts & reviews",
            href:
              pendingReviewsCount > 0
                ? "/admin/reviews?status=Pending"
                : draftCount > 0
                  ? "/admin/products?status=Draft"
                  : "/admin/products",
            icon: Clock,
            tone: "gold",
          },
        ].map(({ label, value, sub, href, icon, tone }) => (
          <Link
            key={label}
            href={href}
            className="block min-w-0 rounded-2xl transition-transform active:scale-[0.99]"
          >
            <KpiCard
              label={label}
              value={value}
              hint={sub}
              icon={icon}
              tone={tone}
              loading={loadingLive && !contentSummary}
              className="h-full hover:border-[#0D1A3D]/30"
            />
          </Link>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
          Manage Catalog &amp; Content
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {manageLinks.map(({ title, description, href, icon: Icon, iconBox, badge, badgeTone, cta }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_1px_3px_rgba(15,23,38,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] hover:border-[#0D1A3D]/30 hover:shadow-[0_10px_24px_-12px_rgba(13,26,61,0.14)] sm:p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${iconBox}`}>
                    <Icon className="size-4.5" strokeWidth={1.8} />
                  </span>
                  {badge && (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold tabular-nums ${
                        badgeTone === "amber"
                          ? "bg-[#FEF3D1] text-[#8E6514]"
                          : "bg-[#F1F5FA] text-[#526379]"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </div>
                <h3 className="mt-3.5 font-display text-base font-semibold text-[#0D1A3D]">
                  {title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#5d7087]">
                  {description}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#0D1A3D]">
                <span>{cta}</span>
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4a607a]">
            Reference (View Only)
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
            <Eye className="size-3" aria-hidden="true" />
            Read-only
          </span>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-3 sm:gap-4">
          {referenceLinks.map(({ title, description, href, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group flex flex-col justify-between rounded-2xl border border-[#e3eaf4] bg-[#F9FBFD] p-4 transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] hover:border-[#CFD8E6] hover:bg-white sm:p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-white text-[#5B6C84] ring-1 ring-inset ring-[#DCE3EE]">
                    <Icon className="size-4" strokeWidth={1.8} />
                  </span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#64748B] ring-1 ring-inset ring-[#E2E8F0]">
                    View only
                  </span>
                </div>
                <h3 className="mt-3.5 font-display text-sm font-semibold text-[#0D1A3D]">
                  {title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                  {description}
                </p>
              </div>
              <span className="mt-3.5 inline-flex items-center gap-1 text-xs font-semibold text-[#475569] group-hover:text-[#0D1A3D]">
                <span>View</span>
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      <Link
        href="/admin/settings"
        className="group flex flex-col justify-between gap-3 rounded-2xl border border-[#e3eaf4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] hover:border-[#0D1A3D]/25 sm:flex-row sm:items-center sm:p-5"
      >
        <div className="flex items-center gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#0D1A3D]">
            <Settings className="size-4.5" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-display text-sm font-semibold text-[#0D1A3D]">
              My Account &amp; Security
            </p>
            <p className="text-xs text-[#64748B]">
              Update your profile photo, name, phone number, or change your password.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D1A3D] sm:shrink-0">
          <span>Open settings</span>
          <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
