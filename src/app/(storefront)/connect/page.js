import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Car,
  Clock,
  Eye,
  Facebook,
  Handshake,
  Instagram,
  Mail,
  MapPin,
  Navigation,
  Phone,
  Radio,
  Send,
  ShoppingBag,
} from "lucide-react";
import { BankDetailsCard } from "@/components/shared/BankDetailsCard";
import { CopyButton } from "@/components/shared/CopyButton";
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

export const metadata = {
  title: "Connect With Us | Humaiddan Stores",
  description:
    "Official link hub for Humaiddan Stores. Buy wholesale fashion online, message us on WhatsApp, follow our socials, visit our Lagos shop, and verify bank details.",
  alternates: {
    canonical: "/connect",
  },
  openGraph: {
    title: "Connect With Us | Humaiddan Stores",
    description:
      "Buy wholesale fashion online, message us on WhatsApp, follow our socials, visit our Lagos shop, and verify bank details.",
    url: "/connect",
    type: "website",
    images: [
      {
        url: "/images/hero-og.webp",
        width: 1200,
        height: 630,
        alt: "Connect with Humaiddan Stores",
      },
    ],
  },
};

const SOCIAL_META = {
  Instagram: {
    title: "Our Instagram Page",
    icon: Instagram,
    tint: "bg-[#FDF2F8] text-[#BE185D] ring-[#FBCFE8]/80",
    cta: "Follow",
  },
  Facebook: {
    title: "Our Facebook Page",
    icon: Facebook,
    tint: "bg-[#EFF6FF] text-[#1D4ED8] ring-[#BFDBFE]/80",
    cta: "Visit",
  },
  TikTok: {
    title: "Our TikTok Page",
    icon: TikTokIcon,
    tint: "bg-[#F4F4F5] text-[#18181B] ring-[#E4E4E7]",
    cta: "Follow",
  },
  Telegram: {
    title: "Our Telegram Page",
    icon: Send,
    tint: "bg-[#F0F9FF] text-[#0369A1] ring-[#BAE6FD]/80",
    cta: "Join",
  },
};

const SOCIAL_ORDER = ["Instagram", "Facebook", "TikTok", "Telegram"];

