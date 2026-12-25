"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/BrandLogo";
import {
  filterAdminNavGroups,
  findAdminNavItem,
  isAdminRouteAllowed,
} from "@/components/admin/adminNav";
import { useSessionStore } from "@/store/useSessionStore";
import { cn } from "@/lib/utils";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminShell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = useSessionStore((state) => state.user);
  const role = useSessionStore((state) => state.role);
  const logout = useSessionStore((state) => state.logout);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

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

  const [hydrated, setHydrated] = useState(
    () => useSessionStore.persist?.hasHydrated?.() ?? false
  );

  useEffect(() => {
    if (hydrated) return;
    const unsub = useSessionStore.persist?.onFinishHydration?.(() => {
      setHydrated(true);
    });
    if (useSessionStore.persist?.hasHydrated?.()) setHydrated(true);
    return () => unsub?.();
  }, [hydrated]);

  // Redirect signed-out or unauthorized users; keep staff scoped to allowed routes.
  useEffect(() => {
    if (!hydrated) return;
    const isProd = process.env.NODE_ENV === "production";
    if (role === "guest" || (isProd && !isStaff)) {
      const next = pathname ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
      return;
    }
    if (role === "staff" && !isAdminRouteAllowed(pathname, role)) {
      toast.info("Redirected to your Staff dashboard.");
      router.replace("/admin");
    }
  }, [hydrated, role, isStaff, pathname, router]);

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
    role === "guest" ||
    (isProd && !isStaff) ||
    (role === "staff" && !isAdminRouteAllowed(pathname, role))
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6FA] px-4 text-sm text-gray-500">
        Checking access…
      </div>
    );
  }

  const navContent = (
    <nav aria-label="Admin navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
      {navGroups.map((section, sectionIdx) => (
        <div key={section.group || `top-${sectionIdx}`}>
          {section.group && (
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">
              {section.group}
            </p>
          )}
          <div className="space-y-0.5">
            {section.items.map(({ href, label, icon: Icon, readOnlyForStaff }) => {
              const isActive =
                href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] transition-colors",
                    isActive
                      ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                      : "font-medium text-gray-600 hover:bg-gray-50 hover:text-[#0D1A3D]"
                  )}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-2 left-0 top-2 w-[3px] rounded-full bg-[#C9A24B]"
                    />
                  )}
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      isActive ? "text-[#0D1A3D]" : "text-gray-400"
                    )}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                  {role === "staff" && readOnlyForStaff && (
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
    <div className="space-y-1 border-t border-gray-200 p-3">
      <Link
        href="/home"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[13px] font-medium text-primary-600 transition-colors hover:bg-primary-50"
      >
        <span>View Storefront</span>
        <ExternalLink className="size-3.5 text-primary-400" aria-hidden="true" />
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-secondary-600 transition-colors hover:bg-secondary-50"
      >
        <LogOut className="size-4" aria-hidden="true" />
        <span>Sign out</span>
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F6F8] text-gray-900">
      {/* Desktop Sidebar - Harmonized with Buyer & Wholesale Dashboards */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-[#E5E7EB] bg-white lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-gray-100 px-5">
          <BrandLogo href="/admin" imgClassName="h-9 w-auto" />
        </div>
        {/* Midnight Navy Staff Identity Strip */}
        <div className="mx-3 mt-3 rounded-xl bg-[#0D1A3D] px-3.5 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/12 text-[10.5px] font-bold text-[#EAD08B] ring-1 ring-white/20">
              {getInitials(displayName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{displayName}</p>
              <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-[#EAD08B]">
                {role === "staff" ? "Staff" : "Administrator"}
              </p>
            </div>
          </div>
        </div>
        {navContent}
        {sidebarFooter}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="absolute inset-0 bg-primary-950/50 backdrop-blur-[1px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-gray-200 px-4">
              <BrandLogo href="/admin" imgClassName="h-8 w-auto" />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close sidebar"
                className="flex size-9 cursor-pointer items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100"
              >
                <X className="size-4" />
              </button>
            </div>
            {navContent}
            {sidebarFooter}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* TopNav */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-gray-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-100 lg:hidden"
            >
              <Menu className="size-4" />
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

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/home"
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
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-500 font-display text-[11px] font-bold text-white">
                  {getInitials(displayName)}
                </span>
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
                    {role === "admin" && (
                      <Link
                        href="/admin/settings"
                        onClick={() => setMenuOpen(false)}
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                      >
                        <Settings className="size-4 text-gray-500" aria-hidden="true" />
                        <span>Store Settings</span>
                      </Link>
                    )}
                    <Link
                      href="/home"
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

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
