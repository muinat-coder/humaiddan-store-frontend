"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Bell,
  CheckCircle2,
  ExternalLink,
  Mail,
  Package,
  RefreshCw,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { formatShortDate } from "@/lib/format";
import {
  AdminPageHeader,
  KpiHintSkeleton,
  KpiValueSkeleton,
} from "@/components/admin/AdminWidgets";
import { AddToWaitlistModal } from "@/components/admin/AddToWaitlistModal";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";

const TABS = [
  { id: "all", label: "All", dot: null },
  { id: "ready", label: "Ready to notify", dot: "bg-emerald-500" },
  { id: "waiting", label: "Waiting", dot: "bg-amber-500" },
  { id: "notified", label: "Notified", dot: "bg-sky-500" },
];

export default function AdminWaitlistPage() {
  const liveApi = isApiConfigured();
  const getValidAccessToken = useSessionStore((s) => s.getValidAccessToken);

  const [loading, setLoading] = useState(liveApi);
  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    totalProducts: 0,
    waitingProducts: 0,
    totalWaiting: 0,
    readyToNotifyProducts: 0,
    readyToNotifyShoppers: 0,
    upcomingWaiting: 0,
    readyEmailPending: 0,
    totalEmailPending: 0,
    totalNotified: 0,
  });
  const [tab, setTab] = useState("all");

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("tab");
    if (param && TABS.some((t) => t.id === param)) {
      setTab(param);
    }
  }, []);
  const [query, setQuery] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);

  const loadWaitlist = useCallback(async () => {
    if (!liveApi) {
      setLoading(false);
      return;
    }
    try {
      const token = await getValidAccessToken();
      if (!token) return;
      const res = await adminApi.getAllProductAlerts(token);
      const data = res?.data || res;
      setItems(Array.isArray(data?.items) ? data.items : []);
      setSummary(
        data?.summary || {
          totalProducts: 0,
          waitingProducts: 0,
          totalWaiting: 0,
          readyToNotifyProducts: 0,
          readyToNotifyShoppers: 0,
          upcomingWaiting: 0,
          readyEmailPending: 0,
          totalEmailPending: 0,
          totalNotified: 0,
        }
      );
    } catch (err) {
      toast.error(err?.message || "Could not load waitlist.");
    } finally {
      setLoading(false);
    }
  }, [liveApi, getValidAccessToken]);

  useEffect(() => {
    void loadWaitlist();
  }, [loadWaitlist]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (tab === "ready" && !item.readyToNotify) return false;
      if (tab === "waiting" && item.waiting <= 0) return false;
      if (tab === "notified" && item.notified <= 0) return false;
      if (!q) return true;
      return [item.name, item.sku, item.categoryName, item.stockStatus]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [items, tab, query]);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Product Waitlist"
        description="See every product with shoppers waiting to be notified and send alerts once stock is available."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                void loadWaitlist();
              }}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857]"
            >
              <UserPlus className="size-3.5" />
              <span>Add to Waitlist</span>
            </button>
          </div>
        }
      />

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          {
            label: "Ready to Notify",
            value: summary.readyToNotifyProducts,
            hint:
              summary.readyToNotifyShoppers > 0
                ? `${summary.readyToNotifyShoppers} ${
                    summary.readyToNotifyShoppers === 1 ? "shopper" : "shoppers"
                  } ready now`
                : "No in-stock waitlists yet",
            icon: Bell,
            tone: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70",
            filterId: "ready",
            activeRing: "border-emerald-600 ring-2 ring-emerald-500/20",
            hoverBorder: "hover:border-emerald-400",
          },
          {
            label: "Waiting Shoppers",
            value: summary.totalWaiting,
            hint:
              summary.upcomingWaiting > 0
                ? `${summary.upcomingWaiting} on upcoming items`
                : `Across ${summary.waitingProducts || 0} ${
                    summary.waitingProducts === 1 ? "product" : "products"
                  }`,
            icon: Users,
            tone: "bg-[#FBF8F1] text-[#8E6514] ring-1 ring-inset ring-[#E9DEC0]",
            filterId: "waiting",
            activeRing: "border-[#C9A24B] ring-2 ring-[#C9A24B]/25",
            hoverBorder: "hover:border-[#C9A24B]/70",
          },
          {
            label: "Emails Ready",
            value: summary.readyEmailPending ?? 0,
            hint: "Unsent emails for in-stock items",
            icon: Mail,
            tone: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200/80",
            filterId: "ready",
            activeRing: "border-sky-600 ring-2 ring-sky-500/20",
            hoverBorder: "hover:border-sky-400",
          },
          {
            label: "Notified",
            value: summary.totalNotified,
            hint: "Shoppers already contacted",
            icon: CheckCircle2,
            tone: "bg-[#F1F5FA] text-[#475569] ring-1 ring-inset ring-[#DCE4F0]",
            filterId: "notified",
            activeRing: "border-slate-500 ring-2 ring-slate-400/25",
            hoverBorder: "hover:border-slate-400",
          },
        ].map((kpi) => {
          const Icon = kpi.icon;
          const active = tab === kpi.filterId && kpi.label !== "Emails Ready";
          return (
            <button
              key={kpi.label}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setTab(kpi.filterId === "all" || active ? "all" : kpi.filterId)
              }
              className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] ${
                active ? kpi.activeRing : `border-[#E3EAF4] ${kpi.hoverBorder}`
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84]">
                  {kpi.label}
                </p>
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-xl ${kpi.tone}`}
                >
                  <Icon className="size-4" strokeWidth={1.85} />
                </span>
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-[#0D1A3D] tabular-nums">
                {loading ? <KpiValueSkeleton /> : kpi.value}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#64748B]">
                {loading ? <KpiHintSkeleton /> : kpi.hint}
              </div>
            </button>
          );
        })}
      </div>

      {/* Unified Admin Filter Panel */}
      <AdminFilterPanel
        ariaLabel="Filter waitlist"
        tabAriaLabel="Waitlist status"
        loading={loading}
        activeTab={tab}
        onTabChange={setTab}
        tabs={TABS.map((t) => ({
          ...t,
          count:
            t.id === "all"
              ? items.length
              : t.id === "ready"
                ? summary.readyToNotifyProducts
                : t.id === "waiting"
                  ? items.filter((i) => i.waiting > 0).length
                  : items.filter((i) => i.notified > 0).length,
        }))}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search product or SKU"
        searchAriaLabel="Search waitlist"
        summary={
          loading ? (
            "Loading waitlist…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "product" : "products"}
            </>
          )
        }
        chips={[
          tab !== "all" && {
            key: "tab",
            label: TABS.find((t) => t.id === tab)?.label || tab,
            clear: () => setTab("all"),
          },
          query.trim() && {
            key: "query",
            label: `“${query.trim()}”`,
            clear: () => setQuery(""),
          },
        ]}
        onClearAll={() => {
          setTab("all");
          setQuery("");
        }}
      />

      {/* Table / List */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        {loading ? (
          <div className="divide-y divide-[#EEF2F7] p-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="flex items-center gap-3 py-3">
                <div className="size-11 animate-pulse rounded-xl bg-[#EEF2F7]" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-48 animate-pulse rounded bg-[#EEF2F7]" />
                  <div className="h-3 w-32 animate-pulse rounded bg-[#F1F5FA]" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
              <Bell className="size-5" />
            </span>
            <h2 className="mt-3 font-display text-base font-semibold text-[#0D1A3D]">
              {items.length === 0 ? "No waitlist requests yet" : "No matching products"}
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-xs text-[#64748B]">
              {items.length === 0
                ? "When shoppers tap Notify me on Coming Soon or Out of Stock products, they will appear here."
                : "Try switching tabs or clearing your search."}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card List */}
            <div className="divide-y divide-[#EEF2F7] md:hidden">
              {filtered.map((item) => (
                <div key={`m-${item.productId}`} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-[#E5EBF3] bg-[#F4F6FA]">
                      {item.image ? (
                        <Image
                          src={getCloudinaryUrl(item.image, "thumb")}
                          alt={item.name}
                          fill
                          sizes="48px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex size-full items-center justify-center text-[#94A3B8]">
                          <Package className="size-4" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[13.5px] font-semibold text-[#0D1A3D]">
                        {item.name}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                        {item.sku ? `${item.sku} · ` : ""}
                        {item.categoryName || "Product"}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {item.readyToNotify ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#CFE2D6] bg-[#F4F9F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#2F5E43]">
                            <span className="size-1.5 rounded-full bg-[#2F5E43]" />
                            Available · Notify now
                          </span>
                        ) : item.isAvailable ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                            {item.stockStatus}
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-[#F1F5FA] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                            {item.stockStatus}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#EDF1F7] bg-[#F8FAFC] p-2.5 text-center tabular-nums">
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                        Waiting
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#0D1A3D]">{item.waiting}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                        Pending
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#334155]">
                        {item.emailPending}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                        Notified
                      </p>
                      <p className="mt-0.5 text-xs font-medium text-[#64748B]">{item.notified}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-[#64748B] tabular-nums">
                      {item.latestAt ? `Latest ${formatShortDate(item.latestAt)}` : "No recent activity"}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/admin/waitlist/${encodeURIComponent(item.productId)}`}
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0D1A3D] px-3.5 text-xs font-semibold text-white active:scale-[0.98] hover:bg-[#172959]"
                      >
                        <Bell className="size-3.5" />
                        <span>Manage</span>
                      </Link>
                      <Link
                        href={`/admin/products/${encodeURIComponent(item.slug || item.productId)}`}
                        aria-label={`Edit ${item.name}`}
                        className="inline-flex size-9 items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                      >
                        <ExternalLink className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop / POS Table (table-fixed below xl guarantees zero scroll at 1024x768) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left text-xs xl:table-auto">
              <thead>
                <tr className="border-b border-[#EEF2F7] bg-[#F8FAFC] text-[10px] font-semibold uppercase tracking-[0.06em] text-[#5B6C84] xl:text-[10.5px]">
                  <th className="w-[34%] px-3.5 py-3 xl:w-auto xl:px-5">Product</th>
                  <th className="w-[22%] px-2 py-3 xl:w-auto xl:px-3">Availability</th>
                  <th className="w-[11%] px-1.5 py-3 text-center xl:w-auto xl:px-3">Waiting</th>
                  <th className="w-[11%] px-1.5 py-3 text-center xl:w-auto xl:px-3">Pending</th>
                  <th className="hidden px-3 py-3 text-center xl:table-cell">Notified</th>
                  <th className="hidden px-3 py-3 xl:table-cell">Latest</th>
                  <th className="w-[22%] px-3 py-3 text-right xl:w-auto xl:px-5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {filtered.map((item) => (
                  <tr
                    key={item.productId}
                    className="transition-colors hover:bg-[#FAFBFD]"
                  >
                    <td className="px-3.5 py-3 xl:px-5 xl:py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="relative size-11 shrink-0 overflow-hidden rounded-xl border border-[#E5EBF3] bg-[#F4F6FA]">
                          {item.image ? (
                            <Image
                              src={getCloudinaryUrl(item.image, "thumb")}
                              alt={item.name}
                              fill
                              sizes="44px"
                              className="object-cover"
                            />
                          ) : (
                            <span className="flex size-full items-center justify-center text-[#94A3B8]">
                              <Package className="size-4" />
                            </span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-display text-[13px] font-semibold text-[#0D1A3D]">
                            {item.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#64748B]">
                            {item.sku ? `${item.sku} · ` : ""}
                            {item.categoryName || "Product"}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-3 py-3.5">
                      {item.readyToNotify ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[#CFE2D6] bg-[#F4F9F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#2F5E43]">
                          <span className="size-1.5 rounded-full bg-[#2F5E43]" />
                          Available · Notify now
                        </span>
                      ) : item.isAvailable ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700">
                          {item.stockStatus}
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-[#F1F5FA] px-2.5 py-0.5 text-[11px] font-medium text-[#475569]">
                          {item.stockStatus}
                        </span>
                      )}
                    </td>

                    <td className="px-3 py-3.5 text-center tabular-nums">
                      {item.waiting > 0 ? (
                        <span className="inline-flex rounded-full border border-[#E9DEC0] bg-[#FBF8F1] px-2.5 py-0.5 font-bold text-[#6B572B]">
                          {item.waiting}
                        </span>
                      ) : (
                        <span className="text-[#94A3B8]">0</span>
                      )}
                    </td>

                    <td className="px-3 py-3.5 text-center font-semibold text-[#334155] tabular-nums">
                      {item.emailPending}
                    </td>

                    <td className="hidden px-3 py-3.5 text-center font-medium text-[#64748B] tabular-nums xl:table-cell">
                      {item.notified}
                    </td>

                    <td className="hidden px-3 py-3.5 text-[#64748B] tabular-nums xl:table-cell">
                      {item.latestAt ? formatShortDate(item.latestAt) : "-"}
                    </td>

                    <td className="px-3 py-3 text-right xl:px-5 xl:py-3.5">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/admin/waitlist/${encodeURIComponent(item.productId)}`}
                          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#0D1A3D] px-3.5 text-[11px] font-semibold text-white hover:bg-[#172959]"
                        >
                          <Bell className="size-3" />
                          <span>Manage</span>
                        </Link>
                        <Link
                          href={`/admin/products/${encodeURIComponent(item.slug || item.productId)}`}
                          title="Edit product"
                          className="inline-flex size-8 items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      <AddToWaitlistModal
        open={addModalOpen}
        onOpenChange={setAddModalOpen}
        onAdded={() => {
          setLoading(true);
          void loadWaitlist();
        }}
      />
    </div>
  );
}
