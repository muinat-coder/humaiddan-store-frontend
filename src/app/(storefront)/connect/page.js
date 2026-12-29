import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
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
  Send,
  ShoppingBag,
  Video,
} from "lucide-react";
import { BankDetailsCard } from "@/components/shared/BankDetailsCard";
import { CopyButton } from "@/components/shared/CopyButton";
import { Eyebrow } from "@/components/shared/Eyebrow";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { STORE_INFO } from "@/lib/constants";

export const metadata = {
  title: "Connect With Us | Humaiddan Stores",
  description:
    "Connect with Humaiddan Stores on WhatsApp, Instagram, TikTok, Facebook, and Telegram. Direct phone lines, WhatsApp Channel drops, shop directions, and official bank details.",
};

const SOCIAL_META = {
  Instagram: {
    icon: Instagram,
    badge: "bg-pink-50 text-pink-700 ring-pink-200/70",
  },
  TikTok: {
    icon: Video,
    badge: "bg-slate-100 text-slate-900 ring-slate-200",
  },
  Facebook: {
    icon: Facebook,
    badge: "bg-blue-50 text-blue-700 ring-blue-200/70",
  },
  Telegram: {
    icon: Send,
    badge: "bg-sky-50 text-sky-700 ring-sky-200/70",
  },
  "WhatsApp Channel": {
    icon: WhatsAppIcon,
    badge: "bg-[#E2F7E9] text-[#15803D] ring-[#BBF7D0]",
  },
};

