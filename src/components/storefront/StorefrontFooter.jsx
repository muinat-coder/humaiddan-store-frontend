"use client";

import Link from "next/link";
import {
  ArrowRight,
  Facebook,
  Instagram,
  Send,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { STORE_INFO } from "@/lib/constants";

function TikTokIcon({ className }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

const SOCIAL_ICONS = {
  Instagram,
  Facebook,
  TikTok: TikTokIcon,
  Telegram: Send,
};

function SocialIconLinks() {
  return (
    <div className="mt-5 flex flex-wrap items-center gap-2.5">
      {STORE_INFO.socials.map((item) => {
        const Icon = SOCIAL_ICONS[item.platform] || Send;
        return (
          <a
            key={item.platform}
            href={item.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`${item.platform} (${item.handle})`}
            title={`${item.platform} · ${item.handle}`}
            className="inline-flex size-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white/88 transition-colors hover:border-accent-400 hover:bg-white hover:text-primary-500"
          >
            <Icon className="size-[18px]" strokeWidth={1.75} />
          </a>
        );
      })}
      <a
        href={STORE_INFO.whatsapp}
        target="_blank"
        rel="noreferrer"
        aria-label={`WhatsApp (${STORE_INFO.whatsappDisplay})`}
        title={`WhatsApp · ${STORE_INFO.phone}`}
        className="inline-flex size-10 items-center justify-center rounded-full border border-white/20 bg-white/[0.04] text-white/88 transition-colors hover:border-whatsapp hover:bg-whatsapp hover:text-white"
      >
        <WhatsAppIcon className="size-[18px]" />
      </a>
    </div>
  );
}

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
                Categories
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
                    What We Sell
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
                      href={entry.href}
                      className="transition-colors hover:text-white"
                    >
                      {entry.display}{" "}
                      <span className="text-xs text-white/55">
                        ({entry.label})
                      </span>
                    </a>
                  </p>
                ))}
                <p className="pt-1 text-xs leading-relaxed text-white/75">
                  {STORE_INFO.address}
                </p>
                <p className="text-xs font-medium text-white/75">
                  Open: {STORE_INFO.hours}
                </p>
              </div>
              <SocialIconLinks />
            </div>
          </div>
        ) : (
          <div className="mt-12 grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-12">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/55">
                Categories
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
                      href={entry.href}
                      className="transition-colors hover:text-white"
                    >
                      {entry.display}{" "}
                      <span className="text-xs text-white/55">
                        ({entry.label})
                      </span>
                    </a>
                  </p>
                ))}
                <p className="pt-1 text-xs leading-relaxed text-white/75">
                  {STORE_INFO.address}
                </p>
                <p className="text-xs font-medium text-white/75">
                  Open: {STORE_INFO.hours}
                </p>
              </div>
              <SocialIconLinks />
            </div>
          </div>
        )}

        {/* Bottom Legal Bar */}
        <div className="mt-14 flex flex-col gap-3 border-t border-white/12 pt-7 text-[11px] text-white/60 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Humaiddan Stores. All rights reserved.</p>
          <p>Serving Nigeria · Wholesale &amp; Distributors</p>
        </div>
      </div>
    </footer>
  );
}
