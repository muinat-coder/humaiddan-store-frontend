"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { STORE_INFO } from "@/lib/constants";

export function StorefrontFooter({ isComingSoon = false }) {
  return (
    <footer className="bg-primary-950 text-white">
      <div className="site-container py-16 md:py-20">
        {/* Clean Brand & Actions Row */}
        <div className="flex flex-col justify-between gap-8 border-b border-white/12 pb-12 lg:flex-row lg:items-end">
          <div className="max-w-md">
            <BrandLogo
              href={isComingSoon ? "#top" : "/home"}
              className="rounded-lg bg-white px-5 py-3"
              imgClassName="h-11 w-auto sm:h-12"
            />
            <p className="mt-5 text-sm leading-relaxed text-white/75">
              {STORE_INFO.tagline}. Quality clothing, shoes, bags, and accessories
              for kids, women, men, distributors, and wholesale buyers across Nigeria.
            </p>
          </div>

          {isComingSoon ? (
            <div className="flex flex-wrap gap-3">
              <a
                href="#connect"
                className="inline-flex min-h-[46px] items-center gap-2 bg-white px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500 transition-colors hover:bg-primary-50"
              >
                <span>Contact Us</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#top"
                className="inline-flex min-h-[46px] items-center border border-white/25 px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:border-white hover:bg-white hover:text-primary-500"
              >
                Back to Top
              </a>
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="inline-flex min-h-[46px] items-center gap-2 bg-white px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500 transition-colors hover:bg-primary-50"
              >
                <span>Shop Collection</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/wholesale"
                className="inline-flex min-h-[46px] items-center border border-white/25 px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:border-white hover:bg-white hover:text-primary-500"
              >
                Wholesale Portal
              </Link>
            </div>
          )}
        </div>

        {/* Navigation Columns */}
        {isComingSoon ? (
          <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-3 lg:gap-12">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
                Departments
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-white/82">
                <li>Kids&apos; Wear</li>
                <li>Women&apos;s Wear</li>
                <li>Men&apos;s Wear</li>
                <li>Shoes &amp; Footwear</li>
                <li>Bags &amp; Accessories</li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
                On This Page
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-white/82">
                <li>
                  <a href="#collections" className="transition-colors hover:text-white">
                    What We Stock
                  </a>
                </li>
                <li>
                  <a href="#bulk" className="transition-colors hover:text-white">
                    Bulk Orders
                  </a>
                </li>
                <li>
                  <a href="#connect" className="transition-colors hover:text-white">
                    Social Media &amp; Phone
                  </a>
                </li>
                <li>
                  <a href="#connect" className="transition-colors hover:text-white">
                    Bank Account Details
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
                Connect
              </h3>
              <div className="mt-5 space-y-2 text-sm text-white/82">
                {STORE_INFO.phones.map((entry) => (
                  <p key={entry.number} className="tabular-nums">
                    <a
                      href={`tel:${entry.number.replace(/\s+/g, "")}`}
                      className="transition-colors hover:text-white"
                    >
                      {entry.number}
                    </a>
                  </p>
                ))}
                <p className="break-all pt-1">{STORE_INFO.email}</p>
                <p className="text-white/60">{STORE_INFO.hours}</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {STORE_INFO.socials.map((item) => (
                  <a
                    key={item.platform}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center border border-white/20 px-3 text-[11px] font-medium text-white/88 transition-colors hover:border-white hover:bg-white hover:text-primary-500"
                  >
                    {item.platform}
                  </a>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
                Departments
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-white/82">
                <li>
                  <Link href="/categories/kids" className="transition-colors hover:text-white">
                    Kids&apos; Wear
                  </Link>
                </li>
                <li>
                  <Link href="/categories/women" className="transition-colors hover:text-white">
                    Women&apos;s Wear
                  </Link>
                </li>
                <li>
                  <Link href="/categories/men" className="transition-colors hover:text-white">
                    Men&apos;s Wear
                  </Link>
                </li>
                <li>
                  <Link href="/categories/shoes" className="transition-colors hover:text-white">
                    Shoes &amp; Footwear
                  </Link>
                </li>
                <li>
                  <Link href="/categories/bags" className="transition-colors hover:text-white">
                    Bags &amp; Accessories
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
                Explore
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-white/82">
                <li>
                  <Link href="/home" className="transition-colors hover:text-white">
                    Storefront Home
                  </Link>
                </li>
                <li>
                  <Link href="/shop" className="transition-colors hover:text-white">
                    All Products
                  </Link>
                </li>
                <li>
                  <Link href="/collections/new-arrivals" className="transition-colors hover:text-white">
                    New Arrivals
                  </Link>
                </li>
                <li>
                  <Link href="/wholesale" className="transition-colors hover:text-white">
                    Wholesale &amp; Bulk
                  </Link>
                </li>
                <li>
                  <Link href="/admin" className="transition-colors hover:text-white">
                    Admin Demo
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
                Customer Care
              </h3>
              <ul className="mt-5 space-y-3 text-sm text-white/82">
                <li>
                  <Link href="/about" className="transition-colors hover:text-white">
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="transition-colors hover:text-white">
                    Contact
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className="transition-colors hover:text-white">
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/policies/shipping" className="transition-colors hover:text-white">
                    Shipping Policy
                  </Link>
                </li>
                <li>
                  <Link href="/policies/returns" className="transition-colors hover:text-white">
                    Returns &amp; Exchanges
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
                Connect
              </h3>
              <div className="mt-5 space-y-2 text-sm text-white/82">
                {STORE_INFO.phones.map((entry) => (
                  <p key={entry.number} className="tabular-nums">
                    <a
                      href={`tel:${entry.number.replace(/\s+/g, "")}`}
                      className="transition-colors hover:text-white"
                    >
                      {entry.number}
                    </a>
                  </p>
                ))}
                <p className="break-all pt-1">{STORE_INFO.email}</p>
                <p className="text-white/60">{STORE_INFO.hours}</p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                {STORE_INFO.socials.map((item) => (
                  <a
                    key={item.platform}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-8 items-center border border-white/20 px-3 text-[11px] font-medium text-white/88 transition-colors hover:border-white hover:bg-white hover:text-primary-500"
                  >
                    {item.platform}
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Bottom Legal Bar */}
        <div className="mt-14 flex flex-col gap-3 border-t border-white/12 pt-7 text-[11px] text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Humaiddan Stores. All rights reserved.</p>
          <p>Serving Nigeria · Retail, Distributors &amp; Wholesale</p>
        </div>
      </div>
    </footer>
  );
}
