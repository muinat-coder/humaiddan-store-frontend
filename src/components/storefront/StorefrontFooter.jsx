"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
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
  "WhatsApp Channel": WhatsAppIcon,
};

const linkClass =
  "inline-flex py-0.5 text-[13px] leading-snug text-white/74 transition-colors hover:text-white sm:py-1 sm:text-[13.5px]";
const headingClass =
  "text-[11px] font-bold uppercase tracking-[0.18em] text-accent-300";

function SocialIconLinks() {
  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-2 sm:mt-5">
      {STORE_INFO.socials
        .filter((item) => item.platform !== "WhatsApp Channel")
        .map((item) => {
        const Icon = SOCIAL_ICONS[item.platform] || Send;
        return (
          <a
            key={item.platform}
            href={item.url}
            target="_blank"
            rel="noreferrer"
            aria-label={`${item.platform} (${item.handle})`}
            title={`${item.platform} · ${item.handle}`}
            className="press-scale inline-flex size-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.04] text-white/85 transition-colors hover:border-accent-400 hover:bg-accent-500 hover:text-primary-950"
          >
            <Icon className="size-4" strokeWidth={1.7} />
          </a>
        );
      })}
      <a
        href={STORE_INFO.whatsapp}
        target="_blank"
        rel="noreferrer"
        aria-label={`WhatsApp (${STORE_INFO.whatsappDisplay})`}
        title={`WhatsApp · ${STORE_INFO.phone}`}
        className="press-scale inline-flex size-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.04] text-white/85 transition-colors hover:border-whatsapp hover:bg-whatsapp hover:text-white"
      >
        <WhatsAppIcon className="size-4" />
      </a>
    </div>
  );
}

