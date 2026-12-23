import Image from "next/image";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Facebook,
  Instagram,
  Landmark,
  Phone,
  Send,
  Video,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { CopyButton } from "@/components/shared/CopyButton";
import { StickyHeader } from "@/components/shared/StickyHeader";
import { WhatsAppFloat } from "@/components/shared/WhatsAppFloat";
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

const SOCIAL_ICONS = {
  Instagram,
  Facebook,
  TikTok: Video,
  Telegram: Send,
};

const sectionSpacing = "py-16 md:py-24 xl:py-28";
const sectionAction =
  "inline-flex min-h-12 items-center gap-3 bg-primary-500 px-6 text-sm font-semibold text-white transition-colors hover:bg-primary-900";
const contactPanel = "rounded-xl border border-white/12 bg-white/[0.04] p-5 sm:p-6";
const contactIcon = "size-[18px] shrink-0 text-accent-200";

export function ComingSoonPage() {
  return (
    <div id="top" className="min-h-screen bg-white text-gray-900 [&_.bg-primary-950_:focus-visible]:outline-accent-200 [&_#connect_:focus-visible]:outline-accent-200">
      {/* Calm Utility Announcement Strip */}
      <div className="bg-primary-500 text-white">
        <div className="site-container flex min-h-8 items-center justify-center gap-x-4 py-2 text-xs font-medium sm:min-h-9 sm:justify-between">
          <p className="text-white/90 sm:hidden">
            Nationwide delivery · Wholesale &amp; distributors
          </p>
          <p className="hidden text-white/90 sm:block">
            Nationwide delivery across Nigeria · Wholesale &amp; distributors
          </p>
          <a
            href="#connect"
            className="hidden shrink-0 font-semibold text-white underline decoration-accent-500/80 underline-offset-4 transition-opacity hover:opacity-85 focus-visible:outline-accent-200 sm:inline"
          >
            Contact &amp; Account Details
          </a>
        </div>
      </div>

      {/* Balanced Sticky Header with Prominent Brand Logo (shrinks smoothly on scroll) */}
      <StickyHeader>
        <div className="site-container grid h-[72px] grid-cols-[1fr_auto_1fr] items-center gap-3 transition-[height] duration-200 ease-out group-data-[scrolled=true]:h-[56px] md:h-[88px] md:group-data-[scrolled=true]:h-[60px] lg:gap-8">
          <nav aria-label="Primary" className="flex items-center gap-6 lg:gap-7">
            <a
              href="#collections"
              className="nav-link hidden text-primary-500 hover:text-secondary-500 md:inline-block"
            >
              Categories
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
              Categories
            </a>
          </nav>

          <BrandLogo
            href="/"
            imgClassName="h-12 w-auto transition-[height] duration-200 ease-out group-data-[scrolled=true]:h-9 md:h-16 md:group-data-[scrolled=true]:h-11"
            priority
          />

          <div className="flex items-center justify-end gap-5 lg:gap-7">
            <a
              href="#bank"
              className="nav-link hidden text-primary-500 hover:text-secondary-500 md:inline-block"
            >
              Bank Account
            </a>
            <a
              href="#connect"
              className="nav-link whitespace-nowrap text-secondary-500 hover:text-primary-500"
            >
              Contact Us
            </a>
          </div>
        </div>
      </StickyHeader>

      <main>
        {/* 1. Shared Reusable Editorial Hero (Zero Human Faces, Coming-Soon CTAs) */}
        <EditorialHero
          eyebrow="Online store coming soon"
          primaryCta={{ label: "See what we sell", href: "#collections" }}
          secondaryCta={{ label: "Contact & bank details", href: "#connect" }}
        />

        <section className={`bg-gray-100 ${sectionSpacing}`}>
          <div className="site-container grid items-center gap-10 lg:grid-cols-2 lg:gap-16 xl:gap-24">
            <div>
              <h2 className="display-heading text-[clamp(2.5rem,4.6vw,4.35rem)] text-primary-500">
                NEW WEBSITE.
                <br />
                <span className="display-italic text-secondary-500">
                  COMING SOON.
                </span>
              </h2>

              <p className="mt-6 max-w-[46ch] text-base leading-relaxed text-gray-600">
                We are upgrading our website to give you a faster, smoother, and
                better shopping experience across every device. While the new
                platform is getting ready, you can still place wholesale and
                distributor orders with Humaiddan Stores across Nigeria.
              </p>

              {/* Refined 3-Column Hairline Fact Row */}
              <div className="mt-8 grid gap-5 border-t border-gray-300 pt-6 sm:grid-cols-3">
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
                    6 Categories
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">
                    Kids, women, men, shoes, bags &amp; accessories.
                  </p>
                </div>
                <div>
                  <p className="font-display text-xl font-extrabold text-primary-500">
                    Wholesale &amp; Trade
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">
                    Built for 10-piece bundles and distributor supply.
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <a
                  href="#collections"
                  className={sectionAction}
                >
                  <span>Explore categories</span>
                  <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
                </a>
              </div>
            </div>

            <div className="mx-auto w-full max-w-[540px] border-b border-accent-500 pb-3 lg:max-w-none">
              <div className="relative aspect-[3/4] overflow-hidden bg-gray-200">
                <Image
                  src="/images/split-editorial.jpg"
                  alt="Deep navy double-breasted blazer and wide-leg trousers on a walnut and brass rack beside a crimson leather handbag on travertine"
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover object-[50%_20%]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 3. What We Sell (Crisp White Gallery Grid) */}
        <section id="collections" className={`scroll-mt-20 bg-white md:scroll-mt-24 ${sectionSpacing}`}>
          <div className="site-container">
            <div className="border-b border-gray-300 pb-6 md:pb-8">
              <h2 className="display-heading text-[clamp(2.4rem,4.6vw,4.4rem)] text-primary-500">
                WHAT WE{" "}
                <span className="display-italic text-secondary-500">SELL.</span>
              </h2>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 md:mt-10 lg:grid-cols-3 lg:gap-6">
              {DEPARTMENTS.map((dept) => (
                <article
                  key={dept.title}
                  className="relative aspect-[4/5] overflow-hidden bg-gray-200"
                >
                  <Image
                    src={dept.image}
                    alt={dept.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className={`object-cover ${
                      dept.featured ? "object-top" : "object-[50%_22%]"
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-primary-950/95 via-primary-950/20 to-transparent"
                  />

                  {dept.featured && (
                    <div className="absolute left-4 top-4">
                      <span className="inline-flex bg-gray-50 px-3 py-2 text-xs font-semibold text-primary-500">
                        Featured category
                      </span>
                    </div>
                  )}

                  <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-8">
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
        <section id="bulk" className={`scroll-mt-20 bg-gray-200 md:scroll-mt-24 ${sectionSpacing}`}>
          <div className="site-container grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 xl:gap-24">
            <div className="relative grid grid-cols-2 items-start gap-4 sm:gap-6">
              <div className="relative aspect-[3/4] overflow-hidden bg-white">
                <Image
                  src="/images/cat-bags.jpg"
                  alt="Crimson crossbody bag and deep navy leather tote"
                  fill
                  sizes="(max-width: 1024px) 50vw, 28vw"
                  className="object-cover object-center"
                />
              </div>
              <div className="relative mt-8 aspect-[3/4] overflow-hidden bg-white sm:mt-12">
                <Image
                  src="/images/cat-shoes.jpg"
                  alt="Deep navy leather loafers and crimson heeled sandal"
                  fill
                  sizes="(max-width: 1024px) 50vw, 28vw"
                  className="object-cover object-center"
                />
              </div>
              <div className="absolute bottom-4 left-4 bg-white px-4 py-2 text-xs font-semibold text-primary-500 sm:bottom-6 sm:left-6">
                Open for trade &amp; bulk orders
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
                <li className="flex items-center justify-between gap-4 py-4 text-sm">
                  <span className="font-semibold text-primary-500">Steady Stock</span>
                  <span className="text-right text-gray-600">Kids, women, men &amp; extras</span>
                </li>
                <li className="flex items-center justify-between gap-4 py-4 text-sm">
                  <span className="font-semibold text-primary-500">Pricing</span>
                  <span className="text-right text-gray-600">The best prices on quality fashion</span>
                </li>
                <li className="flex items-center justify-between gap-4 py-4 text-sm">
                  <span className="font-semibold text-primary-500">Nationwide Dispatch</span>
                  <span className="text-right text-gray-600">Lagos, Abuja &amp; all states</span>
                </li>
              </ul>

              <div className="mt-8">
                <a
                  href="#connect"
                  className={sectionAction}
                >
                  <span>Contact for bulk orders</span>
                  <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.5} />
                </a>
              </div>
            </div>
          </div>
        </section>

        <section
          id="connect"
          className={`scroll-mt-20 bg-primary-900 text-white md:scroll-mt-24 ${sectionSpacing}`}
        >
          <div className="site-container">
            <div className="border-b border-white/12 pb-6 md:pb-8">
              <h2 className="display-heading text-[clamp(2.4rem,4.8vw,4.6rem)] text-white">
                CONNECT{" "}
                <span className="display-italic text-secondary-400">
                  WITH US.
                </span>
              </h2>
            </div>

            <div className="mt-8 grid gap-4 md:mt-10 lg:grid-cols-[1.35fr_0.65fr] lg:gap-6">
              <div className="grid gap-4 sm:grid-cols-2">
                {STORE_INFO.socials.map((item) => {
                  const Icon = SOCIAL_ICONS[item.platform] || Send;
                  return (
                    <a
                      key={item.platform}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`${contactPanel} transition-colors hover:border-white/30 hover:bg-white/8`}
                    >
                      <div className="flex items-center gap-3 text-sm font-medium text-white/80">
                        <Icon aria-hidden="true" className={contactIcon} strokeWidth={1.5} />
                        {item.platform}
                        <ArrowUpRight aria-hidden="true" className="ml-auto size-[18px] text-white/65" strokeWidth={1.5} />
                      </div>
                      <p className="mt-4 font-display text-base font-semibold wrap-anywhere">
                        {item.handle}
                      </p>
                      <p className="mt-1 text-sm text-white/70">{item.note}</p>
                    </a>
                  );
                })}

                <div className={`${contactPanel} sm:col-span-2`}>
                  <div className="flex items-center gap-3">
                    <Phone aria-hidden="true" className={contactIcon} strokeWidth={1.5} />
                    <div>
                      <p className="text-sm font-semibold text-white">
                        Phone numbers
                      </p>
                      <p className="text-sm text-white/70">
                        Calls &amp; WhatsApp
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-4 border-t border-white/12 pt-5 sm:grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] sm:gap-6">
                    {STORE_INFO.phones.map((entry) => (
                      <div
                        key={entry.number}
                        className="flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-xs font-medium text-white/75">
                            {entry.label}
                          </p>
                          <a
                            href={entry.href}
                            className="mt-1 inline-block font-display text-base font-bold text-white transition-colors hover:text-accent-200 tabular-nums sm:text-lg"
                          >
                            {entry.display}
                          </a>
                        </div>
                        <CopyButton value={entry.number} label="Copy" className="min-h-10 shrink-0" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div id="bank" className="flex scroll-mt-24 flex-col justify-between rounded-xl border border-white/18 bg-primary-800 p-5 sm:p-6">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <Landmark aria-hidden="true" className={contactIcon} strokeWidth={1.5} />
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-success-200">
                      <BadgeCheck aria-hidden="true" className="size-3.5" strokeWidth={2} />
                      <span>Official</span>
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-2xl font-semibold text-white">
                    Bank account details
                  </h3>

                  <dl className="mt-6 space-y-4 border-t border-white/12 pt-6 text-sm">
                    <div>
                      <dt className="text-xs font-medium text-white/75">
                        Bank name
                      </dt>
                      <dd className="mt-1 font-semibold text-white">
                        {STORE_INFO.bankAccount.bankName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-white/75">
                        Account name
                      </dt>
                      <dd className="mt-1 font-semibold text-white">
                        {STORE_INFO.bankAccount.accountName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-white/75">
                        Account number
                      </dt>
                      <dd className="mt-1 flex items-center justify-between gap-3">
                        <span className="font-display text-xl font-semibold text-white tabular-nums">
                          {STORE_INFO.bankAccount.accountNumber}
                        </span>
                        <CopyButton
                          value={STORE_INFO.bankAccount.accountNumber}
                          label="Copy"
                          className="min-h-10 shrink-0"
                        />
                      </dd>
                    </div>
                  </dl>
                </div>

                <p className="mt-6 border-t border-white/12 pt-5 text-sm leading-relaxed text-white/70">
                  {STORE_INFO.bankAccount.note}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* 6. Elevated Framed Deep-Midnight Footer */}
      <StorefrontFooter isComingSoon />
      <WhatsAppFloat />
    </div>
  );
}
