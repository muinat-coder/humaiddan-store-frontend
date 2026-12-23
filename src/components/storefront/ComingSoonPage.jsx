"use client";

import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  Globe,
  Instagram,
  Landmark,
  Phone,
  Share2,
  Video,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { CopyButton } from "@/components/shared/CopyButton";
import { EditorialHero } from "@/components/storefront/EditorialHero";
import { StorefrontFooter } from "@/components/storefront/StorefrontFooter";
import { STORE_INFO } from "@/lib/constants";

const DEPARTMENTS = [
  {
    title: "KIDS'",
    accent: "WEAR.",
    subtitle: "Smart, strong outfits for boys and girls.",
    image: "/images/cat-kids-wear.jpg",
    href: "/categories/kids",
    alt: "Boy's navy set and girl's blush bow dress on brass-topped dress forms",
    featured: true,
  },
  {
    title: "WOMEN'S",
    accent: "WEAR.",
    subtitle: "Clean dresses, sets, and daily styles.",
    image: "/images/cat-women.jpg",
    href: "/categories/women",
    alt: "Crimson pleated midi dress hung on a brass wall rail",
  },
  {
    title: "MEN'S",
    accent: "WEAR.",
    subtitle: "Sharp shirts, trousers, and easy pieces.",
    image: "/images/cat-men.jpg",
    href: "/categories/men",
    alt: "Deep navy overshirt over white tee beside folded charcoal trousers",
  },
  {
    title: "SHOES &",
    accent: "FOOTWEAR.",
    subtitle: "Smart loafers, heels, and daily pairs.",
    image: "/images/cat-shoes.jpg",
    href: "/categories/shoes",
    alt: "Deep navy leather loafers and crimson heeled sandals on stone plinths",
  },
  {
    title: "BAGS &",
    accent: "PURSES.",
    subtitle: "Strong totes and clean crossbody bags.",
    image: "/images/cat-bags.jpg",
    href: "/categories/bags",
    alt: "Crimson crossbody bag and deep navy leather tote on stone blocks",
  },
  {
    title: "FASHION",
    accent: "ACCESSORIES.",
    subtitle: "Scarves, glasses, watches, and jewelry.",
    image: "/images/cat-accessories.jpg",
    href: "/categories/accessories",
    alt: "Sunglasses, navy and crimson silk scarf, watch, and gold hoops on travertine",
  },
];

const CHANNELS = [
  {
    label: "Instagram",
    value: "@humaiddanstores",
    note: "New arrivals & lookbooks (placeholder)",
    href: "https://instagram.com/humaiddanstores",
    icon: Instagram,
    external: true,
  },
  {
    label: "Facebook",
    value: "Humaiddan Stores",
    note: "Store news & offers (placeholder)",
    href: "https://facebook.com/humaiddanstores",
    icon: Share2,
    external: true,
  },
  {
    label: "TikTok",
    value: "@humaiddanstores",
    note: "Short previews & styling (placeholder)",
    href: "https://tiktok.com/@humaiddanstores",
    icon: Video,
    external: true,
  },
  {
    label: "Website",
    value: STORE_INFO.website,
    note: "New online store launching soon",
    href: null,
    icon: Globe,
    external: false,
  },
];

