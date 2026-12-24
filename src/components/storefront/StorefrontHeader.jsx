"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Heart,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { StickyHeader } from "@/components/shared/StickyHeader";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useSessionStore } from "@/store/useSessionStore";
import { catalogService } from "@/services";
import { CUSTOMER_ROLES } from "@/lib/constants";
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

export function StorefrontHeader() {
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

  const categories = catalogService.getCategories();
  const spotlightCategory =
    categories.find((cat) => cat.slug === hoveredCatSlug) ||
    categories.find((cat) => cat.slug === "ladies-dresses") ||
    categories[0];
  const items = useCartStore((state) => state.items);
  const openCart = useCartStore((state) => state.openCart);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);
  const setRole = useSessionStore((state) => state.setRole);

  const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const activeRole = CUSTOMER_ROLES.find((r) => r.id === role);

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
                            <span>View all bundles</span>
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
            priority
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
              <Link
                href="/account"
                aria-label={`Account (${activeRole?.shortLabel || "Guest"})`}
                className="hidden h-10 w-10 items-center justify-center rounded-full text-primary-500 transition-colors hover:bg-gray-200 sm:flex lg:h-9 lg:w-9 xl:h-10 xl:w-10"
              >
                <User className="h-[19px] w-[19px]" strokeWidth={1.8} />
              </Link>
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
                placeholder="Search jeans, ladies dresses, vintage shirts, kids bundles, shoes..."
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

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="absolute inset-0 bg-primary-900/55 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[min(86vw,340px)] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-300 px-5 py-4">
              <BrandLogo href="/home" imgClassName="h-10 w-auto" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-gray-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-5 py-6">
              <ul className="space-y-4">
                <li>
                  <Link
                    href="/home"
                    onClick={() => setMobileOpen(false)}
                    className="block font-display text-lg font-bold uppercase tracking-[-0.01em] text-primary-500"
                  >
                    Home
                  </Link>
                </li>
                <li>
                  <Link
                    href="/shop"
                    onClick={() => setMobileOpen(false)}
                    className="block font-display text-lg font-bold uppercase tracking-[-0.01em] text-primary-500"
                  >
                    Shop All
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    aria-expanded={mobileCatsOpen}
                    aria-controls={mobileCatsOpen ? "mobile-categories" : undefined}
                    onClick={() => setMobileCatsOpen((prev) => !prev)}
                    className="flex w-full cursor-pointer items-center justify-between font-display text-lg font-bold uppercase tracking-[-0.01em] text-primary-500"
                  >
                    <span>Categories</span>
                    <ChevronDown
                      aria-hidden="true"
                      className={`size-5 motion-safe:transition-transform ${
                        mobileCatsOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {mobileCatsOpen && (
                    <ul id="mobile-categories" className="mt-4 divide-y divide-gray-200 rounded-2xl bg-[#F6F4F0] px-2 py-1">
                      {categories.map((cat) => (
                        <li key={cat.id}>
                          <Link
                            href={`/categories/${cat.slug}`}
                            onClick={() => setMobileOpen(false)}
                            aria-current={pathname === `/categories/${cat.slug}` ? "page" : undefined}
                            className="group/item flex min-h-[4.5rem] items-center gap-3 rounded-xl px-2 py-2 transition-colors duration-200 hover:bg-white active:bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500"
                          >
                            <CategoryThumbnail category={cat} />
                            <span className="min-w-0 flex-1 text-[15px] font-medium leading-5 text-gray-900">{cat.name}</span>
                            <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-gray-400 transition-colors group-hover/item:text-primary-500" strokeWidth={1.5} />
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
                <li>
                  <Link
                    href="/about"
                    onClick={() => setMobileOpen(false)}
                    className="block font-display text-lg font-bold uppercase tracking-[-0.01em] text-primary-500"
                  >
                    About Us
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    onClick={() => setMobileOpen(false)}
                    className="block font-display text-lg font-bold uppercase tracking-[-0.01em] text-primary-500"
                  >
                    Contact
                  </Link>
                </li>

                <li className="border-t border-gray-300 pt-4">
                  <Link
                    href="/shipping"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-semibold text-primary-500"
                  >
                    Shipping &amp; Delivery
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contact"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-semibold text-accent-800"
                  >
                    Wholesale Enquiries
                  </Link>
                </li>
                <li className="border-t border-gray-300 pt-4">
                  <Link
                    href="/account"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-semibold text-primary-500"
                  >
                    My Account
                  </Link>
                </li>
                <li>
                  <Link
                    href="/wishlist"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-semibold text-primary-500"
                  >
                    Wishlist ({wishlistIds.length})
                  </Link>
                </li>
                <li>
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-semibold text-gray-600"
                  >
                    Admin Dashboard
                  </Link>
                </li>
              </ul>
              <div className="mt-8 border-t border-gray-300 pt-5">
                <label
                  htmlFor="mobile-role"
                  className="block text-[10px] font-bold uppercase tracking-[0.14em] text-gray-600"
                >
                  Preview Customer Role
                </label>
                <select
                  id="mobile-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value)}
                  className="mt-2 h-10 w-full border border-gray-300 bg-gray-100 px-3 text-xs font-semibold text-primary-500"
                >
                  {CUSTOMER_ROLES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
            </nav>
          </aside>
        </div>
      )}

      <CartDrawer />
    </>
  );
}
