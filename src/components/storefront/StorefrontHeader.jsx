"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  FileText,
  Handshake,
  Heart,
  HelpCircle,
  Home,
  Info,
  LayoutDashboard,
  LogOut,
  Menu,
  Phone,
  Search,
  ShoppingBag,
  Store,
  Truck,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { StickyHeader } from "@/components/shared/StickyHeader";
import { UserMenuDropdown } from "@/components/shared/UserMenuDropdown";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useSessionStore } from "@/store/useSessionStore";
import { CUSTOMER_ROLES, STORE_INFO } from "@/lib/constants";
import { CartDrawer } from "./CartDrawer";

const PRIMARY_LINKS = [
  { href: "/home", label: "Home" },
  { href: "/shop", label: "Shop All" },
];

const SECONDARY_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

function CategoryThumbnail({ category }) {
  return (
    <span className="relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-gray-200 ring-1 ring-inset ring-black/5">
      <Image
        src={category.image}
        alt=""
        fill
        sizes="44px"
        className="object-cover object-[50%_25%] motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-out motion-safe:group-hover/item:scale-[1.06]"
      />
    </span>
  );
}

export function StorefrontHeader({ categories = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileCatsOpen, setMobileCatsOpen] = useState(false);
  const [catsOpen, setCatsOpen] = useState(false);
  const [hoveredCatSlug, setHoveredCatSlug] = useState(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const dropdownRef = useRef(null);
  const categoriesButtonRef = useRef(null);
  const closeTimeoutRef = useRef(null);

  const spotlightCategory =
    categories.find((cat) => cat.slug === hoveredCatSlug) ||
    categories.find((cat) => cat.slug === "ladies-dresses") ||
    categories[0];
  const items = useCartStore((state) => state.items);
  const openCart = useCartStore((state) => state.openCart);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);
  const user = useSessionStore((state) => state.user);
  const setRole = useSessionStore((state) => state.setRole);
  const logout = useSessionStore((state) => state.logout);

  const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const isSignedIn = role !== "guest";
  const activeRole = CUSTOMER_ROLES.find((r) => r.id === role);
  const roleLabel =
    role === "admin"
      ? "Admin"
      : role === "content_editor"
        ? "Content Staff"
        : activeRole?.shortLabel || "Buyer";
  const userInitials = (() => {
    const parts = String(user?.name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "U";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  })();

  // Lock body scroll and close on Escape while mobile drawer is open.
  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onEscape(event) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onEscape);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onEscape);
    };
  }, [mobileOpen]);

  async function handleMobileLogout() {
    setMobileOpen(false);
    await logout();
    toast.success("Signed out");
    router.replace("/login");
  }

  useEffect(() => {
    function onPointerDown(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setCatsOpen(false);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") {
        if (dropdownRef.current?.contains(document.activeElement)) {
          categoriesButtonRef.current?.focus();
        }
        setCatsOpen(false);
        setSearchOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    setCatsOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!catsOpen) setHoveredCatSlug(null);
  }, [catsOpen]);

  function openDropdown() {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setCatsOpen(true);
  }

  function scheduleCloseDropdown() {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    closeTimeoutRef.current = setTimeout(() => setCatsOpen(false), 160);
  }

  function handleSearchSubmit(event) {
    event.preventDefault();
    const trimmed = query.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/shop");
    }
  }

  const isCategoryRoute = pathname?.startsWith("/categories/");

  return (
    <>
      {/* Utility Announcement Bar */}
      <div className="bg-primary-900 text-white">
        <div className="site-container flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5 text-xs font-medium sm:min-h-[38px] sm:text-[10px] sm:uppercase sm:tracking-[0.12em]">
          <p className="text-white/88 sm:hidden">
            Lagos hub · Nationwide park delivery
          </p>
          <p className="hidden text-white/88 sm:block">
            Delivery Nationwide · Lagos Pickup · Dispatch Rider · Park Delivery
          </p>
          <div className="flex items-center gap-3 text-white/75">
            <Link
              href="/shipping"
              className="hidden transition-colors hover:text-accent-300 md:inline"
            >
              Shipping
            </Link>
            <span className="hidden text-white/25 md:inline" aria-hidden="true">
              |
            </span>
            <Link
              href="/admin"
              className="transition-colors hover:text-accent-300"
            >
              Admin
            </Link>
            <label htmlFor="role-preview" className="sr-only">
              Preview customer role
            </label>
            <select
              id="role-preview"
              value={role}
              onChange={(event) => setRole(event.target.value)}
              className="hidden h-6 cursor-pointer whitespace-nowrap rounded-full border border-accent-500/30 bg-white/10 px-2.5 text-[10px] font-semibold uppercase leading-none tracking-[0.06em] text-accent-300 focus:outline-none sm:inline-block"
            >
              {CUSTOMER_ROLES.map((item) => (
                <option key={item.id} value={item.id} className="text-gray-900">
                  {item.shortLabel}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Sticky Header with Prominent Centered Brand Logo (shrinks smoothly on scroll) */}
      <StickyHeader>
        <div className="site-container grid h-[72px] grid-cols-[1fr_auto_1fr] items-center gap-3 transition-[height] duration-200 ease-out group-data-[scrolled=true]:h-[56px] sm:h-[88px] sm:gap-4 sm:group-data-[scrolled=true]:h-[60px] lg:gap-8">
          {/* Left Side: Mobile menu toggle + Left Nav */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex size-11 cursor-pointer items-center justify-center text-primary-500 sm:size-10 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <nav aria-label="Primary left" className="hidden items-center gap-5 lg:flex xl:gap-7">
              {PRIMARY_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`nav-link whitespace-nowrap ${
                      active ? "text-secondary-500" : "text-primary-500 hover:text-accent-800"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}

              {/* Categories Dropdown */}
              <div
                ref={dropdownRef}
                className="relative"
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") openDropdown();
                }}
                onPointerLeave={(event) => {
                  if (event.pointerType === "mouse" && !event.currentTarget.querySelector("a:focus")) {
                    scheduleCloseDropdown();
                  }
                }}
                onBlur={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget)) setCatsOpen(false);
                }}
                onFocusCapture={() => clearTimeout(closeTimeoutRef.current)}
              >
                <button
                  ref={categoriesButtonRef}
                  type="button"
                  aria-expanded={catsOpen}
                  aria-controls={catsOpen ? "desktop-categories" : undefined}
                  onClick={() => setCatsOpen((prev) => !prev)}
                  className={`nav-link inline-flex cursor-pointer items-center gap-1 whitespace-nowrap ${
                    isCategoryRoute || catsOpen
                      ? "text-secondary-500"
                      : "text-primary-500 hover:text-accent-800"
                  }`}
                >
                  <span>Categories</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-3.5 motion-safe:transition-transform duration-200 ${
                      catsOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {catsOpen && (
                  <div
                    id="desktop-categories"
                    className="absolute left-0 top-full z-40 w-[min(54rem,calc(100vw-16rem))] pt-3"
                  >
                    <div className="fade-up-soft grid max-h-[calc(100dvh-9rem)] grid-cols-[minmax(0,1fr)_minmax(15rem,34%)] items-stretch gap-6 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-[0_32px_64px_-32px_rgba(28,26,23,0.35)] xl:gap-8 xl:p-8">
                      <div className="flex min-w-0 flex-col">
                        <div className="flex items-end justify-between gap-4 border-b border-gray-200 pb-4">
                          <div>
                            <p className="text-xs font-medium text-gray-500">
                              {categories.length} wholesale collections
                            </p>
                            <p className="mt-1 font-display text-[1.625rem] font-semibold leading-none tracking-[-0.02em] text-primary-950">
                              Shop by category
                            </p>
                          </div>
                          <Link
                            href="/shop"
                            onClick={() => setCatsOpen(false)}
                            className="group/all inline-flex min-h-9 shrink-0 items-center gap-1.5 text-sm font-medium text-primary-500 transition-colors hover:text-primary-900 focus-visible:underline focus-visible:underline-offset-4"
                          >
                            <span>View all products</span>
                            <ArrowRight
                              aria-hidden="true"
                              className="size-4 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover/all:translate-x-0.5"
                              strokeWidth={1.5}
                            />
                          </Link>
                        </div>

                        <ul className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1">
                          {categories.map((cat) => {
                            const isSpotlight = spotlightCategory?.slug === cat.slug;
                            return (
                              <li key={cat.id} className="min-w-0">
                                <Link
                                  href={`/categories/${cat.slug}`}
                                  onPointerEnter={(event) => {
                                    if (event.pointerType === "mouse") setHoveredCatSlug(cat.slug);
                                  }}
                                  onFocus={() => setHoveredCatSlug(cat.slug)}
                                  onClick={() => setCatsOpen(false)}
                                  aria-current={pathname === `/categories/${cat.slug}` ? "page" : undefined}
                                  className={`group/item flex h-full items-center gap-3 rounded-xl p-2 pr-3 transition-colors duration-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500 ${
                                    isSpotlight ? "bg-[#F6F4F0]" : "hover:bg-[#F6F4F0]"
                                  }`}
                                >
                                  <CategoryThumbnail category={cat} />
                                  <span
                                    className={`min-w-0 flex-1 text-[15px] font-medium leading-5 tracking-[-0.005em] transition-colors duration-200 ${
                                      isSpotlight ? "text-primary-500" : "text-gray-900"
                                    }`}
                                  >
                                    {cat.name}
                                  </span>
                                  <ArrowRight
                                    aria-hidden="true"
                                    className={`size-4 shrink-0 text-primary-500 motion-safe:transition-[opacity,transform] motion-safe:duration-200 ${
                                      isSpotlight
                                        ? "translate-x-0 opacity-100"
                                        : "opacity-0 motion-safe:-translate-x-1"
                                    }`}
                                    strokeWidth={1.5}
                                  />
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>

                      {spotlightCategory && (
                        <Link
                          href={`/categories/${spotlightCategory.slug}`}
                          onClick={() => setCatsOpen(false)}
                          aria-label={`Shop ${spotlightCategory.name}`}
                          className="group/preview flex flex-col overflow-hidden rounded-xl bg-[#F6F4F0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                        >
                          <span className="relative block aspect-[4/5] overflow-hidden bg-gray-200">
                            <Image
                              key={spotlightCategory.slug}
                              src={spotlightCategory.image}
                              alt=""
                              fill
                              sizes="320px"
                              className="lookbook-fade object-cover object-[50%_25%] motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover/preview:scale-[1.03]"
                            />
                          </span>
                          <span className="flex flex-1 flex-col p-5">
                            <span className="flex items-start justify-between gap-3">
                              <span className="font-display text-xl font-semibold leading-6 tracking-[-0.015em] text-primary-950">
                                {spotlightCategory.name}
                              </span>
                              <ArrowRight
                                aria-hidden="true"
                                className="mt-1 size-4 shrink-0 text-primary-500 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover/preview:translate-x-0.5"
                                strokeWidth={1.5}
                              />
                            </span>
                            {spotlightCategory.description && (
                              <span className="mt-2 line-clamp-2 text-sm leading-[1.55] text-gray-600">
                                {spotlightCategory.description}
                              </span>
                            )}
                            {spotlightCategory.subcategories?.length > 0 && (
                              <span className="mt-auto pt-4 text-xs leading-5 text-gray-500">
                                {spotlightCategory.subcategories.slice(0, 3).join(" · ")}
                              </span>
                            )}
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </nav>
          </div>

          {/* Center: Prominent Brand Logo */}
          <BrandLogo
            href="/home"
            imgClassName="h-12 w-auto transition-[height] duration-200 ease-out group-data-[scrolled=true]:h-9 sm:h-[62px] sm:group-data-[scrolled=true]:h-10 lg:h-[66px] lg:group-data-[scrolled=true]:h-11"
          />

          {/* Right Side: Right Nav + Action Icons */}
          <div className="flex items-center justify-end gap-1 sm:gap-1.5 lg:gap-4 xl:gap-6">
            <nav aria-label="Primary right" className="hidden items-center gap-5 lg:flex xl:gap-7">
              {SECONDARY_LINKS.map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`nav-link whitespace-nowrap ${
                      active ? "text-secondary-500" : "text-primary-500 hover:text-accent-800"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>

            <span
              aria-hidden="true"
              className="hidden h-5 w-px bg-gray-300 lg:inline-block"
            />

            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => setSearchOpen((prev) => !prev)}
                aria-label="Search store"
                className="flex size-11 cursor-pointer items-center justify-center rounded-full text-primary-500 transition-colors hover:bg-gray-200 sm:size-10 lg:size-9 xl:size-10"
              >
                <Search className="h-[19px] w-[19px]" strokeWidth={1.8} />
              </button>
              <UserMenuDropdown />
              <Link
                href="/wishlist"
                aria-label="Wishlist"
                className="relative hidden h-10 w-10 items-center justify-center rounded-full text-primary-500 transition-colors hover:bg-gray-200 sm:flex lg:h-9 lg:w-9 xl:h-10 xl:w-10"
              >
                <Heart className="h-[19px] w-[19px]" strokeWidth={1.8} />
                {wishlistIds.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[9px] font-bold text-primary-950 tabular-nums">
                    {wishlistIds.length}
                  </span>
                )}
              </Link>
              <button
                type="button"
                data-cart-target
                onClick={openCart}
                aria-label="Open shopping cart"
                className="press-scale relative flex size-11 cursor-pointer items-center justify-center rounded-full text-primary-500 hover:bg-gray-200 sm:size-10 lg:size-9 xl:size-10"
              >
                <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.8} />
                {bagCount > 0 && (
                  <span
                    key={bagCount}
                    className="badge-pop absolute right-1 top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary-500 px-1 text-[9px] font-bold text-white tabular-nums"
                  >
                    {bagCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Inline Search Drop Bar */}
        {searchOpen && (
          <div className="border-t border-gray-300 bg-gray-100">
            <form
              onSubmit={handleSearchSubmit}
              className="site-container flex items-center gap-3 py-3.5"
            >
              <Search className="h-4 w-4 text-gray-600" />
              <input
                autoFocus
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search jeans, ladies dresses, vintage shirts, kidswear, bags, shoes..."
                className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer bg-primary-500 px-5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white hover:bg-primary-900"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="cursor-pointer p-1.5 text-gray-600 hover:text-gray-900"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </StickyHeader>

      {/* World-Class Slide-In Mobile Navigation Drawer */}
      <div
        className={`fixed inset-0 z-50 lg:hidden ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileOpen}
        aria-label="Navigation menu"
      >
        {/* Smooth Backdrop */}
        <div
          data-state={mobileOpen ? "open" : "closed"}
          className="drawer-backdrop absolute inset-0 bg-[#0D1A3D]/55 backdrop-blur-[2px]"
          onClick={() => setMobileOpen(false)}
        />

        {/* Smooth Left Panel */}
        <aside
          data-state={mobileOpen ? "open" : "closed"}
          className="drawer-panel-left relative z-10 flex h-full w-[min(88vw,360px)] flex-col bg-white shadow-2xl shadow-[#0D1A3D]/25"
        >
          {/* Sticky Drawer Header */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#E5E7EB] px-5">
            <BrandLogo href="/home" imgClassName="h-9 w-auto" />
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              tabIndex={mobileOpen ? 0 : -1}
              className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-gray-100 text-gray-600 transition-colors hover:bg-gray-200 hover:text-[#0D1A3D]"
            >
              <X className="size-4" strokeWidth={2.2} />
            </button>
          </div>

          {/* Scrollable Body */}
          <nav
            aria-label="Mobile navigation"
            className="flex-1 space-y-5 overflow-y-auto px-4 py-4"
          >
            {/* Inline Search */}
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={query}
                tabIndex={mobileOpen ? 0 : -1}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search products, categories…"
                className="h-11 w-full rounded-xl border border-[#E5E7EB] bg-[#F5F6F8] pl-10 pr-4 text-sm text-[#0D1A3D] placeholder:text-gray-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
              />
            </form>

            {/* Account Card (Signed-In) or Auth Buttons (Guest) */}
            {isSignedIn ? (
              <div className="rounded-2xl bg-[#0D1A3D] p-4 text-white shadow-[0_8px_20px_-10px_rgba(13,26,61,0.45)]">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/12 text-xs font-bold text-[#EAD08B] ring-1 ring-white/20">
                    {userInitials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-semibold text-white">
                      {user?.name || "Member"}
                    </p>
                    <p className="truncate text-[11px] text-white/65">
                      {user?.email || roleLabel}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#EAD08B]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#EAD08B] ring-1 ring-[#EAD08B]/30">
                    {roleLabel}
                  </span>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-2 border-t border-white/12 pt-3">
                  <Link
                    href="/dashboard"
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/12 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                  >
                    <LayoutDashboard className="size-3.5 text-[#EAD08B]" />
                    <span>Dashboard</span>
                  </Link>
                  {["wholesale", "premium_wholesale", "wholesale_applicant"].includes(
                    role
                  ) && (
                    <Link
                      href="/wholesale/dashboard"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EAD08B] px-3 text-xs font-bold text-[#0D1A3D] transition-colors hover:bg-[#f0dba0]"
                    >
                      <Handshake className="size-3.5" />
                      <span>Wholesale</span>
                    </Link>
                  )}
                  {(role === "admin" || role === "content_editor") && (
                    <Link
                      href="/admin"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EAD08B] px-3 text-xs font-bold text-[#0D1A3D] transition-colors hover:bg-[#f0dba0]"
                    >
                      <LayoutDashboard className="size-3.5" />
                      <span>{role === "content_editor" ? "Staff" : "Admin"}</span>
                    </Link>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  tabIndex={mobileOpen ? 0 : -1}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center justify-center rounded-xl bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  tabIndex={mobileOpen ? 0 : -1}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center justify-center rounded-xl border border-[#DCE2EE] bg-[#F5F6F8] px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#EEF1F7]"
                >
                  Create Account
                </Link>
              </div>
            )}

            {/* Primary Browse Section */}
            <div>
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">
                Shop
              </p>
              <ul className="space-y-0.5">
                {[
                  { href: "/home", label: "Home", icon: Home },
                  { href: "/shop", label: "Shop All Products", icon: Store },
                ].map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href;
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        tabIndex={mobileOpen ? 0 : -1}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={`relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[14px] transition-colors ${
                          isActive
                            ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                            : "font-medium text-gray-700 hover:bg-gray-50 hover:text-[#0D1A3D]"
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute bottom-2.5 left-0 top-2.5 w-[3px] rounded-full bg-[#C9A24B]"
                          />
                        )}
                        <Icon
                          className={`size-4 shrink-0 ${
                            isActive ? "text-[#0D1A3D]" : "text-gray-400"
                          }`}
                          strokeWidth={1.8}
                        />
                        <span>{label}</span>
                      </Link>
                    </li>
                  );
                })}

                {/* Expandable Visual 2-Column Categories */}
                <li>
                  <button
                    type="button"
                    tabIndex={mobileOpen ? 0 : -1}
                    aria-expanded={mobileCatsOpen}
                    aria-controls={mobileCatsOpen ? "mobile-categories" : undefined}
                    onClick={() => setMobileCatsOpen((prev) => !prev)}
                    className={`flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 text-[14px] transition-colors ${
                      mobileCatsOpen
                        ? "bg-[#F5F6F8] font-semibold text-[#0D1A3D]"
                        : "font-medium text-gray-700 hover:bg-gray-50 hover:text-[#0D1A3D]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <ShoppingBag
                        className={`size-4 shrink-0 ${
                          mobileCatsOpen ? "text-[#0D1A3D]" : "text-gray-400"
                        }`}
                        strokeWidth={1.8}
                      />
                      <span>Categories</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="rounded-full bg-[#EEF1F7] px-2 py-0.5 text-[10px] font-semibold text-[#0D1A3D] tabular-nums">
                        {categories.length}
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className={`size-4 text-gray-400 motion-safe:transition-transform ${
                          mobileCatsOpen ? "rotate-180 text-[#0D1A3D]" : ""
                        }`}
                      />
                    </span>
                  </button>

                  {mobileCatsOpen && (
                    <div
                      id="mobile-categories"
                      className="mt-2 rounded-2xl border border-[#E5E7EB] bg-[#F5F6F8] p-2"
                    >
                      <ul className="grid grid-cols-2 gap-1.5">
                        {categories.map((cat) => {
                          const catActive = pathname === `/categories/${cat.slug}`;
                          return (
                            <li key={cat.id}>
                              <Link
                                href={`/categories/${cat.slug}`}
                                tabIndex={mobileOpen ? 0 : -1}
                                onClick={() => setMobileOpen(false)}
                                aria-current={catActive ? "page" : undefined}
                                className={`flex items-center gap-2 rounded-xl border p-1.5 transition-colors ${
                                  catActive
                                    ? "border-[#0D1A3D]/30 bg-white text-[#0D1A3D]"
                                    : "border-transparent bg-white/85 text-gray-800 hover:border-[#DCE2EE] hover:bg-white"
                                }`}
                              >
                                <span className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-gray-200">
                                  <Image
                                    src={cat.image}
                                    alt=""
                                    fill
                                    sizes="36px"
                                    className="object-cover object-[50%_20%]"
                                  />
                                </span>
                                <span className="line-clamp-2 min-w-0 text-[11.5px] font-semibold leading-tight">
                                  {cat.name}
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                      <Link
                        href="/shop"
                        tabIndex={mobileOpen ? 0 : -1}
                        onClick={() => setMobileOpen(false)}
                        className="mt-2 flex items-center justify-center gap-1 rounded-xl bg-white py-2 text-xs font-semibold text-[#0D1A3D] ring-1 ring-[#E5E7EB]"
                      >
                        <span>View all products</span>
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  )}
                </li>

                <li>
                  <Link
                    href="/wishlist"
                    tabIndex={mobileOpen ? 0 : -1}
                    aria-current={pathname === "/wishlist" ? "page" : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={`relative flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 text-[14px] transition-colors ${
                      pathname === "/wishlist"
                        ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                        : "font-medium text-gray-700 hover:bg-gray-50 hover:text-[#0D1A3D]"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Heart className="size-4 shrink-0 text-gray-400" strokeWidth={1.8} />
                      <span>Wishlist</span>
                    </span>
                    {wishlistIds.length > 0 && (
                      <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10.5px] font-semibold text-rose-600 tabular-nums ring-1 ring-rose-200/70">
                        {wishlistIds.length}
                      </span>
                    )}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Wholesale & Support Section */}
            <div className="border-t border-gray-100 pt-4">
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400">
                Wholesale &amp; Care
              </p>
              <ul className="space-y-0.5">
                {[
                  { href: "/distributor/apply", label: "Become a Distributor", icon: Handshake },
                  { href: "/shipping", label: "Shipping & Delivery", icon: Truck },
                  { href: "/policies/returns", label: "Returns & Claims", icon: FileText },
                  { href: "/faq", label: "FAQ", icon: HelpCircle },
                  { href: "/about", label: "About Us", icon: Info },
                  { href: "/contact", label: "Contact Us", icon: Phone },
                ].map(({ href, label, icon: Icon }) => {
                  const isActive = pathname === href;
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        tabIndex={mobileOpen ? 0 : -1}
                        aria-current={isActive ? "page" : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={`relative flex min-h-10.5 items-center gap-3 rounded-xl px-3 text-[13.5px] transition-colors ${
                          isActive
                            ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                            : "font-medium text-gray-600 hover:bg-gray-50 hover:text-[#0D1A3D]"
                        }`}
                      >
                        <Icon
                          className={`size-4 shrink-0 ${
                            isActive ? "text-[#0D1A3D]" : "text-gray-400"
                          }`}
                          strokeWidth={1.75}
                        />
                        <span>{label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Local Dev Only Role Switcher */}
            {process.env.NODE_ENV !== "production" && (
              <div className="border-t border-dashed border-gray-200 pt-4">
                <label
                  htmlFor="mobile-role"
                  className="block px-1 text-[10px] font-bold uppercase tracking-[0.14em] text-gray-400"
                >
                  Dev Role Preview
                </label>
                <select
                  id="mobile-role"
                  tabIndex={mobileOpen ? 0 : -1}
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  className="mt-1.5 h-9 w-full rounded-xl border border-gray-200 bg-[#F5F6F8] px-3 text-xs font-semibold text-[#0D1A3D]"
                >
                  {CUSTOMER_ROLES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </nav>

          {/* Anchored Safe-Area Footer */}
          <div className="shrink-0 space-y-2.5 border-t border-[#E5E7EB] bg-[#FAFBFD] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5">
            <a
              href={STORE_INFO.whatsapp}
              target="_blank"
              rel="noreferrer"
              tabIndex={mobileOpen ? 0 : -1}
              onClick={() => setMobileOpen(false)}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#EBFBF1] px-4 text-xs font-bold text-[#126B36] ring-1 ring-[#25D366]/30 transition-colors hover:bg-[#DCFCE7]"
            >
              <WhatsAppIcon className="size-4" />
              <span>Chat on WhatsApp</span>
            </a>

            <div className="flex items-center justify-between px-1 text-[11px] text-gray-500">
              <span>Park delivery: Tue &amp; Fri only</span>
              {isSignedIn && (
                <button
                  type="button"
                  tabIndex={mobileOpen ? 0 : -1}
                  onClick={handleMobileLogout}
                  className="inline-flex cursor-pointer items-center gap-1 font-semibold text-rose-600 hover:underline underline-offset-4"
                >
                  <LogOut className="size-3.5" />
                  <span>Sign out</span>
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      <CartDrawer />
    </>
  );
}