export function ComingSoonPage() {
  return (
    <div id="top" className="min-h-screen bg-white text-gray-900">
      {/* Calm Utility Announcement Strip */}
      <div className="bg-primary-500 text-white">
        <div className="site-container flex min-h-[36px] items-center justify-center gap-x-4 py-1.5 text-[10px] font-medium uppercase tracking-[0.12em] sm:justify-between">
          <p className="text-white/90 sm:hidden">
            Nationwide delivery · Retail &amp; wholesale
          </p>
          <p className="hidden text-white/90 sm:block">
            Nationwide delivery across Nigeria · Retail &amp; wholesale
          </p>
          <a
            href="#connect"
            className="hidden shrink-0 font-semibold text-white underline decoration-accent-500/80 underline-offset-4 transition-opacity hover:opacity-85 sm:inline"
          >
            Contact &amp; Account Details
          </a>
        </div>
      </div>

      {/* Balanced Sticky Header with Prominent Brand Logo */}
      <header className="sticky top-0 z-40 border-b border-gray-300 bg-white">
        <div className="site-container grid h-[88px] grid-cols-[1fr_auto_1fr] items-center gap-4 lg:gap-8">
          <nav aria-label="Primary" className="flex items-center gap-6 lg:gap-7">
            <a
              href="#collections"
              className="nav-link hidden text-primary-500 hover:text-secondary-500 md:inline-block"
            >
              Departments
            </a>
            <a
              href="#bulk"
              className="nav-link hidden text-primary-500 hover:text-secondary-500 md:inline-block"
            >
              Wholesale
            </a>
            <a
              href="#collections"
              className="nav-link text-primary-500 hover:text-secondary-500 md:hidden"
            >
              Explore
            </a>
          </nav>

          <BrandLogo
            href="/"
            imgClassName="h-[54px] w-auto sm:h-[62px] lg:h-[66px]"
            priority
          />

          <div className="flex items-center justify-end gap-5 lg:gap-7">
            <a
              href="#connect"
              className="nav-link hidden text-primary-500 hover:text-secondary-500 md:inline-block"
            >
              Socials
            </a>
            <a
              href="#connect"
              className="nav-link hidden text-primary-500 hover:text-secondary-500 lg:inline-block"
            >
              Bank Details
            </a>
            <a
              href="#connect"
              className="nav-link whitespace-nowrap text-secondary-500 hover:text-primary-500"
            >
              Contact
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* 1. Shared Reusable Editorial Hero (Zero Human Faces, Coming-Soon CTAs) */}
        <EditorialHero
          primaryCta={{ label: "See What We Stock", href: "#collections" }}
          secondaryCta={{ label: "Contact & Bank Details", href: "#connect" }}
        />

        {/* 2. Redesigned Post-Hero Editorial Section (Warm Alabaster, Airy Luxury) */}
        <section className="bg-gray-100 py-[clamp(5rem,9vw,8.5rem)]">
          <div className="site-container grid items-center gap-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-[7vw]">
            <div>
              <h2 className="display-heading text-[clamp(2.5rem,4.6vw,4.35rem)] text-primary-500">
                NEW WEBSITE.
                <br />
                <span className="display-italic text-secondary-500">
                  COMING SOON.
                </span>
              </h2>

              <p className="mt-7 max-w-[46ch] text-base leading-[1.75] text-gray-600 sm:text-[17px]">
                Humaiddan Stores is already serving customers, distributors, and
                wholesale buyers every day. We are building a cleaner, faster
                online store so browsing styles, checking sizes, and placing
                orders feels effortless from any phone or computer.
              </p>

              {/* Refined 3-Column Hairline Fact Row */}
              <div className="mt-10 grid grid-cols-1 gap-6 border-t border-primary-500/12 pt-8 sm:grid-cols-3">
                <div>
                  <p className="font-display text-xl font-extrabold text-primary-500">
                    Already Open
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">
                    Serving orders across Nigeria right now.
                  </p>
                </div>
                <div>
                  <p className="font-display text-xl font-extrabold text-primary-500">
                    6 Departments
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">
                    Kids, women, men, shoes, bags &amp; accessories.
                  </p>
                </div>
                <div>
                  <p className="font-display text-xl font-extrabold text-primary-500">
                    Trade &amp; Retail
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">
                    Built for both single pieces and bulk supply.
                  </p>
                </div>
              </div>

              <div className="mt-10 flex flex-wrap gap-3">
                <a
                  href="#collections"
                  className="inline-flex min-h-[50px] items-center gap-2 bg-primary-500 px-7 text-[11px] font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-primary-900"
                >
                  <span>View Our Departments</span>
                  <ArrowRight className="h-4 w-4 text-white/80" />
                </a>
              </div>
            </div>

            {/* Framed Editorial Photograph with Offset Champagne Hairline */}
            <div className="relative mx-auto w-full max-w-[540px] lg:max-w-none">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-5 -right-5 hidden h-full w-full border border-accent-500/70 sm:block"
              />
              <div className="relative aspect-[4/5] overflow-hidden bg-gray-200 shadow-2xl shadow-primary-950/25">
                <Image
                  src="/images/split-editorial.jpg"
                  alt="Deep navy double-breasted blazer and wide-leg trousers on a walnut and brass rack beside a crimson leather handbag on travertine"
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover object-center"
                />
                <div className="absolute bottom-5 left-5 bg-white/95 px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary-500 shadow-sm">
                  New Digital Experience
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. What We Stock (Crisp White Gallery Grid) */}
        <section id="collections" className="bg-white py-[clamp(5rem,8vw,8.5rem)]">
          <div className="site-container">
            <div className="flex flex-col justify-between gap-6 border-b border-gray-300 pb-8 md:flex-row md:items-end">
              <h2 className="display-heading text-[clamp(2.4rem,4.6vw,4.4rem)] text-primary-500">
                WHAT WE{" "}
                <span className="display-italic text-secondary-500">STOCK.</span>
              </h2>
              <p className="max-w-[40ch] text-sm leading-relaxed text-gray-600 sm:text-base">
                Kids&apos; wear leads our collection, alongside women&apos;s,
                men&apos;s, footwear, bags, and accessories.
              </p>
            </div>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
              {DEPARTMENTS.map((dept) => (
                <article
                  key={dept.title}
                  className="group relative aspect-[4/5] overflow-hidden bg-gray-200"
                >
                  <Image
                    src={dept.image}
                    alt={dept.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className={`editorial-zoom object-cover ${
                      dept.featured ? "object-top" : "object-center"
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-primary-950/86 via-primary-900/22 to-transparent"
                  />

                  {dept.featured && (
                    <div className="absolute left-5 top-5 z-10">
                      <span className="inline-flex rounded-full bg-white px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary-500 shadow-sm">
                        Top Focus
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-7">
                    <h3 className="display-heading text-[clamp(1.65rem,2.2vw,2.15rem)] text-white">
                      {dept.title}{" "}
                      <span className="display-italic text-white/95">
                        {dept.accent}
                      </span>
                    </h3>
                    <p className="mt-2 max-w-[28ch] text-sm leading-relaxed text-white/86">
                      {dept.subtitle}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Upgraded Ready for Bulk Orders Section */}
        <section id="bulk" className="bg-gray-200 py-[clamp(5rem,8vw,8.5rem)]">
          <div className="site-container grid items-center gap-14 lg:grid-cols-[1.12fr_0.88fr] lg:gap-[7vw]">
            <div className="relative grid grid-cols-2 items-start gap-4 sm:gap-6">
              <div className="relative aspect-[3/4] overflow-hidden bg-white shadow-xl shadow-primary-950/20">
                <Image
                  src="/images/cat-bags.jpg"
                  alt="Crimson crossbody bag and deep navy leather tote"
                  fill
                  sizes="(max-width: 1024px) 50vw, 28vw"
                  className="object-cover object-center"
                />
              </div>
              <div className="relative mt-10 aspect-[3/4] overflow-hidden bg-white shadow-xl shadow-primary-950/20 sm:mt-16">
                <Image
                  src="/images/cat-shoes.jpg"
                  alt="Deep navy leather loafers and crimson heeled sandal"
                  fill
                  sizes="(max-width: 1024px) 50vw, 28vw"
                  className="object-cover object-center"
                />
              </div>
              <div className="absolute bottom-5 left-5 bg-white px-4 py-2.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary-500 shadow-lg sm:bottom-8 sm:left-8">
                Open Now · Trade &amp; Bulk Supply
              </div>
            </div>

            <div>
              <h2 className="display-heading text-[clamp(2.4rem,4.4vw,4.15rem)] text-primary-500">
                READY FOR
                <br />
                <span className="display-italic text-secondary-500">
                  BULK ORDERS.
                </span>
              </h2>
              <p className="mt-6 max-w-lg text-base leading-[1.75] text-gray-600">
                Supplying a boutique, running an online store, or distributing
                across states? Humaiddan Stores delivers steady stock, clean
                finishing, and fair bulk prices designed to help your business
                grow.
              </p>

              <ul className="mt-8 divide-y divide-primary-500/10 border-y border-primary-500/10">
                <li className="flex items-center justify-between py-4 text-sm">
                  <span className="font-semibold text-primary-500">Steady Stock</span>
                  <span className="text-gray-600">Kids, women, men &amp; extras</span>
                </li>
                <li className="flex items-center justify-between py-4 text-sm">
                  <span className="font-semibold text-primary-500">Trade Pricing</span>
                  <span className="text-gray-600">Clear tiers for bulk buyers</span>
                </li>
                <li className="flex items-center justify-between py-4 text-sm">
                  <span className="font-semibold text-primary-500">Nationwide Dispatch</span>
                  <span className="text-gray-600">Lagos, Abuja &amp; all states</span>
                </li>
              </ul>

              <div className="mt-9 flex flex-wrap gap-3">
                <a
                  href="#connect"
                  className="inline-flex min-h-[50px] items-center justify-center gap-2 bg-primary-500 px-7 text-[11px] font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-primary-900"
                >
                  <span>Contact for Bulk Orders</span>
                  <ArrowRight className="h-4 w-4 text-white/80" />
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 5. Social Media, Contact & Bank Account Details (Replaces Red Banner & Waitlist) */}
        <section
          id="connect"
          className="relative overflow-hidden bg-primary-900 py-[clamp(5rem,8vw,8.5rem)] text-white"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-28 top-10 h-[440px] w-[440px] rounded-full border border-accent-500/12"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-36 -left-28 h-[460px] w-[460px] rounded-full bg-white/[0.03]"
          />

          <div className="site-container relative z-10">
            <div className="flex flex-col justify-between gap-6 border-b border-white/12 pb-8 md:flex-row md:items-end">
              <h2 className="display-heading text-[clamp(2.4rem,4.8vw,4.6rem)] text-white">
                CONNECT{" "}
                <span className="display-italic text-secondary-400">
                  WITH US.
                </span>
              </h2>
              <p className="max-w-[44ch] text-sm leading-relaxed text-white/76 sm:text-base">
                Follow our pages, call to order, or save our business account
                details below. All contact details shown are placeholders ready
                for your live info.
              </p>
            </div>

            <div className="mt-12 grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:gap-10">
              {/* Channels Grid */}
              <div className="grid gap-4 sm:grid-cols-2">
                {CHANNELS.map((channel) => {
                  const Icon = channel.icon;
                  const inner = (
                    <div className="flex h-full flex-col justify-between rounded-2xl border border-white/12 bg-white/[0.045] p-6 transition-all duration-300 hover:border-white/35 hover:bg-white/[0.08]">
                      <div className="flex items-start justify-between gap-4">
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white">
                          <Icon className="h-5 w-5" />
                        </span>
                        {channel.copyValue ? (
                          <CopyButton value={channel.copyValue} label="Copy" />
                        ) : (
                          <ArrowUpRight className="h-4.5 w-4.5 text-white/55" />
                        )}
                      </div>

                      <div className="mt-7">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-200">
                          {channel.label}
                        </p>
                        <p className="mt-1.5 font-display text-lg font-bold text-white tabular-nums">
                          {channel.value}
                        </p>
                        <p className="mt-1 text-xs text-white/62">
                          {channel.note}
                        </p>
                      </div>
                    </div>
                  );

                  if (channel.copyValue || !channel.href) {
                    return <div key={channel.label}>{inner}</div>;
                  }

                  return (
                    <a
                      key={channel.label}
                      href={channel.href}
                      target="_blank"
                      rel="noreferrer"
                      className="block"
                    >
                      {inner}
                    </a>
                  );
                })}

                {/* Symmetrical Full-Width Dual Phone Numbers Card */}
                <div className="sm:col-span-2 rounded-2xl border border-white/12 bg-white/[0.045] p-6 transition-all duration-300 hover:border-white/30 hover:bg-white/[0.07]">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white">
                      <Phone className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-200">
                        Phone Numbers
                      </p>
                      <p className="text-xs text-white/62">
                        Calls &amp; WhatsApp (placeholders)
                      </p>
                    </div>
                  </div>

                  <div className="mt-6 grid gap-4 border-t border-white/12 pt-5 sm:grid-cols-2 sm:gap-6">
                    {STORE_INFO.phones.map((entry) => (
                      <div
                        key={entry.number}
                        className="flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                            {entry.label}
                          </p>
                          <a
                            href={`tel:${entry.number.replace(/\s+/g, "")}`}
                            className="mt-1 inline-block font-display text-base font-bold text-white transition-colors hover:text-accent-200 tabular-nums sm:text-lg"
                          >
                            {entry.number}
                          </a>
                        </div>
                        <CopyButton value={entry.number} label="Copy" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dedicated Bank Account Details Card */}
              <div className="flex flex-col justify-between rounded-2xl border border-white/18 bg-primary-800 p-7 sm:p-8 shadow-2xl shadow-primary-950/40">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-primary-500">
                      <Landmark className="h-5 w-5" />
                    </span>
                    <span className="rounded-full border border-accent-500/40 px-3 py-1 text-[9px] font-bold uppercase tracking-[0.15em] text-accent-200">
                      Placeholder
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-2xl font-extrabold uppercase tracking-[-0.02em] text-white">
                    Bank Account{" "}
                    <span className="display-italic text-secondary-400">
                      Details.
                    </span>
                  </h3>

                  <dl className="mt-6 space-y-4 border-t border-white/12 pt-6 text-sm">
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">
                        Bank Name
                      </dt>
                      <dd className="mt-1 font-semibold text-white">
                        {STORE_INFO.bankAccount.bankName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">
                        Account Name
                      </dt>
                      <dd className="mt-1 font-semibold text-white">
                        {STORE_INFO.bankAccount.accountName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/60">
                        Account Number
                      </dt>
                      <dd className="mt-1 flex items-center justify-between gap-3">
                        <span className="font-display text-2xl font-extrabold tracking-[0.06em] text-white tabular-nums">
                          {STORE_INFO.bankAccount.accountNumber}
                        </span>
                        <CopyButton
                          value={STORE_INFO.bankAccount.accountNumber}
                          label="Copy"
                        />
                      </dd>
                    </div>
                  </dl>
                </div>

                <p className="mt-7 border-t border-white/12 pt-5 text-xs leading-relaxed text-white/62">
                  {STORE_INFO.bankAccount.note}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 6. Elevated Framed Deep-Midnight Footer */}
      <StorefrontFooter isComingSoon />
    </div>
  );
}