export default function ConnectPage() {
  const socials = STORE_INFO.socials.filter(
    (s) => s.platform !== "WhatsApp Channel"
  );

  const quickLinks = [
    {
      href: "/shop",
      icon: ShoppingBag,
      title: "Browse Catalog",
      desc: "View bundles, bales, and live stock",
    },
    {
      href: "/distributor/apply",
      icon: Handshake,
      title: "Become a Distributor",
      desc: "Unlock trade & premium bulk pricing",
    },
    {
      href: "/contact",
      icon: MapPin,
      title: "Full Contact & Map",
      desc: "Interactive store map & enquiry form",
    },
  ];

  return (
    <div className="overflow-x-clip bg-[#F7F6F3] pb-[max(4rem,calc(env(safe-area-inset-bottom)+2.5rem))] md:pb-24">
      {/* Compact Editorial Identity Hero */}
      <section className="relative overflow-hidden bg-primary-950 text-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #e3b956 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 size-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500/[0.14] blur-3xl sm:size-[380px]"
        />

        <div className="site-container relative z-10 pb-14 pt-10 text-center sm:py-16">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-white p-2 shadow-lg ring-2 ring-[#EAD08B]/40 sm:size-20">
            <Image
              src="/logo.png"
              alt="Humaiddan Stores"
              width={64}
              height={64}
              className="size-full object-contain"
              priority
            />
          </div>

          <Eyebrow tone="dark" align="center" className="mt-4 sm:mt-5">
            Official Connect Hub
          </Eyebrow>

          <h1 className="display-heading mt-2 text-[clamp(1.75rem,7.2vw,3.35rem)] leading-[1.08] text-white">
            CONNECT WITH{" "}
            <span className="display-italic block text-accent-300 sm:inline">
              HUMAIDDAN STORES.
            </span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[13.5px] leading-relaxed text-white/75 sm:max-w-lg sm:text-[15px]">
            Every official way to reach our Lagos team, follow daily drops, and
            verify our store details in one calm place.
          </p>

          <div className="mx-auto mt-6 flex w-full max-w-sm flex-col items-stretch justify-center gap-2.5 sm:max-w-none sm:flex-row sm:items-center sm:gap-3">
            <a
              href={STORE_INFO.whatsappChannel}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-12 touch-manipulation select-none items-center justify-center gap-2 rounded-full border border-[#BBF7D0] bg-[#F0FDF4] px-6 text-[13px] font-bold text-[#166534] shadow-xs transition-all active:scale-[0.98] hover:bg-[#DCFCE7] sm:h-11 sm:text-xs"
            >
              <WhatsAppIcon className="size-4 shrink-0 text-[#15803D]" />
              <span className="truncate">Join Our WhatsApp Channel</span>
              <ArrowUpRight className="size-3.5 shrink-0" aria-hidden="true" />
            </a>
            <a
              href={`mailto:${STORE_INFO.email}`}
              className="inline-flex h-11 min-w-0 touch-manipulation select-none items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 text-[13px] font-semibold text-white transition-all active:scale-[0.98] hover:bg-white/18 sm:text-xs"
            >
              <Mail className="size-3.5 shrink-0 text-[#EAD08B]" aria-hidden="true" />
              <span className="truncate">{STORE_INFO.email}</span>
            </a>
          </div>
        </div>
      </section>

      <div className="site-container relative z-10 -mt-7 space-y-4 sm:space-y-6 md:-mt-8">
        {/* 1. Direct Phone & WhatsApp Lines */}
        <section className="overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white p-4 shadow-[0_12px_32px_-22px_rgba(13,26,61,0.18)] sm:p-6">
          <div className="flex items-start gap-3 border-b border-[#EDF1F7] pb-3.5 sm:items-center sm:pb-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] ring-1 ring-inset ring-[#D8E2F5]">
              <Phone className="size-4.5" strokeWidth={1.85} />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-[15px] font-semibold text-[#0D1A3D] sm:text-base">
                Direct Phone &amp; WhatsApp
              </h2>
              <p className="mt-0.5 text-xs leading-snug text-[#64748B]">
                Calls &amp; WhatsApp · {STORE_INFO.hours}
              </p>
            </div>
          </div>

          <div className="mt-3.5 grid gap-3 sm:mt-4 sm:grid-cols-2 sm:gap-4">
            {STORE_INFO.phones.map((entry) => (
              <div
                key={entry.number}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5EBF3] bg-[#FAFBFD] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8C6A1D]">
                      {entry.label}
                    </p>
                    <a
                      href={entry.href}
                      className="mt-1 block truncate font-display text-[1.2rem] font-bold text-[#0D1A3D] tabular-nums hover:text-[#1E3A8A] sm:text-xl"
                    >
                      {entry.display}
                    </a>
                    <p className="mt-0.5 text-[11.5px] leading-snug text-[#64748B]">
                      {entry.note}
                    </p>
                  </div>
                  <CopyButton
                    value={entry.number}
                    label="Copy"
                    variant="light"
                    className="h-9 shrink-0 px-3 text-[10px]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={entry.href}
                    className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#DCE3EE] bg-white text-[13px] font-semibold text-[#0D1A3D] transition-all active:scale-[0.98] hover:border-[#0D1A3D] sm:h-10 sm:text-xs"
                  >
                    <Phone className="size-3.5" aria-hidden="true" />
                    <span>Call</span>
                  </a>
                  <a
                    href={entry.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#BBF7D0] bg-[#F3FCF6] text-[13px] font-semibold text-[#166534] transition-all active:scale-[0.98] hover:bg-[#DCFCE7] sm:h-10 sm:text-xs"
                  >
                    <WhatsAppIcon className="size-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Socials + Official Bank Card */}
        <div className="grid gap-4 sm:gap-6 lg:grid-cols-[1.25fr_0.75fr]">
          <section className="space-y-3 sm:space-y-4">
            {/* Whisper-light green WhatsApp Channel feature */}
            <a
              href={STORE_INFO.whatsappChannel}
              target="_blank"
              rel="noreferrer"
              className="group flex touch-manipulation select-none items-center justify-between gap-3 rounded-2xl border border-[#D1FAE5] bg-[#F7FDF9] p-4 transition-all active:scale-[0.99] hover:border-[#A7F3D0] hover:bg-[#EFFCF3] sm:gap-4 sm:p-5"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#E2F7E9] text-[#15803D]">
                  <WhatsAppIcon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[15px] font-bold text-[#14532D] sm:text-base">
                    Join our WhatsApp channel
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-[#166534]/80 sm:truncate">
                    Instant alerts on new arrivals &amp; daily drops.
                  </p>
                </div>
              </div>
              <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-[#15803D] ring-1 ring-[#D1FAE5] transition-transform group-hover:translate-x-0.5">
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </span>
            </a>

            {/* Mobile: Compact Link-Hub List (feels native, half the vertical scroll) */}
            <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:hidden">
              <div className="border-b border-[#EEF2F7] px-4 py-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                  Follow us on social
                </p>
              </div>
              <ul className="divide-y divide-[#EEF2F7]">
                {socials.map((item) => {
                  const meta = SOCIAL_META[item.platform] || {
                    icon: Send,
                    badge: "bg-slate-100 text-slate-700 ring-slate-200",
                  };
                  const Icon = meta.icon;
                  return (
                    <li key={item.platform}>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex min-h-[68px] touch-manipulation select-none items-center justify-between gap-3 px-4 py-3.5 transition-colors active:bg-[#F4F7FC]"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${meta.badge}`}
                          >
                            <Icon className="size-4.5" strokeWidth={1.85} />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-display text-[14.5px] font-semibold text-[#0D1A3D]">
                              {item.platform}
                            </p>
                            <p className="truncate text-xs text-[#64748B]">
                              {item.handle}
                            </p>
                          </div>
                        </div>
                        <ArrowUpRight
                          className="size-4 shrink-0 text-[#94A3B8]"
                          aria-hidden="true"
                        />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Desktop/Tablet: Spacious 2-column Social Cards */}
            <div className="hidden gap-3 sm:grid sm:grid-cols-2">
              {socials.map((item) => {
                const meta = SOCIAL_META[item.platform] || {
                  icon: Send,
                  badge: "bg-slate-100 text-slate-700 ring-slate-200",
                };
                const Icon = meta.icon;
                return (
                  <a
                    key={item.platform}
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex flex-col justify-between rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-all hover:border-[#0D1A3D]/30 hover:shadow-[0_12px_28px_-18px_rgba(13,26,61,0.18)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`flex size-10 items-center justify-center rounded-xl ring-1 ring-inset ${meta.badge}`}
                      >
                        <Icon className="size-4.5" strokeWidth={1.85} />
                      </span>
                      <ArrowUpRight
                        className="size-4 text-[#94A3B8] transition-colors group-hover:text-[#0D1A3D]"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mt-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                        {item.platform}
                      </p>
                      <p className="mt-0.5 truncate font-display text-base font-semibold text-[#0D1A3D]">
                        {item.handle}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                        {item.note}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>

          <div className="flex flex-col gap-4">
            <BankDetailsCard id="bank" className="border-primary-800/20 bg-primary-900" />
          </div>
        </div>

        {/* 3. Shop Visit & Ride-App Drop-off Strip */}
        <section className="overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_1px_4px_rgba(13,26,61,0.04)]">
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div className="flex min-w-0 items-start gap-3.5">
              <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] ring-1 ring-inset ring-[#D8E2F5]">
                <MapPin className="size-4.5" strokeWidth={1.85} />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8C6A1D]">
                  Visit Humaiddan Stores Shop
                </p>
                <p className="mt-1 font-display text-sm font-semibold leading-snug text-[#0D1A3D] sm:text-base">
                  {STORE_INFO.address}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Clock className="size-3.5 shrink-0 text-[#94A3B8]" />
                  <span>Open {STORE_INFO.hours}</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
              <a
                href={STORE_INFO.directionsUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl bg-[#0D1A3D] px-4 text-[13px] font-semibold text-white transition-all active:scale-[0.98] hover:bg-[#162857] sm:h-10 sm:text-xs"
              >
                <Navigation className="size-3.5" />
                <span>Directions</span>
              </a>
              <a
                href={STORE_INFO.streetViewUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-11 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#DCE3EE] bg-white px-4 text-[13px] font-semibold text-[#475569] transition-all active:scale-[0.98] hover:border-[#0D1A3D] hover:text-[#0D1A3D] sm:h-10 sm:text-xs"
              >
                <Eye className="size-3.5" />
                <span>Street View</span>
              </a>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[#EDF1F7] bg-[#FBF9F4] px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-start gap-2.5 text-xs sm:items-center">
              <Car className="mt-0.5 size-4 shrink-0 text-[#8C6A1D] sm:mt-0" />
              <span className="leading-snug text-[#6B5D42]">
                <strong className="font-semibold text-[#0D1A3D]">
                  Bolt, inDrive or any ride app?
                </strong>{" "}
                Search{" "}
                <strong className="font-semibold text-[#0D1A3D]">
                  {STORE_INFO.rideSearchAddress}
                </strong>
              </span>
            </div>
            <CopyButton
              value={STORE_INFO.rideSearchAddress}
              label="Copy"
              variant="light"
              className="h-9 shrink-0 border-[#E5D7B4] bg-white px-3 text-[10px] text-[#6B572B]"
            />
          </div>
        </section>

        {/* 4. Quick Destination Links */}
        {/* Mobile: Single grouped hairline list card */}
        <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_2px_rgba(13,26,61,0.03)] sm:hidden">
          <ul className="divide-y divide-[#EEF2F7]">
            {quickLinks.map(({ href, icon: Icon, title, desc }) => (
              <li key={href}>
                <Link
                  href={href}
                  className="flex min-h-[64px] touch-manipulation select-none items-center justify-between gap-3 px-4 py-3.5 transition-colors active:bg-[#F4F7FC]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#0D1A3D]">
                      <Icon className="size-4" strokeWidth={1.85} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-[14.5px] font-semibold text-[#0D1A3D]">
                        {title}
                      </p>
                      <p className="truncate text-xs text-[#64748B]">{desc}</p>
                    </div>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-[#94A3B8]" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* Desktop/Tablet: 3 separate crisp cards */}
        <section className="hidden gap-3 sm:grid sm:grid-cols-3">
          {quickLinks.map(({ href, icon: Icon, title, desc }) => (
            <Link
              key={href}
              href={href}
              className="group flex items-center justify-between gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_2px_rgba(13,26,61,0.03)] transition-colors hover:border-[#0D1A3D]/35"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#F4F6FA] text-[#0D1A3D]">
                  <Icon className="size-4" strokeWidth={1.85} />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold text-[#0D1A3D]">
                    {title}
                  </p>
                  <p className="truncate text-[11.5px] text-[#64748B]">{desc}</p>
                </div>
              </div>
              <ArrowRight className="size-4 shrink-0 text-[#94A3B8] transition-transform group-hover:translate-x-0.5 group-hover:text-[#0D1A3D]" />
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
