"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronRight,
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
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { CartDrawer } from "./CartDrawer";
import { GlobalSearchAutocomplete } from "./GlobalSearchAutocomplete";

const PRIMARY_LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop All" },
];

const SECONDARY_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

function CategoryThumbnail({ category }) {
  return (
    <span className="relative h-12 w-10 shrink-0 overflow-hidden rounded-md bg-[#EDE8E0]">
      {category.image && (
        <Image src={getCloudinaryUrl(category.image, "thumb")} alt={category.name || "Category thumbnail"} width={40} height={48} className="size-full object-cover object-[50%_25%]" />
      )}
    </span>
  );
}

function DesktopCategoryPanel({ categories, pathname, onClose }) {
  const [previewSlug, setPreviewSlug] = useState(null);
  const preview =
    categories.find((category) => category.slug === previewSlug) ||
    categories.find((category) => pathname === `/categories/${category.slug}`) ||
    categories.find((category) => category.slug === "ladies-dresses") ||
    categories[0];

  return (
    <div
      id="desktop-categories"
      className="absolute left-0 top-full z-40 w-[min(52rem,calc(100vw-16rem))] pt-3"
    >
      <div className="fade-up-soft grid max-h-[calc(100dvh-9rem)] grid-cols-[minmax(0,1fr)_minmax(14rem,35%)] overflow-y-auto rounded-2xl border border-[#E8E2D9] bg-[#FDFBF8] p-3 shadow-[0_24px_56px_-24px_rgba(27,24,21,0.32)]">
        <div className="flex min-w-0 flex-col px-3 py-3 xl:px-5">
          <div className="mb-3 border-b border-[#E8E2D9] pb-3">
            <p className="font-display text-2xl font-semibold tracking-tight text-primary-950">Shop by category</p>
            <p className="mt-1 text-xs text-gray-600">{categories.length} wholesale collections</p>
          </div>
          <ul className="grid grid-cols-2 gap-1">
            {categories.map((category) => {
              const href = `/categories/${category.slug}`;
              const isPreviewed = preview?.slug === category.slug;
              return (
                <li key={category.id || category.slug} className="min-w-0">
                  <Link
                    href={href}
                    onClick={onClose}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") setPreviewSlug(category.slug);
                    }}
                    onFocus={() => setPreviewSlug(category.slug)}
                    aria-current={pathname === href ? "page" : undefined}
                    className={`flex h-full items-center gap-2 rounded-lg border-l-2 px-2 py-1 text-sm font-medium leading-snug text-primary-950 transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 ${
                      isPreviewed ? "border-accent-500 bg-[#F1EBE1]" : "border-transparent hover:bg-[#F6F1EA]"
                    }`}
                  >
                    <CategoryThumbnail category={category} />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{category.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          <Link
            href="/shop"
            onClick={onClose}
            className="mt-3 flex min-h-11 items-center justify-between gap-2 border-t border-[#E8E2D9] px-2 text-sm font-medium text-primary-950 transition-colors hover:text-secondary-500"
          >
            View all products
            <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
          </Link>
        </div>
        {preview && (
          <Link
            href={`/categories/${preview.slug}`}
            onClick={onClose}
            aria-label={`Shop ${preview.name}`}
            className="group/preview flex min-w-0 flex-col overflow-hidden rounded-xl border border-[#E8E2D9] bg-white focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            <div className="relative min-h-44 flex-1 overflow-hidden bg-[#EDE8E0]">
              {preview.image && (
                <Image
                  key={preview.slug}
                  src={getCloudinaryUrl(preview.image, "card")}
                  alt={`${preview.name || "Collection"} preview`}
                  width={288}
                  height={360}
                  className="lookbook-fade size-full object-cover object-[50%_30%]"
                />
              )}
            </div>
            <div className="border-t border-[#E8E2D9] p-4">
              <p className="text-xs font-medium text-gray-600">Collection preview</p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="font-display text-lg font-semibold leading-snug text-primary-950 [overflow-wrap:anywhere]">{preview.name}</p>
                <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-primary-950 motion-safe:transition-transform motion-safe:group-hover/preview:translate-x-0.5" strokeWidth={1.5} />
              </div>
            </div>
          </Link>
        )}
      </div>
    </div>
  );
}

function TouchCategoryGallery({ categories, pathname, headingRef, onClose }) {
  return (
    <>
      <nav
        aria-label="Collections"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#FDFBF8] px-4 py-5 sm:px-6 sm:py-6"
      >
        <p
          id="touch-category-heading"
          ref={headingRef}
          tabIndex={-1}
          className="font-display text-[1.75rem] font-semibold leading-tight tracking-tight text-primary-950 sm:text-4xl"
        >
          Shop by category
        </p>
        <p className="mt-1 flex items-center gap-2 text-sm text-gray-600">
          <span aria-hidden="true" className="h-px w-4 bg-accent-500" />
          {categories.length} wholesale {categories.length === 1 ? "collection" : "collections"}
        </p>

        <ul className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:grid-cols-3 sm:gap-4">
          {categories.map((category) => {
            const href = `/categories/${category.slug}`;
            const isCurrent = pathname === href;
            return (
              <li key={category.id || category.slug} className="min-w-0">
                <Link
                  href={href}
                  onClick={onClose}
                  aria-current={isCurrent ? "page" : undefined}
                  className={`flex h-full flex-col overflow-hidden rounded-xl border bg-white text-primary-950 transition-colors hover:bg-[#F6F1EA] active:bg-[#F1EBE1] focus-visible:outline-2 focus-visible:-outline-offset-2 ${
                    isCurrent ? "border-accent-600" : "border-[#E8E2D9]"
                  }`}
                >
                  <span className="relative aspect-[6/5] overflow-hidden bg-[#EDE8E0]">
                    {category.image && (
                      <Image
                        src={getCloudinaryUrl(category.image, "card")}
                        alt={`${category.name || "Wholesale"} collection`}
                        fill
                        sizes="(min-width: 392px) 160px, 42vw"
                        className="object-cover object-[50%_25%]"
                      />
                    )}
                  </span>
                  <span className="flex flex-1 items-center px-3 py-2 text-sm font-medium leading-snug [overflow-wrap:anywhere]">
                    {category.name}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-[#E8E2D9] bg-[#FDFBF8] px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        <Link
          href="/shop"
          onClick={onClose}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary-900 px-4 text-sm font-medium text-white transition-colors hover:bg-primary-950"
        >
          View all products
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
        </Link>
      </div>
    </>
  );
}

export function StorefrontHeader({ categories = [] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileView, setMobileView] = useState("menu");
  const [catsOpen, setCatsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isDesktopViewport, setIsDesktopViewport] = useState(true);
  const [query, setQuery] = useState("");
  const dropdownRef = useRef(null);
  const categoriesButtonRef = useRef(null);
  const closeTimeoutRef = useRef(null);
  const drawerOpenerRef = useRef(null);
  const drawerCloseRef = useRef(null);
  const drawerCategoriesRef = useRef(null);
  const galleryHeadingRef = useRef(null);
  const returningToMenuRef = useRef(false);
  const showTouchCategories = mobileView !== "menu";
  const desktopCategoriesOpen = catsOpen || (mobileOpen && mobileView === "categories-direct");

  const items = useCartStore((state) => state.items);
  const openCart = useCartStore((state) => state.openCart);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);
  const user = useSessionStore((state) => state.user);
  const setRole = useSessionStore((state) => state.setRole);
  const logout = useSessionStore((state) => state.logout);

  const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const isSignedIn = role !== "guest" && Boolean(user?.email || user?.name);
  const activeRole = CUSTOMER_ROLES.find((r) => r.id === role);
  const roleLabel =
    role === "admin"
      ? "Admin"
      : role === "staff"
        ? "Content Staff"
        : activeRole?.shortLabel || "Buyer";
  const userInitials = (() => {
    const parts = String(user?.name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "U";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  })();

  // Track lg breakpoint so only one search instance mounts (prevents duplicate API calls & focus fights).
  useEffect(() => {
    const mq = window.matchMedia?.("(min-width: 1024px)");
    if (!mq) return;
    setIsDesktopViewport(mq.matches);
    const handler = (event) => setIsDesktopViewport(event.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  // Lock body scroll while mobile/tablet drawer or search overlay is open.
  useEffect(() => {
    const isSmallScreenSearch = searchOpen && !isDesktopViewport;
    if (!mobileOpen && !isSmallScreenSearch) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onEscape(event) {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setSearchOpen(false);
      }
    }
    window.addEventListener("keydown", onEscape);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onEscape);
    };
  }, [mobileOpen, searchOpen, isDesktopViewport]);

  useEffect(() => {
    if (!mobileOpen) {
      drawerOpenerRef.current?.focus({ preventScroll: true });
      drawerOpenerRef.current = null;
      return;
    }

    const target = showTouchCategories
      ? galleryHeadingRef
      : returningToMenuRef.current
        ? drawerCategoriesRef
        : drawerCloseRef;
    returningToMenuRef.current = false;
    target.current?.focus();
  }, [mobileOpen, showTouchCategories]);

  function openMobileDrawer(opener, view = "menu") {
    drawerOpenerRef.current = opener;
    setMobileView(view);
    setMobileOpen(true);
  }

  function returnToMobileMenu() {
    returningToMenuRef.current = true;
    setMobileView("menu");
  }

  function containCategoryFocus(event) {
    if (event.key !== "Tab" || !showTouchCategories || !mobileOpen) return;
    const controls = Array.from(event.currentTarget.querySelectorAll("button, a[href]")).filter(
      (element) => element.tabIndex >= 0 && !element.disabled && element.getClientRects().length
    );
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey ? event.target === first : event.target === last) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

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
    function onOpenSearch() {
      setMobileOpen(false);
      setCatsOpen(false);
      setSearchOpen(true);
    }
    function onOrientationChange() {
      setMobileOpen(false);
      setCatsOpen(false);
      setSearchOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("hmd:open-search", onOpenSearch);
    window.addEventListener("hmd:orientation-change", onOrientationChange);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("hmd:open-search", onOpenSearch);
      window.removeEventListener("hmd:orientation-change", onOrientationChange);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    setCatsOpen(false);
    setMobileOpen(false);
    setSearchOpen(false);
  }, [pathname]);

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
      <div data-pos-topbar className="bg-primary-900 text-white">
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
            {isSignedIn ? (
              role === "admin" || role === "staff" ? (
                <Link
                  href="/admin"
                  className="transition-colors hover:text-accent-300"
                >
                  {role === "staff" ? "Staff" : "Admin"}
                </Link>
              ) : (
                <Link
                  href="/dashboard"
                  className="transition-colors hover:text-accent-300"
                >
                  Account
                </Link>
              )
            ) : (
              <Link
                href="/login"
                className="transition-colors hover:text-accent-300"
              >
                Sign in
              </Link>
            )}
            {process.env.NODE_ENV !== "production" && (
              <>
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
                  {role === "admin" && (
                    <option value="admin" className="text-gray-900">
                      Admin
                    </option>
                  )}
                </select>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Sticky Header with Prominent Centered Brand Logo (shrinks smoothly on scroll) */}
      <StickyHeader>
        <div data-pos-header-row className="site-container grid h-[72px] grid-cols-[1fr_auto_1fr] items-center gap-3 transition-[height] duration-200 ease-out group-data-[scrolled=true]:h-[56px] sm:h-[88px] sm:gap-4 sm:group-data-[scrolled=true]:h-[60px] lg:gap-8">
          {/* Left Side: Mobile menu toggle + Left Nav */}
          <div className="flex items-center">
            <button
              type="button"
              onClick={(event) => openMobileDrawer(event.currentTarget)}
              aria-label="Open menu"
              aria-haspopup="dialog"
              aria-expanded={mobileOpen}
              aria-controls="storefront-navigation-drawer"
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
                  if (event.pointerType === "mouse" && !window.matchMedia("(pointer: coarse)").matches) {
                    openDropdown();
                  }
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
                  aria-expanded={desktopCategoriesOpen}
                  aria-controls={catsOpen ? "desktop-categories" : desktopCategoriesOpen ? "storefront-navigation-drawer" : undefined}
                  onClick={(event) => {
                    if (window.matchMedia("(pointer: coarse)").matches) {
                      setCatsOpen(false);
                      openMobileDrawer(event.currentTarget, "categories-direct");
                    } else {
                      setCatsOpen((prev) => !prev);
                    }
                  }}
                  className={`nav-link inline-flex cursor-pointer items-center gap-1 whitespace-nowrap ${
                    isCategoryRoute || desktopCategoriesOpen
                      ? "text-secondary-500"
                      : "text-primary-500 hover:text-accent-800"
                  }`}
                >
                  <span>Categories</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={`size-3.5 motion-safe:transition-transform duration-200 ${
                      desktopCategoriesOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                {catsOpen && (
                  <DesktopCategoryPanel categories={categories} pathname={pathname} onClose={() => setCatsOpen(false)} />
                )}
              </div>
            </nav>
          </div>

          {/* Center: Prominent Brand Logo */}
          <BrandLogo
            href="/"
            imgClassName="pos-header-logo h-12 w-auto transition-[height] duration-200 ease-out group-data-[scrolled=true]:h-9 sm:h-[62px] sm:group-data-[scrolled=true]:h-10 lg:h-[66px] lg:group-data-[scrolled=true]:h-11"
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
                aria-expanded={searchOpen}
                className="flex size-11 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full text-primary-500 transition-colors active:bg-gray-200 hover:bg-gray-200 sm:size-10 lg:size-9 xl:size-10"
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
                <span className="sr-only">Wishlist</span>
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

        {/* Desktop Inline Search Autocomplete Drop Bar */}
        {searchOpen && isDesktopViewport && (
          <div className="border-t border-gray-300 bg-gray-100">
            <GlobalSearchAutocomplete
              variant="desktop"
              autoFocus
              categories={categories}
              value={query}
              onChange={setQuery}
              onClose={() => setSearchOpen(false)}
            />
          </div>
        )}
      </StickyHeader>

      {/* Mobile & Tablet Full-Height Search Overlay */}
      {searchOpen && !isDesktopViewport && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search store"
          className="fixed inset-0 z-50 bg-white"
        >
          <GlobalSearchAutocomplete
            variant="overlay"
            autoFocus
            categories={categories}
            value={query}
            onChange={setQuery}
            onClose={() => setSearchOpen(false)}
          />
        </div>
      )}

      {/* Touch navigation drawer */}
      <div
        id="storefront-navigation-drawer"
        className={`fixed inset-0 z-50 ${
          mobileOpen ? "pointer-events-auto" : "pointer-events-none"
        }`}
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileOpen}
        inert={!mobileOpen}
        aria-label={showTouchCategories ? undefined : "Navigation menu"}
        aria-labelledby={showTouchCategories ? "touch-category-heading" : undefined}
        onKeyDown={containCategoryFocus}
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
          className={`drawer-panel-left relative z-10 flex h-[100dvh] flex-col bg-white ${
            showTouchCategories ? "w-[min(92vw,360px)] sm:w-[min(88vw,560px)]" : "w-[min(88vw,360px)]"
          } ${mobileOpen ? "shadow-2xl shadow-[#0D1A3D]/25" : ""}`}
        >
          {/* Sticky Drawer Header */}
          <div
            className={`flex shrink-0 items-center justify-between border-b pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] ${
              showTouchCategories ? "border-[#E8E2D9] bg-[#FDFBF8] px-4 sm:px-6" : "border-[#E5E7EB] px-5"
            }`}
          >
            {mobileView === "categories" ? (
              <button
                type="button"
                onClick={returnToMobileMenu}
                className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg pr-3 text-sm font-medium text-primary-950 transition-colors hover:text-secondary-500"
              >
                <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.5} />
                Back to menu
              </button>
            ) : (
              <BrandLogo href={showTouchCategories ? null : "/"} imgClassName="h-9 w-auto" />
            )}
            <button
              ref={drawerCloseRef}
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label={showTouchCategories ? "Close categories" : "Close menu"}
              tabIndex={mobileOpen ? 0 : -1}
              className={`flex cursor-pointer items-center justify-center text-gray-600 transition-colors hover:bg-gray-200 hover:text-primary-950 ${
                showTouchCategories ? "size-11 rounded-lg bg-[#F1EBE1]" : "size-9 rounded-full bg-gray-100"
              }`}
            >
              <X className="size-4" strokeWidth={2.2} />
            </button>
          </div>

          {showTouchCategories && (
            <TouchCategoryGallery
              categories={categories}
              pathname={pathname}
              headingRef={galleryHeadingRef}
              onClose={() => setMobileOpen(false)}
            />
          )}

          {/* Scrollable Body */}
          <nav
            aria-label="Mobile navigation"
            hidden={showTouchCategories}
            className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4"
          >
            {/* Inline Search Autocomplete */}
            <GlobalSearchAutocomplete
              variant="mobile"
              tabIndex={mobileOpen ? 0 : -1}
              categories={categories}
              value={query}
              onChange={setQuery}
              onClose={() => setMobileOpen(false)}
            />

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
                  {role === "admin" || role === "staff" ? (
                    <Link
                      href="/admin"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EAD08B] px-3 text-xs font-bold text-[#0D1A3D] transition-colors hover:bg-[#f0dba0]"
                    >
                      <LayoutDashboard className="size-3.5" />
                      <span>{role === "staff" ? "Staff Dashboard" : "Admin Dashboard"}</span>
                    </Link>
                  ) : (
                    <Link
                      href="/dashboard"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-white/12 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                    >
                      <LayoutDashboard className="size-3.5 text-[#EAD08B]" />
                      <span>Dashboard</span>
                    </Link>
                  )}
                  {["wholesale", "premium_wholesale"].includes(role) && (
                    <Link
                      href="/dashboard/quick-order"
                      tabIndex={mobileOpen ? 0 : -1}
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#EAD08B] px-3 text-xs font-bold text-[#0D1A3D] transition-colors hover:bg-[#f0dba0]"
                    >
                      <Handshake className="size-3.5" />
                      <span>Quick order</span>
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
                  { href: "/", label: "Home", icon: Home },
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

                <li>
                  <button
                    ref={drawerCategoriesRef}
                    type="button"
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={() => setMobileView("categories")}
                    className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-sm font-medium text-primary-950 transition-colors hover:bg-[#F6F1EA] active:bg-[#F1EBE1]"
                  >
                    <span className="flex items-center gap-3">
                      <ShoppingBag aria-hidden="true" className="size-4 shrink-0 text-gray-500" strokeWidth={1.5} />
                      <span>Categories</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="text-xs font-medium tabular-nums text-gray-600">
                        {categories.length}
                      </span>
                      <ChevronRight aria-hidden="true" className="size-4 text-gray-500" strokeWidth={1.5} />
                    </span>
                  </button>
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
          <div hidden={showTouchCategories} className="shrink-0 space-y-2.5 border-t border-[#E5E7EB] bg-[#FAFBFD] px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3.5">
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