function ContactColumn() {
  return (
    <div className="col-span-2 md:col-span-3 lg:col-span-1">
      <h3 className={headingClass}>Lagos Shop</h3>
      <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-white/76 sm:mt-4 sm:space-y-3 sm:text-[13.5px]">
        <li className="flex items-start gap-3">
          <MapPin
            aria-hidden="true"
            className="mt-1 size-4 shrink-0 text-accent-400"
            strokeWidth={1.7}
          />
          <div>
            <a
              href={STORE_INFO.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="transition-colors hover:text-white"
            >
              No 89, Transformer Agbelekale,
              <br />
              Ekoro road, Abule Egba,
              <br />
              Lagos State, Nigeria
            </a>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px]">
              <a
                href={STORE_INFO.directionsUrl}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-accent-300 underline decoration-accent-300/40 underline-offset-4 transition-colors hover:text-white"
              >
                Get Directions
              </a>
              <span className="text-white/30" aria-hidden="true">·</span>
              <a
                href={STORE_INFO.streetViewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-white/68 transition-colors hover:text-white"
              >
                Street View
              </a>
            </div>
          </div>
        </li>

        <li className="flex items-start gap-3">
          <Phone
            aria-hidden="true"
            className="mt-1 size-4 shrink-0 text-accent-400"
            strokeWidth={1.7}
          />
          <div className="space-y-1 tabular-nums">
            {STORE_INFO.phones.map((entry) => (
              <p key={entry.number}>
                <a
                  href={entry.href}
                  className="font-medium text-white transition-colors hover:text-accent-200"
                >
                  {entry.display}
                </a>{" "}
                <span className="text-xs text-white/55">({entry.label})</span>
              </p>
            ))}
          </div>
        </li>

        <li className="flex items-start gap-3">
          <Mail
            aria-hidden="true"
            className="mt-1 size-4 shrink-0 text-accent-400"
            strokeWidth={1.7}
          />
          <a
            href={`mailto:${STORE_INFO.email}`}
            className="break-all transition-colors hover:text-white"
          >
            {STORE_INFO.email}
          </a>
        </li>

        <li className="flex items-start gap-3">
          <Clock
            aria-hidden="true"
            className="mt-1 size-4 shrink-0 text-accent-400"
            strokeWidth={1.7}
          />
          <span>Mon–Fri, 9:00 AM–6:00 PM WAT</span>
        </li>
      </ul>
    </div>
  );
}

export function StorefrontFooter({ isComingSoon = false }) {
  const pathname = usePathname();
  if (pathname === "/connect" || pathname?.startsWith("/connect/")) {
    return null;
  }

  return (
    <footer className="bg-primary-950 text-white">
      <div className="site-container py-9 sm:py-16 lg:py-20">
        {/* Top Brand + Action Bar */}
        <div className="flex flex-col justify-between gap-6 border-b border-white/12 pb-7 sm:gap-8 sm:pb-10 lg:flex-row lg:items-end lg:pb-12">
          <div className="max-w-md">
            <Link
              href={isComingSoon ? "#top" : "/"}
              className="group inline-block focus-visible:outline-accent-300"
            >
              <span className="block font-display text-xl font-extrabold uppercase leading-none tracking-[-0.02em] text-white transition-colors group-hover:text-accent-200 sm:text-[1.45rem]">
                HUMAIDDAN STORES
              </span>
              <span className="mt-2 block text-[10px] font-semibold uppercase tracking-[0.26em] text-white/50">
                Wholesale Fashion · Lagos
              </span>
            </Link>
            <p className="mt-2.5 text-[13px] leading-relaxed text-white/70 sm:mt-4 sm:text-sm">
              Brand-new wholesale fashion from Lagos, priced for smart
              resellers and boutique owners across Nigeria.
            </p>
            <SocialIconLinks />
          </div>

          {isComingSoon && (
            <div className="flex flex-wrap items-center gap-5">
              <a
                href="#connect"
                className="press-scale inline-flex min-h-11 items-center gap-2 bg-accent-500 px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-primary-950 transition-colors hover:bg-accent-400"
              >
                <span>Contact Us</span>
                <ArrowRight className="size-3.5 shrink-0" />
              </a>
              <a
                href="#top"
                className="text-xs font-semibold text-white/80 underline decoration-white/30 underline-offset-4 transition-colors hover:text-white hover:decoration-accent-400"
              >
                Back to top
              </a>
            </div>
          )}
        </div>

        {/* Clean Balanced Columns */}
        {isComingSoon ? (
          <div className="mt-10 grid grid-cols-2 gap-x-8 gap-y-10 lg:mt-12 lg:grid-cols-[1fr_1fr_1.45fr] lg:gap-12">
            <div>
              <h3 className={headingClass}>Categories</h3>
              <ul className="mt-4 space-y-1.5 text-[13.5px] text-white/74">
                <li className="py-1">Kids</li>
                <li className="py-1">Ladies Dresses</li>
                <li className="py-1">Ladies Wear</li>
                <li className="py-1">Men&apos;s Wear</li>
                <li className="py-1">Shoes &amp; Bags</li>
              </ul>
            </div>

            <div>
              <h3 className={headingClass}>Quick Links</h3>
              <ul className="mt-4 space-y-1.5">
                <li>
                  <a href="#collections" className={linkClass}>
                    What We Sell
                  </a>
                </li>
                <li>
                  <a href="#bulk" className={linkClass}>
                    Bulk Orders
                  </a>
                </li>
                <li>
                  <a href="#connect" className={linkClass}>
                    Social &amp; Phone
                  </a>
                </li>
                <li>
                  <a href="#bank" className={linkClass}>
                    Bank Details
                  </a>
                </li>
              </ul>
            </div>

            <ContactColumn />
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-6 md:grid-cols-3 md:gap-x-8 md:gap-y-8 lg:mt-12 lg:grid-cols-[1.05fr_1fr_1fr_1.45fr] lg:gap-12">
            <div>
              <h3 className={headingClass}>Shop</h3>
              <ul className="mt-2.5 space-y-1 sm:mt-4 sm:space-y-1.5">
                <li>
                  <Link href="/categories/adult-jeans" className={linkClass}>
                    Adult Jeans
                  </Link>
                </li>
                <li>
                  <Link href="/categories/ladies-dresses" className={linkClass}>
                    Ladies Dresses
                  </Link>
                </li>
                <li>
                  <Link href="/categories/ladies-wear" className={linkClass}>
                    Ladies Wear
                  </Link>
                </li>
                <li>
                  <Link href="/categories/mens-wear" className={linkClass}>
                    Men&apos;s Wear
                  </Link>
                </li>
                <li>
                  <Link href="/categories/kids" className={linkClass}>
                    Kids
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className={headingClass}>Company</h3>
              <ul className="mt-2.5 space-y-1 sm:mt-4 sm:space-y-1.5">
                <li>
                  <Link href="/about" className={linkClass}>
                    About Us
                  </Link>
                </li>
                <li>
                  <Link href="/distributors" className={linkClass}>
                    Distributors
                  </Link>
                </li>
                <li>
                  <Link href="/distributor/apply" className={linkClass}>
                    Become a Distributor
                  </Link>
                </li>
                <li>
                  <Link href="/faq" className={linkClass}>
                    FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className={linkClass}>
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div className="col-span-2 md:col-span-1">
              <h3 className={headingClass}>Customer Care</h3>
              <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 md:mt-4 md:block md:space-y-1.5">
                <li>
                  <Link href="/shipping" className={linkClass}>
                    Shipping &amp; Delivery
                  </Link>
                </li>
                <li>
                  <Link href="/policies/returns" className={linkClass}>
                    Final Sale Policy
                  </Link>
                </li>
                <li>
                  <Link href="/login" className={linkClass}>
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/wishlist" className={linkClass}>
                    Wishlist
                  </Link>
                </li>
                <li>
                  <Link href="/cart" className={linkClass}>
                    Shopping Cart
                  </Link>
                </li>
              </ul>
            </div>

            <ContactColumn />
          </div>
        )}

        {/* Bottom Legal Bar */}
        <div className="mt-7 flex flex-col gap-2.5 border-t border-white/12 pt-5 text-[11.5px] text-white/55 sm:mt-12 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:pt-6 sm:text-xs lg:mt-14">
          <p>
            © {new Date().getFullYear()} {STORE_INFO.name}. All rights reserved.
          </p>
          {isComingSoon ? (
            <p>{STORE_INFO.website} · Lagos, Nigeria</p>
          ) : (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <Link
                href="/shipping"
                className="transition-colors hover:text-white"
              >
                Shipping
              </Link>
              <Link
                href="/policies/returns"
                className="transition-colors hover:text-white"
              >
                Final Sale
              </Link>
              <Link
                href="/policies/privacy"
                className="transition-colors hover:text-white"
              >
                Privacy
              </Link>
              <Link
                href="/policies/cookies"
                className="transition-colors hover:text-white"
              >
                Cookies
              </Link>
              <Link
                href="/policies/terms"
                className="transition-colors hover:text-white"
              >
                Terms
              </Link>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