function SegmentLabel({ id, meta, children }) {
  return (
    <div className="mb-4 flex items-center gap-2.5 px-0.5 sm:mb-4">
      <span
        aria-hidden="true"
        className="size-1.5 shrink-0 rotate-45 rounded-[1px] bg-[#C9A24B]"
      />
      <h2
        id={id}
        className="shrink-0 font-display text-[11px] font-bold uppercase tracking-[0.15em] text-[#0D1A3D]"
      >
        {children}
      </h2>
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-gradient-to-r from-[#DDD5C7] via-[#E8E2D7] to-transparent"
      />
      {meta && (
        <span className="shrink-0 text-[10.5px] font-medium text-[#8C8476]">
          {meta}
        </span>
      )}
    </div>
  );
}

export default function ConnectPage() {
  const socials = STORE_INFO.socials
    .filter((s) => s.platform !== "WhatsApp Channel")
    .sort((a, b) => {
      const ia = SOCIAL_ORDER.indexOf(a.platform);
      const ib = SOCIAL_ORDER.indexOf(b.platform);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });

  const quickIcons = [
    {
      label: "Call Humaiddan Stores",
      href: STORE_INFO.phones[0].href,
      icon: Phone,
      external: false,
    },
    {
      label: "Chat on WhatsApp",
      href: STORE_INFO.phones[0].whatsappUrl,
      icon: WhatsAppIcon,
      external: true,
    },
    {
      label: "Email Humaiddan Stores",
      href: `mailto:${STORE_INFO.email}`,
      icon: Mail,
      external: false,
    },
    {
      label: "Get shop directions",
      href: STORE_INFO.directionsUrl,
      icon: MapPin,
      external: true,
    },
    ...socials.map((s) => ({
      label: `${s.platform} (${s.handle})`,
      href: s.url,
      icon: SOCIAL_META[s.platform]?.icon || Send,
      external: true,
    })),
  ];

  return (
    <div className="min-h-[85vh] overflow-x-clip bg-[#F6F3EC] pb-[max(4.5rem,calc(env(safe-area-inset-bottom)+3rem))] sm:pb-20 lg:pb-24">
      {/* Smooth Colorful Editorial Hero */}
      <header className="relative overflow-hidden bg-gradient-to-br from-[#071026] via-[#0E2252] to-[#1A3978] pb-11 pt-10 pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] text-center text-white sm:px-8 sm:pb-14 sm:pt-14 lg:pb-16 lg:pt-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[560px] -translate-x-1/2 rounded-full bg-[#C9A24B]/[0.16] blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-0 h-56 w-56 rounded-full bg-[#3B82F6]/[0.14] blur-3xl"
        />

        <div className="relative z-10 mx-auto w-full max-w-[540px] sm:max-w-[600px] lg:max-w-[620px]">
          <div className="mx-auto flex size-[84px] items-center justify-center rounded-2xl bg-white p-2.5 shadow-[0_14px_34px_-12px_rgba(0,0,0,0.45)] ring-2 ring-[#EAD08B]/55 sm:size-[92px]">
            <Image
              src="/logo.png"
              alt="Humaiddan Stores"
              width={72}
              height={72}
              className="size-full object-contain"
              priority
            />
          </div>

          <div className="mt-4 flex items-center justify-center gap-1.5">
            <h1 className="font-display text-[1.65rem] font-bold tracking-[-0.025em] text-white sm:text-[1.9rem]">
              Humaiddan Stores
            </h1>
            <BadgeCheck
              className="size-5 shrink-0 text-[#EAD08B]"
              strokeWidth={2}
              aria-label="Verified official page"
            />
          </div>

          <p className="mx-auto mt-2 max-w-[400px] text-[13.5px] font-normal leading-relaxed text-[#E2E8F5]/85 sm:text-[14.5px]">
            Wholesale fashion for smart resellers · Bundles, bales &amp; pieces
            delivered nationwide.
          </p>

          <div className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full border border-[#EAD08B]/25 bg-[#08132B]/55 px-4 py-1.5 text-[11px] font-medium tracking-[0.02em] text-[#F5E7C1]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="size-3 shrink-0 text-[#EAD08B]" aria-hidden="true" />
              <span>Abule Egba, Lagos</span>
            </span>
            <span aria-hidden="true" className="size-1 rounded-full bg-[#EAD08B]/50" />
            <a
              href={STORE_INFO.phones[0].href}
              className="inline-flex items-center gap-1.5 tabular-nums transition-colors hover:text-white"
            >
              <Phone className="size-3 shrink-0 text-[#EAD08B]" aria-hidden="true" />
              <span>{STORE_INFO.phones[0].display}</span>
            </a>
          </div>

          {/* Compact Circular Quick-Action Icon Row (fits on 1 row even on 360px phones) */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {quickIcons.map(({ label, href, icon: Icon, external }) => (
              <a
                key={label}
                href={href}
                aria-label={label}
                title={label}
                {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                className="inline-flex size-9 touch-manipulation select-none items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-[color,background-color,border-color,transform] active:scale-95 hover:-translate-y-0.5 hover:border-[#EAD08B]/70 hover:bg-white hover:text-[#0D1A3D] sm:size-10"
              >
                <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-[#D4AF5F] to-transparent opacity-80"
        />
      </header>

      <div className="relative z-10 mx-auto w-full max-w-[540px] pb-2 pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] pt-9 sm:max-w-[600px] sm:px-8 sm:pt-11 lg:max-w-[620px] lg:pt-12">
        {/* Segmented Linktree Stack */}
        <div className="space-y-11 sm:space-y-12 lg:space-y-14">
          {/* 1. Shop & Order */}
          <section aria-labelledby="seg-shop">
            <SegmentLabel id="seg-shop" meta="Start here">
              Shop &amp; Order
            </SegmentLabel>
            <div className="space-y-3.5 sm:space-y-4">
              {/* Featured Primary Action: Buy Our Products */}
              <Link
                href="/shop"
                className="group flex min-h-[68px] touch-manipulation select-none items-center gap-3 rounded-2xl border border-[#0D1A3D] bg-[#0D1A3D] p-4 text-white shadow-[0_14px_30px_-16px_rgba(13,26,61,0.45)] transition-[background-color,transform,box-shadow] active:scale-[0.99] hover:-translate-y-0.5 hover:bg-[#142654] sm:gap-3.5"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#EAD08B] ring-1 ring-inset ring-white/15">
                  <ShoppingBag className="size-5" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[15px] font-bold leading-snug text-white">
                    Buy Our Products
                  </p>
                  <p className="mt-0.5 truncate text-xs text-white/75">
                    Browse and order clothes on our website
                  </p>
                </div>
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-[#0D1A3D] sm:hidden">
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
                <span className="hidden h-8 shrink-0 items-center gap-1 rounded-full bg-white px-3 text-[11px] font-bold text-[#0D1A3D] transition-transform group-hover:translate-x-0.5 sm:inline-flex">
                  <span>Shop</span>
                  <ArrowRight className="size-3" aria-hidden="true" />
                </span>
              </Link>

              {/* Become a Distributor */}
              <Link
                href="/distributor/apply"
                className="group flex min-h-[68px] touch-manipulation select-none items-center gap-3 rounded-2xl border border-[#E4DFD5] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-[border-color,transform,box-shadow] active:scale-[0.99] hover:-translate-y-0.5 hover:border-[#0D1A3D]/30 hover:shadow-[0_10px_24px_-16px_rgba(13,26,61,0.16)] sm:gap-3.5"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E9D5A1]">
                  <Handshake className="size-5" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[14.5px] font-semibold leading-snug text-[#0D1A3D]">
                    Become a Distributor
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#64748B]">
                    Unlock wholesale &amp; premium bulk pricing
                  </p>
                </div>
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[#E4DFD5] bg-[#FAF8F4] text-[#0D1A3D] sm:hidden">
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </span>
                <span className="hidden h-8 shrink-0 items-center gap-1 rounded-full border border-[#E4DFD5] bg-[#FAF8F4] px-3 text-[11px] font-semibold text-[#0D1A3D] transition-colors group-hover:border-[#0D1A3D] sm:inline-flex">
                  <span>Apply</span>
                  <ArrowRight className="size-3" aria-hidden="true" />
                </span>
              </Link>

              {/* Send a WhatsApp Message (Primary Line) */}
              <a
                href={`${STORE_INFO.phones[0].whatsappUrl}?text=${encodeURIComponent(
                  "Hello Humaiddan Stores, I'd like some help with an order or enquiry."
                )}`}
                target="_blank"
                rel="noreferrer"
                className="group flex min-h-[68px] touch-manipulation select-none items-center gap-3 rounded-2xl border border-[#CBEAD6] bg-[#F7FDF9] p-4 shadow-[0_1px_3px_rgba(21,128,61,0.04)] transition-[border-color,transform,box-shadow] active:scale-[0.99] hover:-translate-y-0.5 hover:border-[#86EFAC] hover:shadow-[0_10px_24px_-16px_rgba(21,128,61,0.2)] sm:gap-3.5"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#E2F7E9] text-[#15803D] ring-1 ring-inset ring-[#BBF7D0]">
                  <WhatsAppIcon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[14.5px] font-semibold leading-snug text-[#14532D]">
                    Send a WhatsApp Message
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#166534]/80 tabular-nums">
                    {STORE_INFO.phones[0].display} · Orders &amp; enquiries
                  </p>
                </div>
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[#86EFAC] bg-white text-[#166534] sm:hidden">
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </span>
                <span className="hidden h-8 shrink-0 items-center gap-1 rounded-full border border-[#86EFAC] bg-white px-3 text-[11px] font-semibold text-[#166534] transition-colors group-hover:bg-[#DCFCE7] sm:inline-flex">
                  <span>Chat</span>
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </span>
              </a>
            </div>
          </section>

          {/* 2. Speak With Us */}
          <section aria-labelledby="seg-direct">
            <SegmentLabel id="seg-direct" meta="Direct">
              Speak With Us
            </SegmentLabel>
            <div className="space-y-3.5 sm:space-y-4">
              {STORE_INFO.phones.map((entry, idx) => (
                <div
                  key={entry.number}
                  className="rounded-2xl border border-[#E4DFD5] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
                >
                  <div className="flex items-center gap-3 sm:gap-3.5">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] ring-1 ring-inset ring-[#D8E2F5]">
                      <Phone className="size-4.5" strokeWidth={1.85} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[15px] font-bold leading-snug text-[#0D1A3D] tabular-nums">
                        {entry.display}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#64748B]">
                        {idx === 0
                          ? "Primary line · Orders & enquiries"
                          : "Secondary line · Delivery & dispatch"}
                      </p>
                    </div>
                    <CopyButton
                      value={entry.number}
                      label="Copy"
                      variant="light"
                      className="h-9 shrink-0 rounded-full px-3 text-[10px] sm:h-8"
                    />
                  </div>
                  <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                    <a
                      href={entry.href}
                      className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D] sm:h-10"
                    >
                      <Phone className="size-3.5" aria-hidden="true" />
                      <span>Call</span>
                    </a>
                    <a
                      href={entry.whatsappUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#BBF7D0] bg-[#F3FCF6] text-xs font-semibold text-[#166534] transition-colors active:scale-[0.98] hover:bg-[#DCFCE7] sm:h-10"
                    >
                      <WhatsAppIcon className="size-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              ))}

              {/* Email Support */}
              <div className="rounded-2xl border border-[#E4DFD5] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                <div className="flex items-center gap-3 sm:gap-3.5">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200/80">
                    <Mail className="size-4.5" strokeWidth={1.85} aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[14.5px] font-semibold leading-snug text-[#0D1A3D]">
                      {STORE_INFO.email}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#64748B]">
                      Receipts, bulk sourcing &amp; enquiries
                    </p>
                  </div>
                  <CopyButton
                    value={STORE_INFO.email}
                    label="Copy"
                    variant="light"
                    className="h-9 shrink-0 rounded-full px-3 text-[10px] sm:h-8"
                  />
                </div>
                <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                  <a
                    href={`mailto:${STORE_INFO.email}`}
                    className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D] sm:h-10"
                  >
                    <Mail className="size-3.5" aria-hidden="true" />
                    <span>Send Email</span>
                  </a>
                  <Link
                    href="/contact"
                    className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#E4DFD5] bg-white text-xs font-semibold text-[#475569] transition-colors active:scale-[0.98] hover:border-[#0D1A3D] hover:text-[#0D1A3D] sm:h-10"
                  >
                    <span>Message Form</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Follow Us on Social */}
          <section aria-labelledby="seg-social">
            <SegmentLabel id="seg-social" meta={`${socials.length + 1} platforms`}>
              Follow Us
            </SegmentLabel>
            <div className="space-y-3.5 sm:space-y-4">
              {socials.map((item) => {
                const meta = SOCIAL_META[item.platform] || {
                  title: `Our ${item.platform} Page`,
                  icon: Send,
                  tint: "bg-slate-100 text-slate-800 ring-slate-200",
                  cta: "Open",
                };
                const Icon = meta.icon;
                return (
                  <a
                    key={item.platform}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex min-h-[64px] touch-manipulation select-none items-center gap-3 rounded-2xl border border-[#E4DFD5] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-[border-color,transform,box-shadow] active:scale-[0.99] hover:-translate-y-0.5 hover:border-[#0D1A3D]/30 hover:shadow-[0_10px_24px_-16px_rgba(13,26,61,0.16)] sm:gap-3.5"
                  >
                    <span
                      className={`flex size-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${meta.tint}`}
                    >
                      <Icon className="size-4.5" strokeWidth={1.85} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[15px] font-semibold leading-snug text-[#0D1A3D]">
                        {meta.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#64748B]">
                        {item.handle}
                      </p>
                    </div>
                    <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[#E4DFD5] bg-[#FAF8F4] text-[#0D1A3D] sm:hidden">
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </span>
                    <span className="hidden h-8 shrink-0 items-center gap-1 rounded-full border border-[#E4DFD5] bg-[#FAF8F4] px-3 text-[11px] font-semibold text-[#0D1A3D] transition-colors group-hover:border-[#0D1A3D] sm:inline-flex">
                      <span>{meta.cta}</span>
                      <ArrowUpRight className="size-3" aria-hidden="true" />
                    </span>
                  </a>
                );
              })}

              {/* Our WhatsApp Channel */}
              <a
                href={STORE_INFO.whatsappChannel}
                target="_blank"
                rel="noreferrer"
                className="group flex min-h-[64px] touch-manipulation select-none items-center gap-3 rounded-2xl border border-[#E4DFD5] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-[border-color,transform,box-shadow] active:scale-[0.99] hover:-translate-y-0.5 hover:border-[#0D1A3D]/30 hover:shadow-[0_10px_24px_-16px_rgba(13,26,61,0.16)] sm:gap-3.5"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#E2F7E9] text-[#15803D] ring-1 ring-inset ring-[#BBF7D0]">
                  <Radio className="size-4.5" strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-[15px] font-semibold leading-snug text-[#0D1A3D]">
                    Our WhatsApp Channel
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[#64748B]">
                    Humaiddan Stores
                  </p>
                </div>
                <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-[#E4DFD5] bg-[#FAF8F4] text-[#0D1A3D] sm:hidden">
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </span>
                <span className="hidden h-8 shrink-0 items-center gap-1 rounded-full border border-[#E4DFD5] bg-[#FAF8F4] px-3 text-[11px] font-semibold text-[#0D1A3D] transition-colors group-hover:border-[#0D1A3D] sm:inline-flex">
                  <span>Join</span>
                  <ArrowUpRight className="size-3" aria-hidden="true" />
                </span>
              </a>
            </div>
          </section>

          {/* 4. Our Office */}
          <section aria-labelledby="seg-office">
            <SegmentLabel id="seg-office" meta="Lagos">
              Our Office
            </SegmentLabel>
            {/* Visit Our Shop */}
            <div className="overflow-hidden rounded-2xl border border-[#E4DFD5] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                <div className="p-4 sm:p-5">
                  <div className="flex items-start gap-3 sm:gap-3.5">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] ring-1 ring-inset ring-[#D8E2F5]">
                      <MapPin className="size-4.5" strokeWidth={1.85} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-display text-[15px] font-semibold text-[#0D1A3D]">
                        Visit Our Shop
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#5D5A53]">
                        {STORE_INFO.address}
                      </p>
                      <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#475569]">
                        <Clock className="size-3 shrink-0 text-[#8C6A1D]" aria-hidden="true" />
                        <span>Mon–Fri · 9:00 AM – 6:00 PM WAT</span>
                      </p>
                    </div>
                  </div>
                  <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                    <a
                      href={STORE_INFO.directionsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl bg-[#0D1A3D] text-xs font-semibold text-white transition-colors active:scale-[0.98] hover:bg-[#162857] sm:h-10"
                    >
                      <Navigation className="size-3.5" aria-hidden="true" />
                      <span>Directions</span>
                    </a>
                    <a
                      href={STORE_INFO.streetViewUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#E4DFD5] bg-[#FAF8F4] text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D] sm:h-10"
                    >
                      <Eye className="size-3.5" aria-hidden="true" />
                      <span>Street View</span>
                    </a>
                  </div>
                </div>
                <div className="flex items-start justify-between gap-3 border-t border-[#ECE7DC] bg-[#FBF9F4] px-4 py-3.5 sm:items-center sm:px-5">
                  <div className="flex min-w-0 items-start gap-2.5 text-[11.5px] leading-relaxed text-[#6B5D42]">
                    <Car className="mt-0.5 size-4 shrink-0 text-[#8C6A1D]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0D1A3D]">
                        For Bolt, inDrive &amp; maps
                      </p>
                      <p className="mt-0.5">
                        Enter{" "}
                        <strong className="font-semibold text-[#0D1A3D]">
                          {STORE_INFO.rideSearchAddress}
                        </strong>{" "}
                        (Abule Egba, Lagos) as your destination.
                      </p>
                    </div>
                  </div>
                  <CopyButton
                    value={STORE_INFO.rideSearchAddress}
                    label="Copy"
                    variant="light"
                    className="h-8 shrink-0 rounded-full border-[#E5D7B4] bg-white px-2.5 text-[10px] text-[#6B572B]"
                  />
                </div>
              </div>
          </section>

          {/* 5. Official Bank Details */}
          <section aria-labelledby="seg-verify">
            <SegmentLabel id="seg-verify" meta="1 Official Account">
              Pay Safely
            </SegmentLabel>
            <BankDetailsCard
              id="bank"
              className="border-primary-800/20 bg-primary-900 p-5 sm:p-6 lg:p-7"
            />
          </section>
        </div>

        {/* Minimal Footer Colophon */}
        <footer className="mt-10 text-center">
          <p className="text-[11.5px] text-[#7A756A]">
            Official link hub ·{" "}
            <Link
              href="/"
              className="font-semibold text-[#0D1A3D] underline-offset-4 hover:underline"
            >
              www.humaiddanstore.com
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
}
