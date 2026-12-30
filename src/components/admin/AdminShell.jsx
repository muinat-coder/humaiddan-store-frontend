"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingBag,
  Truck,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { AccountAvatar } from "@/components/shared/ProfileSettingsPanels";
import { AdminGlobalSearch } from "@/components/admin/AdminGlobalSearch";
import {
  filterAdminNavGroups,
  findAdminNavItem,
  isAdminRouteAllowed,
} from "@/components/admin/adminNav";
import { isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { cn } from "@/lib/utils";

export function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useSessionStore((state) => state.user);
  const role = useSessionStore((state) => state.role);
  const logout = useSessionStore((state) => state.logout);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const refreshSession = useSessionStore((state) => state.refreshSession);
  const clearSession = useSessionStore((state) => state.clearSession);
  const liveApi = isApiConfigured();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    try {
      if (window.localStorage.getItem("hmd_admin_sidebar_collapsed") === "1") {
        setSidebarCollapsed(true);
      }
    } catch {
      // Ignore storage access errors in restricted kiosks.
    }
  }, []);

  function toggleSidebarCollapsed() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("hmd_admin_sidebar_collapsed", next ? "1" : "0");
      } catch {
        // Ignore storage access errors.
      }
      return next;
    });
  }

  const isStaff = role === "admin" || role === "staff";
  const navGroups = filterAdminNavGroups(role);
  const activeNav = findAdminNavItem(pathname);
  const displayName =
    user?.name && role !== "guest"
      ? user.name
      : role === "staff"
        ? "Staff"
        : "Humaiddan Admin";
  const displayEmail = user?.email || "admin@humaiddanstore.com";
  const roleBadge =
    role === "admin"
      ? "Admin"
      : role === "staff"
        ? "Staff"
        : role === "guest"
          ? "Preview"
          : role;

  const [hydrated, setHydrated] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    if (useSessionStore.persist?.hasHydrated?.()) {
      setHydrated(true);
      return;
    }
    const unsub = useSessionStore.persist?.onFinishHydration?.(() => {
      setHydrated(true);
    });
    // Fallback check in case hydration completed between render and effect.
    if (useSessionStore.persist?.hasHydrated?.()) setHydrated(true);
    return () => unsub?.();
  }, []);

  // Verify or recover session on mount AFTER persist hydration completes.
  // Prevents false redirects to /login on browser refresh when localStorage
  // is slow or cleared while the HttpOnly refresh cookie is still valid.
  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;

    async function verifyOrRecover() {
      const currentState = useSessionStore.getState();
      const currentRole = currentState.role;
      const currentIsStaff = currentRole === "admin" || currentRole === "staff";
      const isProd = process.env.NODE_ENV === "production";

      // Fast path: render immediately if a valid, unexpired admin/staff token is cached,
      // then verify/refresh silently in the background so POS loads feel instantaneous.
      let optimisticReady = false;
      if (currentIsStaff && (!liveApi || currentState.accessToken)) {
        try {
          if (!liveApi) {
            optimisticReady = true;
          } else {
            const parts = String(currentState.accessToken).split(".");
            if (parts.length === 3) {
              const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
              const payload = JSON.parse(
                atob(b64.padEnd(b64.length + ((4 - (b64.length % 4)) % 4), "="))
              );
              if (!payload?.exp || payload.exp * 1000 > Date.now() + 30_000) {
                optimisticReady = true;
              }
            }
          }
        } catch {
          optimisticReady = false;
        }
      }

      if (optimisticReady) {
        if (currentRole === "staff" && !isAdminRouteAllowed(pathname, currentRole)) {
          toast.info("Redirected to your Staff dashboard.");
          router.replace("/admin");
          return;
        }
        setAuthChecked(true);
      }

      if (liveApi) {
        if (currentRole === "guest") {
          // Try recovering session once from the HttpOnly refresh cookie.
          await refreshSession();
        } else if (currentIsStaff) {
          await getValidAccessToken();
        }
      }

      if (cancelled) return;
      const afterState = useSessionStore.getState();
      const afterRole = afterState.role;
      const afterIsStaff = afterRole === "admin" || afterRole === "staff";

      if (afterRole === "guest" || (isProd && !afterIsStaff)) {
        if (afterRole === "guest") {
          clearSession({ broadcast: false });
        }
        const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
        router.replace(`/login${next}`);
        return;
      }

      if (afterRole === "staff" && !isAdminRouteAllowed(pathname, afterRole)) {
        toast.info("Redirected to your Staff dashboard.");
        router.replace("/admin");
      }
      if (!optimisticReady) setAuthChecked(true);
    }

    void verifyOrRecover();

    if (!liveApi) return () => { cancelled = true; };

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void (async () => {
          const token = await getValidAccessToken();
          if (cancelled) return;
          if (!token && useSessionStore.getState().role === "guest") {
            toast.info("Your session expired. Please sign in again.");
            const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
            router.replace(`/login${next}`);
          }
        })();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [hydrated, liveApi, getValidAccessToken, refreshSession, clearSession, pathname, router]);

  // Also react immediately if role switches to guest in another tab or header.
  useEffect(() => {
    if (!hydrated || !authChecked) return;
    const isProd = process.env.NODE_ENV === "production";
    if (role === "guest" || (isProd && !isStaff)) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [hydrated, authChecked, role, isStaff, pathname, router]);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  // Lock background scroll and allow Escape to dismiss the mobile drawer.
  useEffect(() => {
    function onOrientationChange() {
      setSidebarOpen(false);
      setMenuOpen(false);
    }
    window.addEventListener("hmd:orientation-change", onOrientationChange);
    return () =>
      window.removeEventListener("hmd:orientation-change", onOrientationChange);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKeyDown(event) {
      if (event.key === "Escape") setSidebarOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [sidebarOpen]);

  async function handleLogout() {
    setMenuOpen(false);
    setSidebarOpen(false);
    await logout();
    toast.success("Signed out");
    router.replace("/login");
  }

  const isProd = process.env.NODE_ENV === "production";
  if (
    !hydrated ||
    !authChecked ||
    role === "guest" ||
    (isProd && !isStaff) ||
    (role === "staff" && !isAdminRouteAllowed(pathname, role))
  ) {
    return (
      <div className="flex min-h-[100dvh] bg-[#F5F6F8]" aria-busy="true" aria-label="Loading admin workspace">
        <div className="hidden w-[220px] shrink-0 flex-col border-r border-[#E5E7EB] bg-white p-4 lg:flex xl:w-64">
          <div className="mx-auto h-14 w-32 animate-pulse rounded-xl bg-[#EEF2F7]" />
          <div className="mt-5 h-14 animate-pulse rounded-xl bg-[#0D1A3D]/12" />
          <div className="mt-5 space-y-2">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="h-9 animate-pulse rounded-xl bg-[#F1F5F9]" />
            ))}
          </div>
        </div>
        <div className="flex flex-1 flex-col">
          <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white px-5">
            <div className="h-5 w-36 animate-pulse rounded-lg bg-[#E3EAF4]" />
            <div className="flex items-center gap-3">
              <div className="h-9 w-24 animate-pulse rounded-full bg-[#F1F5F9] sm:w-44" />
              <div className="size-9 animate-pulse rounded-full bg-[#E3EAF4]" />
            </div>
          </div>
          <div className="mx-auto w-full max-w-[1440px] space-y-5 p-4 sm:p-6 lg:p-8 2xl:max-w-[1680px]">
            <div className="space-y-2">
              <div className="h-7 w-48 animate-pulse rounded-lg bg-[#E3EAF4]" />
              <div className="h-4 w-72 max-w-full animate-pulse rounded bg-[#EDF2F7]" />
            </div>
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-2xl border border-[#E3EAF4] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <div className="h-3.5 w-20 animate-pulse rounded bg-[#EDF2F7]" />
                    <div className="size-9 animate-pulse rounded-xl bg-[#E9EEF5]" />
                  </div>
                  <div className="mt-4 h-7 w-20 animate-pulse rounded-lg bg-[#E3EAF4]" />
                  <div className="mt-2.5 h-3 w-28 animate-pulse rounded bg-[#F1F5F9]" />
                </div>
              ))}
            </div>
            <div className="space-y-3 rounded-2xl border border-[#E3EAF4] bg-white p-5">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-xl bg-[#F4F6FA]" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const navContent = (
    <nav
      aria-label="Admin navigation"
      className={cn(
        "flex-1 overflow-y-auto overscroll-contain py-3",
        sidebarCollapsed ? "space-y-3 px-2" : "space-y-4 px-2.5 xl:space-y-5 xl:px-3 xl:py-4"
      )}
    >
      {navGroups.map((section, sectionIdx) => (
        <div key={section.group || `top-${sectionIdx}`}>
          {section.group && !sidebarCollapsed && (
            <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">
              {section.group}
            </p>
          )}
          {section.group && sidebarCollapsed && (
            <div aria-hidden="true" className="mx-2 mb-2 border-t border-[#EDF1F7]" />
          )}
          <div className="space-y-0.5">
            {section.items.map(({ href, label, icon: Icon, readOnlyForStaff }) => {
              const isActive =
                href === "/admin"
                  ? pathname === "/admin"
                  : href === "/admin/orders"
                    ? pathname === "/admin/orders" ||
                      (pathname.startsWith("/admin/orders/") &&
                        !pathname.startsWith("/admin/orders/shipping"))
                    : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  aria-label={sidebarCollapsed ? label : undefined}
                  title={sidebarCollapsed ? label : undefined}
                  className={cn(
                    "relative flex min-h-[38px] touch-manipulation items-center rounded-xl text-[13px] transition-colors",
                    sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-3 py-1.5 xl:py-2",
                    isActive
                      ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                      : "font-medium text-gray-600 hover:bg-gray-50 hover:text-[#0D1A3D]"
                  )}
                >
                  <Icon
                    className={cn(
                      "shrink-0",
                      sidebarCollapsed ? "size-[18px]" : "size-4",
                      isActive ? "text-[#0D1A3D]" : "text-gray-400"
                    )}
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                  {!sidebarCollapsed && <span className="truncate">{label}</span>}
                  {!sidebarCollapsed && role === "staff" && readOnlyForStaff && (
                    <span className="ml-auto shrink-0 rounded-full bg-slate-100 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-500">
                      View
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const sidebarFooter = (
    <div className={cn("space-y-1 border-t border-gray-200", sidebarCollapsed ? "p-2" : "p-2.5 xl:p-3")}>
      <Link
        href="/"
        target="_blank"
        rel="noopener noreferrer"
        title={sidebarCollapsed ? "View Storefront" : undefined}
        aria-label={sidebarCollapsed ? "View Storefront" : undefined}
        className={cn(
          "flex min-h-[38px] touch-manipulation items-center rounded-xl text-[13px] font-medium text-primary-600 transition-colors hover:bg-primary-50",
          sidebarCollapsed ? "justify-center px-0" : "justify-between gap-2 px-3 py-2"
        )}
      >
        {!sidebarCollapsed && <span>View Storefront</span>}
        <ExternalLink className={cn("shrink-0 text-primary-400", sidebarCollapsed ? "size-4" : "size-3.5")} aria-hidden="true" />
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        title={sidebarCollapsed ? "Sign out" : undefined}
        aria-label={sidebarCollapsed ? "Sign out" : undefined}
        className={cn(
          "flex min-h-[38px] w-full cursor-pointer touch-manipulation items-center rounded-xl text-[13px] font-medium text-secondary-600 transition-colors hover:bg-secondary-50",
          sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-3 py-2"
        )}
      >
        <LogOut className="size-4 shrink-0" aria-hidden="true" />
        {!sidebarCollapsed && <span>Sign out</span>}
      </button>
    </div>
  );

  return (
    <div
      className={cn(
        "flex min-h-[100dvh] bg-[#F5F6F8] text-gray-900 print:block print:min-h-0 print:bg-white",
        sidebarCollapsed
          ? "[--admin-sidebar-w:4.25rem]"
          : "[--admin-sidebar-w:13.75rem] xl:[--admin-sidebar-w:16rem]"
      )}
    >
      {/* Desktop / POS Sidebar - Compact at lg:, collapsible icon rail for tight POS screens */}
      <aside
        className={cn(
          "sticky top-0 hidden h-[100dvh] shrink-0 flex-col border-r border-[#E5E7EB] bg-white transition-[width] duration-200 lg:flex print:hidden",
          sidebarCollapsed ? "w-[68px]" : "w-[220px] xl:w-64"
        )}
      >
        <div
          className={cn(
            "relative flex flex-col items-center justify-center border-b border-[#EDF1F7] bg-gradient-to-b from-white to-[#FAFBFD]",
            sidebarCollapsed ? "px-2 py-3" : "px-4 py-3.5 xl:px-5 xl:py-5"
          )}
        >
          {sidebarCollapsed ? (
            <Link
              href="/admin"
              title="Humaiddan Admin"
              aria-label="Humaiddan Admin Dashboard"
              className="flex size-10 items-center justify-center rounded-xl bg-[#0D1A3D] font-display text-xs font-extrabold tracking-tight text-[#EAD08B] ring-1 ring-[#C9A24B]/40"
            >
              HM
            </Link>
          ) : (
            <>
              <BrandLogo href="/admin" imgClassName="h-12 w-auto xl:h-[66px]" />
              <span className="mt-1.5 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[#64748B] xl:mt-2">
                <span aria-hidden="true" className="size-1 rotate-45 bg-[#CBD5E1]" />
                <span>{role === "staff" ? "Staff Workspace" : "Admin Console"}</span>
                <span aria-hidden="true" className="size-1 rotate-45 bg-[#CBD5E1]" />
              </span>
            </>
          )}
        </div>
        {/* Midnight Navy Staff Identity Strip */}
        <Link
          href="/admin/settings"
          title={sidebarCollapsed ? `${displayName} (${role === "staff" ? "Staff" : "Admin"})` : undefined}
          className={cn(
            "mt-2.5 block rounded-xl bg-[#0D1A3D] text-white transition-colors hover:bg-[#142657] xl:mt-3",
            sidebarCollapsed ? "mx-2 p-1.5" : "mx-2.5 px-3 py-2.5 xl:mx-3 xl:px-3.5 xl:py-3"
          )}
        >
          <div className={cn("flex items-center", sidebarCollapsed ? "justify-center" : "gap-2.5")}>
            <AccountAvatar
              user={{ ...user, name: displayName }}
              role={role}
              size="xs"
              className="ring-1 ring-[#C9A24B]/50"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{displayName}</p>
                <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#EAD08B]">
                  {role === "staff" ? "Staff" : "Administrator"}
                </p>
              </div>
            )}
          </div>
        </Link>
        {navContent}
        {sidebarFooter}
      </aside>

      {/* World-Class Mobile Sidebar Drawer */}
      <div
        aria-hidden={!sidebarOpen}
        className={cn(
          "fixed inset-0 z-50 lg:hidden print:hidden transition-[visibility] duration-300",
          sidebarOpen ? "visible" : "pointer-events-none invisible"
        )}
      >
        {/* Backdrop */}
        <div
          onClick={() => setSidebarOpen(false)}
          className={cn(
            "absolute inset-0 bg-[#0D1A3D]/60 transition-opacity duration-300",
            sidebarOpen ? "opacity-100" : "opacity-0"
          )}
        />

        {/* Slide-Over Sheet */}
        <aside
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
          className={cn(
            "relative z-10 flex h-[100dvh] w-[min(86vw,328px)] flex-col overflow-hidden rounded-r-3xl bg-white shadow-[0_24px_70px_-12px_rgba(13,26,61,0.45)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform",
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          {/* Header with Logo & Close */}
          <div className="shrink-0 bg-white px-5 pb-3.5 pt-[max(1rem,env(safe-area-inset-top))]">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col items-start">
                <BrandLogo href="/admin" imgClassName="h-11 w-auto" />
                <span className="mt-1 inline-flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.18em] text-[#64748B]">
                  <span aria-hidden="true" className="size-1 rotate-45 bg-[#CBD5E1]" />
                  <span>{role === "staff" ? "Staff Workspace" : "Admin Console"}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close menu"
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F4F6FA] text-[#0D1A3D] ring-1 ring-inset ring-[#E3EAF4] transition-colors active:scale-95 hover:bg-[#E8EEF6]"
              >
                <X className="size-4" strokeWidth={2.1} />
              </button>
            </div>
          </div>

          {/* Clean Neutral Divider */}
          <div className="h-px w-full shrink-0 bg-[#E5EBF3]" />

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain bg-[#FAFBFD] px-3.5 py-4">
            {/* Midnight Navy Account Card */}
            <Link
              href="/admin/settings"
              onClick={() => setSidebarOpen(false)}
              className="mb-5 block rounded-2xl bg-[#0D1A3D] p-3.5 text-white shadow-[0_8px_24px_-12px_rgba(13,26,61,0.5)]"
            >
              <div className="flex items-center gap-3">
                <AccountAvatar
                  user={{ ...user, name: displayName }}
                  role={role}
                  size="md"
                  className="ring-1 ring-[#C9A24B]/45"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-[13.5px] font-semibold leading-tight text-white">
                      {displayName}
                    </p>
                  </div>
                  <p className="mt-0.5 truncate text-[11px] text-white/65">{displayEmail}</p>
                </div>
                <span className="shrink-0 rounded-full bg-[#C9A24B]/20 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.08em] text-[#EAD08B] ring-1 ring-inset ring-[#C9A24B]/40">
                  {roleBadge}
                </span>
              </div>
            </Link>

            {/* Spacious Touch-Friendly Grouped Navigation */}
            <nav aria-label="Mobile admin navigation" className="space-y-5">
              {navGroups.map((section, sectionIdx) => (
                <div key={section.group || `m-top-${sectionIdx}`}>
                  {section.group && (
                    <p className="mb-2 px-2.5 text-[10px] font-bold uppercase tracking-[0.15em] text-[#8494AB]">
                      {section.group}
                    </p>
                  )}
                  <div className="space-y-1">
                    {section.items.map(({ href, label, icon: Icon, readOnlyForStaff }) => {
                      const isActive =
                        href === "/admin"
                          ? pathname === "/admin"
                          : href === "/admin/orders"
                            ? pathname === "/admin/orders" ||
                              (pathname.startsWith("/admin/orders/") &&
                                !pathname.startsWith("/admin/orders/shipping"))
                            : pathname === href || pathname.startsWith(`${href}/`);
                      return (
                        <Link
                          key={href}
                          href={href}
                          onClick={() => setSidebarOpen(false)}
                          aria-current={isActive ? "page" : undefined}
                          className={cn(
                            "relative flex min-h-[46px] items-center gap-3 rounded-xl px-2.5 py-2 text-[13.5px] transition-colors active:scale-[0.99]",
                            isActive
                              ? "bg-white font-semibold text-[#0D1A3D] shadow-[0_1px_4px_rgba(13,26,61,0.08)] ring-1 ring-inset ring-[#E1E8F2]"
                              : "font-medium text-[#475569] hover:bg-white/70 hover:text-[#0D1A3D]"
                          )}
                        >
                          <span
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                              isActive
                                ? "bg-[#0D1A3D] text-[#EAD08B]"
                                : "bg-[#EEF2F7] text-[#64748B]"
                            )}
                          >
                            <Icon className="size-4" strokeWidth={1.85} aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1 truncate">{label}</span>
                          {role === "staff" && readOnlyForStaff ? (
                            <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                              View
                            </span>
                          ) : isActive ? (
                            <ChevronRight
                              className="size-4 shrink-0 text-[#8C6A1D]"
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                          ) : null}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </div>

          {/* Safe-Area Polished Footer Actions */}
          <div className="shrink-0 border-t border-[#E5EBF3] bg-white px-3.5 pb-[max(0.9rem,env(safe-area-inset-bottom))] pt-3">
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setSidebarOpen(false)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D]"
              >
                <span>Storefront</span>
                <ExternalLink className="size-3.5 text-[#64748B]" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-200/80 bg-rose-50/70 px-3 text-xs font-semibold text-rose-700 transition-colors active:scale-[0.98] hover:bg-rose-100"
              >
                <LogOut className="size-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* TopNav - slimmer on short POS terminals */}
        <header data-pos-admin-header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-gray-200 bg-white/98 px-3.5 sm:px-5 lg:px-5 xl:h-16 xl:gap-4 xl:px-8 print:hidden">
          <div className="flex min-w-0 items-center gap-2.5 xl:gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E3EAF4] bg-[#FAFBFD] text-[#0D1A3D] transition-colors active:scale-95 hover:bg-[#EEF2F8] lg:hidden"
            >
              <Menu className="size-4.5" strokeWidth={2} />
            </button>
            <button
              type="button"
              onClick={toggleSidebarCollapsed}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar for POS view"}
              title={sidebarCollapsed ? "Expand sidebar" : "Compact sidebar (more POS space)"}
              className="hidden size-9 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-xl border border-[#E3EAF4] bg-[#FAFBFD] text-[#475569] transition-colors hover:border-[#CBD5E1] hover:bg-[#EEF2F8] hover:text-[#0D1A3D] lg:flex"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="size-4" strokeWidth={1.9} />
              ) : (
                <PanelLeftClose className="size-4" strokeWidth={1.9} />
              )}
            </button>

            <div className="flex min-w-0 items-center gap-2 text-sm">
              {activeNav.group && (
                <>
                  <span className="hidden text-xs font-medium text-gray-500 sm:inline">
                    {activeNav.group}
                  </span>
                  <ChevronRight
                    className="hidden size-3.5 text-gray-400 sm:inline"
                    aria-hidden="true"
                  />
                </>
              )}
              <span className="truncate font-display text-base font-bold text-primary-950">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <AdminGlobalSearch />
            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden min-h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition-colors hover:border-primary-300 hover:text-primary-600 sm:inline-flex"
            >
              <span>Storefront</span>
              <ExternalLink className="size-3.5 text-gray-400" aria-hidden="true" />
            </Link>

            {/* User Account Dropdown */}
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex cursor-pointer items-center gap-2.5 rounded-full border border-gray-200 bg-white py-1 pl-1 pr-2.5 transition-colors hover:border-gray-300 hover:bg-gray-50"
              >
                <AccountAvatar
                  user={{ ...user, name: displayName }}
                  role={role}
                  size="xs"
                />
                <span className="hidden max-w-[120px] truncate text-xs font-semibold text-primary-950 md:inline">
                  {displayName}
                </span>
                <ChevronDown
                  className={cn(
                    "size-3.5 text-gray-500 transition-transform duration-150",
                    menuOpen && "rotate-180"
                  )}
                  aria-hidden="true"
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-gray-200 bg-white p-1.5 shadow-xl shadow-primary-950/10"
                >
                  <div className="border-b border-gray-100 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-primary-950">
                        {displayName}
                      </p>
                      <span className="shrink-0 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-primary-600">
                        {roleBadge}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-gray-500">{displayEmail}</p>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                    >
                      <UserRound className="size-4 text-gray-500" aria-hidden="true" />
                      <span>{role === "staff" ? "Staff Dashboard" : "Admin Dashboard"}</span>
                    </Link>
                    <Link
                      href="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                    >
                      <UserRound className="size-4 text-gray-500" aria-hidden="true" />
                      <span>My Buyer Dashboard</span>
                    </Link>
                    <Link
                      href="/admin/settings"
                      onClick={() => setMenuOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                    >
                      <Settings className="size-4 text-gray-500" aria-hidden="true" />
                      <span>Settings &amp; Profile</span>
                    </Link>
                    <Link
                      href="/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMenuOpen(false)}
                      role="menuitem"
                      className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                    >
                      <span>View Storefront</span>
                      <ExternalLink className="size-3.5 text-gray-400" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="border-t border-gray-100 pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-secondary-600 transition-colors hover:bg-secondary-50"
                    >
                      <LogOut className="size-4" aria-hidden="true" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main data-pos-admin-main className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 p-3.5 pb-[calc(5.25rem+env(safe-area-inset-bottom))] sm:p-5 sm:pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:p-4 lg:pb-6 xl:p-8 xl:pb-8 2xl:max-w-[1680px] 2xl:p-10 print:max-w-none print:p-0">
          {children}
        </main>

        {/* Thumb-friendly Mobile Bottom Navigation Bar */}
        <nav
          data-bottom-nav
          aria-label="Quick admin navigation"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200/90 bg-white/98 pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
        >
          <div className="grid h-16 auto-cols-fr grid-flow-col items-center px-1">
            {[
              { href: "/admin", label: "Home", icon: LayoutDashboard, match: (p) => p === "/admin" },
              {
                href: "/admin/orders",
                label: "Orders",
                icon: ShoppingBag,
                match: (p) => p === "/admin/orders" || (p.startsWith("/admin/orders/") && !p.startsWith("/admin/orders/shipping")),
              },
              {
                href: "/admin/orders/shipping",
                label: "Shipping",
                icon: Truck,
                match: (p) => p.startsWith("/admin/orders/shipping"),
              },
              {
                href: "/admin/payments",
                label: "Payments",
                icon: Wallet,
                match: (p) => p.startsWith("/admin/payments"),
              },
            ]
              .filter((item) => isAdminRouteAllowed(item.href, role))
              .map(({ href, label, icon: Icon, match }) => {
                const active = match(pathname || "");
                return (
                  <Link
                    key={href}
                    href={href}
                    className={cn(
                      "flex h-full touch-manipulation select-none flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold transition-colors active:scale-[0.95]",
                      active ? "text-[#0D1A3D]" : "text-gray-500"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
                        active ? "bg-[#EEF2F9] text-[#0D1A3D]" : "text-gray-500"
                      )}
                    >
                      <Icon className="size-4.5" strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                    </span>
                    <span className="truncate">{label}</span>
                  </Link>
                );
              })}

            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open full admin menu"
              className="flex h-full cursor-pointer touch-manipulation select-none flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold text-gray-500 transition-colors active:scale-[0.95]"
            >
              <span className="flex h-7 w-11 items-center justify-center rounded-full text-gray-500">
                <Menu className="size-4.5" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <span>More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
