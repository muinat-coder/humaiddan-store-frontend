"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowRight,
  Building2,
  CreditCard,
  FolderTree,
  Loader2,
  Package,
  Search,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { filterAdminNavGroups } from "@/components/admin/adminNav";
import { formatNaira } from "@/lib/format";
import { getOrderStatusLabel } from "@/lib/constants";

const ROLE_LABELS = {
  admin: "Admin",
  staff: "Staff",
  premium_wholesale: "Premium Dist",
  wholesale: "Distributor",
  wholesale_applicant: "Applicant",
  retail: "Buyer",
};

const EMPTY_RESULTS = {
  products: [],
  categories: [],
  users: [],
  orders: [],
  payments: [],
  applications: [],
};

export function AdminGlobalSearch() {
  const router = useRouter();
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();
  const isAdmin = role === "admin";

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(EMPTY_RESULTS);
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef(null);
  const reqSeqRef = useRef(0);

  const navItems = useMemo(() => {
    const groups = filterAdminNavGroups(role);
    return groups.flatMap((g) =>
      g.items.map((item) => ({
        ...item,
        group: g.group || "Overview",
      }))
    );
  }, [role]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    function onKeyDown(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Reset on close
  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults(EMPTY_RESULTS);
      setLoading(false);
      setActiveIdx(0);
    }
  }, [open]);

  const trimmed = query.trim();

  // Instant page matches
  const matchedPages = useMemo(() => {
    if (!trimmed) return navItems.slice(0, 6);
    const q = trimmed.toLowerCase();
    return navItems
      .filter((item) =>
        `${item.label} ${item.group} ${item.href}`.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [navItems, trimmed]);

  // Live backend search (role-scoped on server!)
  useEffect(() => {
    if (!open || !trimmed || !liveApi) {
      setResults(EMPTY_RESULTS);
      setLoading(false);
      return;
    }

    const seq = ++reqSeqRef.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const token = await getValidAccessToken();
        if (!token || reqSeqRef.current !== seq) return;
        const res = await adminApi.globalSearch(trimmed, token);
        if (reqSeqRef.current !== seq) return;
        setResults({
          ...EMPTY_RESULTS,
          ...(res?.data || {}),
        });
      } catch {
        if (reqSeqRef.current === seq) setResults(EMPTY_RESULTS);
      } finally {
        if (reqSeqRef.current === seq) setLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [open, trimmed, liveApi, getValidAccessToken]);

  // Flattened ordered items for keyboard navigation
  const flatItems = useMemo(() => {
    const list = [];
    for (const o of results.orders) {
      list.push({
        key: `order-${o.id}`,
        href: `/admin/orders/${encodeURIComponent(o.orderRef || o.id)}`,
      });
    }
    for (const u of results.users) {
      list.push({
        key: `user-${u.id}`,
        href: `/admin/customers/${encodeURIComponent(u.id)}`,
      });
    }
    for (const p of results.products) {
      list.push({
        key: `prod-${p.id}`,
        href: `/admin/products/${encodeURIComponent(p.slug || p.id)}`,
      });
    }
    for (const pay of results.payments) {
      list.push({
        key: `pay-${pay.id}`,
        href: `/admin/payments?q=${encodeURIComponent(pay.paymentRef || pay.orderRef || "")}`,
      });
    }
    for (const a of results.applications) {
      list.push({
        key: `app-${a.id}`,
        href: `/admin/wholesale/${encodeURIComponent(a.id)}`,
      });
    }
    if (isAdmin) {
      for (const c of results.categories) {
        list.push({
          key: `cat-${c.id}`,
          href: "/admin/categories",
        });
      }
    }
    for (const item of matchedPages) {
      list.push({
        key: `page-${item.href}`,
        href: item.href,
      });
    }
    return list;
  }, [results, matchedPages, isAdmin]);

  useEffect(() => {
    setActiveIdx(0);
  }, [trimmed, results]);

  function openHref(href) {
    setOpen(false);
    router.push(href);
  }

  function handleKeyDown(event) {
    if (flatItems.length === 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIdx((curr) => (curr + 1) % flatItems.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIdx((curr) => (curr <= 0 ? flatItems.length - 1 : curr - 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = flatItems[activeIdx] || flatItems[0];
      if (target) openHref(target.href);
    }
  }

  const activeKey = flatItems[activeIdx]?.key || "";
  const hasEntityResults =
    results.orders.length > 0 ||
    results.users.length > 0 ||
    results.products.length > 0 ||
    results.payments.length > 0 ||
    results.applications.length > 0 ||
    (isAdmin && results.categories.length > 0);

  return (
    <>
      {/* TopNav Trigger: Pill on desktop, compact icon on mobile */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search admin dashboard"
        className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E3EAF4] bg-[#FAFBFD] text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]/40 hover:bg-[#F1F5FA] sm:h-9 sm:w-auto sm:justify-between sm:gap-3 sm:rounded-full sm:px-3.5 md:min-w-[230px]"
      >
        <span className="flex items-center gap-2">
          <Search className="size-4 text-[#5B6C84]" strokeWidth={2} aria-hidden="true" />
          <span className="hidden text-xs font-medium text-[#64748B] sm:inline">
            {isAdmin ? "Search users, orders, items…" : "Search products, pages…"}
          </span>
        </span>
        <kbd className="hidden rounded border border-[#DCE3EE] bg-white px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[#5B6C84] md:inline">
          ⌘K
        </kbd>
      </button>

      {/* Command Palette Modal / Mobile Sheet */}
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55" />
          <DialogPrimitive.Content
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              inputRef.current?.focus();
            }}
            className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-[12%] sm:max-h-[76dvh] sm:w-[min(94vw,640px)] sm:-translate-x-1/2 sm:rounded-2xl sm:border sm:pb-0 sm:shadow-[0_32px_70px_-20px_rgba(13,26,61,0.4)]"
          >
            <DialogPrimitive.Title className="sr-only">
              Admin Global Search
            </DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">
              Search orders, users, products, payments, categories, applications, and pages.
            </DialogPrimitive.Description>

            {/* Search Input Header */}
            <div className="flex shrink-0 items-center gap-3 border-b border-[#E5EBF3] px-4 py-3.5 sm:px-5">
              <Search className="size-4.5 shrink-0 text-[#5B6C84]" aria-hidden="true" />
              <input
                ref={inputRef}
                type="search"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  isAdmin
                    ? "Search users, Mr. James, order IDs, SKUs, payments, pages…"
                    : "Search products, SKUs, pages…"
                }
                className="min-w-0 flex-1 bg-transparent text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:outline-none"
              />
              {loading && (
                <Loader2 className="size-4 shrink-0 animate-spin text-[#8E6514]" />
              )}
              {query && !loading && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="cursor-pointer rounded-full p-1 text-[#64748B] hover:bg-gray-100"
                >
                  <X className="size-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer rounded-lg border border-[#DCE3EE] bg-[#F8FAFC] px-2 py-1 text-[10.5px] font-semibold text-[#5B6C84] hover:text-[#0D1A3D]"
              >
                Esc
              </button>
            </div>

            {/* Scrollable Results */}
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-3 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-4">
              {/* Orders (Admin) */}
              {results.orders.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Orders
                  </p>
                  {results.orders.map((o) => {
                    const key = `order-${o.id}`;
                    const active = activeKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => openHref(`/admin/orders/${encodeURIComponent(o.orderRef || o.id)}`)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          active ? "bg-[#EEF2FA]" : "hover:bg-[#F7F9FC]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FA] text-[#0D1A3D]">
                            <ShoppingBag className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-semibold text-[#0D1A3D]">
                              {o.orderRef}
                            </p>
                            <p className="truncate text-[11.5px] text-[#64748B]">
                              {o.customer?.name || "Customer"} · {getOrderStatusLabel(o.status)}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-display text-xs font-bold text-[#0D1A3D] tabular-nums">
                          {formatNaira(o.total || 0)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Users / Customers & Distributors (Admin) */}
              {results.users.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Users &amp; Distributors
                  </p>
                  {results.users.map((u) => {
                    const key = `user-${u.id}`;
                    const active = activeKey === key;
                    const display = [u.title, u.name].filter(Boolean).join(" ");
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => openHref(`/admin/customers/${encodeURIComponent(u.id)}`)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          active ? "bg-[#EEF2FA]" : "hover:bg-[#F7F9FC]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                            <Users className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0D1A3D]">
                              {display}
                              {u.businessName ? ` · ${u.businessName}` : ""}
                            </p>
                            <p className="truncate text-[11.5px] text-[#64748B]">
                              {[u.phone, u.email].filter(Boolean).join(" · ")}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#F4F6FA] px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Products (Admin & Staff) */}
              {results.products.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Products
                  </p>
                  {results.products.map((p) => {
                    const key = `prod-${p.id}`;
                    const active = activeKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => openHref(`/admin/products/${encodeURIComponent(p.slug || p.id)}`)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          active ? "bg-[#EEF2FA]" : "hover:bg-[#F7F9FC]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="relative flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#F4F6FA] ring-1 ring-black/6">
                            {p.images?.[0] ? (
                              <img src={getCloudinaryUrl(p.images[0], "thumb")} alt={p.name} className="size-full object-cover" />
                            ) : (
                              <Package className="size-4 text-[#94A3B8]" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0D1A3D]">{p.name}</p>
                            <p className="truncate text-[11px] text-[#64748B]">
                              <span className="font-mono">{p.sku}</span> · {p.categoryName} · {p.totalStock ?? 0} in stock
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-display text-xs font-bold text-[#0D1A3D] tabular-nums">
                          {formatNaira(p.retailPrice || 0)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Payments (Admin) */}
              {results.payments.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Payments
                  </p>
                  {results.payments.map((pay) => {
                    const key = `pay-${pay.id}`;
                    const active = activeKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => openHref(`/admin/payments?q=${encodeURIComponent(pay.paymentRef || pay.orderRef || "")}`)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          active ? "bg-[#EEF2FA]" : "hover:bg-[#F7F9FC]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                            <CreditCard className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0D1A3D]">
                              {pay.paymentRef} {pay.customTitle ? `· ${pay.customTitle}` : ""}
                            </p>
                            <p className="truncate text-[11px] text-[#64748B]">
                              {pay.customer?.name || "Customer"} · {pay.status}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 font-display text-xs font-bold text-[#0D1A3D] tabular-nums">
                          {formatNaira(pay.amount || 0)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Distributor Applications (Admin) */}
              {results.applications.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Distributor Applications
                  </p>
                  {results.applications.map((a) => {
                    const key = `app-${a.id}`;
                    const active = activeKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => openHref(`/admin/wholesale/${encodeURIComponent(a.id)}`)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                          active ? "bg-[#EEF2FA]" : "hover:bg-[#F7F9FC]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#FEF8EA] text-[#8E6514]">
                            <Building2 className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#0D1A3D]">{a.businessName}</p>
                            <p className="truncate text-[11px] text-[#64748B]">
                              {a.contactName} · {[a.city, a.state].filter(Boolean).join(", ")}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#FEF8EA] px-2 py-0.5 text-[10px] font-semibold text-[#8E6514]">
                          {a.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Categories (Admin only) */}
              {isAdmin && results.categories.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    Categories
                  </p>
                  {results.categories.map((c) => {
                    const key = `cat-${c.id}`;
                    const active = activeKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => openHref("/admin/categories")}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                          active ? "bg-[#EEF2FA]" : "hover:bg-[#F7F9FC]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FolderTree className="size-4 shrink-0 text-[#5B6C84]" />
                          <span className="truncate text-xs font-semibold text-[#0D1A3D]">{c.name}</span>
                        </div>
                        <span className="text-[11px] text-[#64748B]">{c.status}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Quick Jump Pages */}
              {matchedPages.length > 0 && (
                <div className="space-y-1">
                  <p className="px-2 text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#64748B]">
                    {trimmed ? "Pages" : "Quick Jump"}
                  </p>
                  {matchedPages.map((item) => {
                    const Icon = item.icon;
                    const key = `page-${item.href}`;
                    const active = activeKey === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => openHref(item.href)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                          active ? "bg-[#EEF2FA]" : "hover:bg-[#F7F9FC]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon className="size-4 shrink-0 text-[#5B6C84]" />
                          <span className="truncate text-xs font-semibold text-[#0D1A3D]">
                            {item.label}
                          </span>
                          <span className="text-[11px] text-[#94A3B8]">{item.group}</span>
                        </span>
                        <ArrowRight className="size-3.5 shrink-0 text-[#94A3B8]" />
                      </button>
                    );
                  })}
                </div>
              )}

              {trimmed && !loading && !hasEntityResults && matchedPages.length === 0 && (
                <div className="px-4 py-10 text-center">
                  <p className="text-sm font-semibold text-[#0D1A3D]">
                    No matches for &ldquo;{trimmed}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-[#64748B]">
                    {isAdmin
                      ? "Try a name, phone number, order ID (HMD-...), SKU, or page name."
                      : "Try a product name, SKU, category, or page name."}
                  </p>
                </div>
              )}
            </div>

            <div className="hidden items-center justify-between border-t border-[#EEF2F7] bg-[#FAFBFD] px-5 py-2.5 text-[11px] text-[#64748B] sm:flex">
              <span>Use ↑ ↓ to navigate · Enter to open · Esc to close</span>
              <span className="font-semibold text-[#0D1A3D]">
                {isAdmin ? "Admin Search" : "Staff Search"}
              </span>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  );
}
