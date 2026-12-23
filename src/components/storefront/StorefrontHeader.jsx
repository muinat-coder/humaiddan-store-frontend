"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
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
import { CUSTOMER_ROLES } from "@/lib/constants";
import { CartDrawer } from "./CartDrawer";

const NAV_LINKS = [
  { href: "/categories/women", label: "Women" },
  { href: "/categories/men", label: "Men" },
  { href: "/categories/kids", label: "Kids" },
  { href: "/categories/accessories", label: "Accessories" },
];

export function StorefrontHeader() {
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");

  const items = useCartStore((state) => state.items);
  const openCart = useCartStore((state) => state.openCart);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);
  const setRole = useSessionStore((state) => state.setRole);

  const bagCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const activeRole = CUSTOMER_ROLES.find((r) => r.id === role);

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

  return (
    <>
      {/* Calm Utility Announcement Bar */}
      <div className="bg-primary-900 text-white">
        <div className="site-container flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5 text-xs font-medium sm:min-h-[38px] sm:text-[10px] sm:tracking-[0.12em] sm:uppercase">
          <p className="text-white/88 sm:hidden">Nationwide delivery · Wholesale &amp; distributors</p>
          <p className="hidden text-white/88 sm:block">
            Nationwide delivery across Nigeria · Wholesale &amp; distributors
          </p>
          <div className="flex items-center gap-3 text-white/75">
            <Link
              href="/about"
              className="hidden transition-colors hover:text-accent-300 md:inline"
            >
              Our Story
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
              className="hidden h-6 rounded-full border border-accent-500/30 bg-white/10 px-2.5 text-[10px] font-semibold uppercase leading-none tracking-[0.06em] text-accent-300 whitespace-nowrap focus:outline-none sm:inline-block cursor-pointer"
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

      {/* Main Sticky Header with Prominent Brand Logo (shrinks smoothly on scroll) */}
      <StickyHeader>
        <div className="site-container grid h-[72px] grid-cols-[1fr_auto_1fr] items-center gap-3 transition-[height] duration-200 ease-out group-data-[scrolled=true]:h-[56px] sm:h-[88px] sm:gap-4 sm:group-data-[scrolled=true]:h-[60px] lg:gap-8">
          <div className="flex items-center">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="flex size-11 items-center justify-center text-primary-500 sm:size-10 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="nav-link text-primary-500 hover:text-accent-800"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <BrandLogo
            href="/home"
            imgClassName="h-12 w-auto transition-[height] duration-200 ease-out group-data-[scrolled=true]:h-9 sm:h-[62px] sm:group-data-[scrolled=true]:h-10 lg:h-[66px] lg:group-data-[scrolled=true]:h-11"
            priority
          />

          <div className="flex items-center justify-end gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen((prev) => !prev)}
              aria-label="Search store"
              className="flex size-11 items-center justify-center rounded-full text-primary-500 transition-colors hover:bg-gray-200 sm:size-10 cursor-pointer"
            >
              <Search className="h-[19px] w-[19px]" strokeWidth={1.8} />
            </button>
            <Link
              href="/account"
              aria-label={`Account (${activeRole?.shortLabel || "Guest"})`}
              className="hidden h-10 w-10 items-center justify-center rounded-full text-primary-500 transition-colors hover:bg-gray-200 sm:flex"
            >
              <User className="h-[19px] w-[19px]" strokeWidth={1.8} />
            </Link>
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full text-primary-500 transition-colors hover:bg-gray-200 sm:flex"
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
              className="press-scale relative flex size-11 items-center justify-center rounded-full text-primary-500 hover:bg-gray-200 sm:size-10 cursor-pointer"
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
                placeholder="Search dresses, kids' sets, loafers, bags, scarves..."
                className="min-w-0 flex-1 bg-transparent text-sm text-gray-900 placeholder:text-gray-600 focus:outline-none"
              />
              <button
                type="submit"
                className="bg-primary-500 px-5 py-2 text-[10px] font-bold uppercase tracking-[0.14em] text-white hover:bg-primary-900 cursor-pointer"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-1.5 text-gray-600 hover:text-gray-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </form>
          </div>
        )}
      </StickyHeader>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="absolute inset-0 bg-primary-900/55 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-[min(86vw,340px)] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-300 px-5 py-4">
              <BrandLogo href="/home" imgClassName="h-11 w-auto" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-5 py-6">
              <ul className="space-y-4">
                <li>
                  <Link
                    href="/shop"
                    onClick={() => setMobileOpen(false)}
                    className="block font-display text-lg font-bold uppercase tracking-[-0.01em] text-primary-500"
                  >
                    Shop All
                  </Link>
                </li>
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="block font-display text-lg font-bold uppercase tracking-[-0.01em] text-primary-500"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
                <li className="border-t border-gray-300 pt-4">
                  <Link
                    href="/categories/shoes"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-medium text-gray-900"
                  >
                    Shoes &amp; Footwear
                  </Link>
                </li>
                <li>
                  <Link
                    href="/categories/bags"
                    onClick={() => setMobileOpen(false)}
                    className="block text-sm font-medium text-gray-900"
                  >
                    Bags &amp; Purses
                  </Link>
                </li>
                <li>
                  <Link
                    href="/wholesale"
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
                <label htmlFor="mobile-role" className="block text-[10px] font-bold uppercase tracking-[0.14em] text-gray-600">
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
