import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, Star } from "lucide-react";
import { WhyChooseSection } from "@/components/storefront/WhyChooseSection";
import { STORE_INFO } from "@/lib/constants";
import { catalogApi } from "@/services/catalog-api";

export const metadata = {
  title: "About Us | Humaiddan Stores",
  description:
    "Nigeria's wholesale fashion hub based in Abulegba, Lagos. 100% brand-new stock across curated fashion categories with nationwide delivery.",
};

const STATS = [
  { value: "100%", label: "Brand-new stock", detail: "Never thrift or okrika" },
  { value: "Curated", label: "Categories", detail: "Ready-to-resell products" },
  { value: "Lagos", label: "Physical warehouse", detail: "Abulegba, Ekoro Road" },
  { value: "36+", label: "States covered", detail: "Nationwide park delivery" },
];

const STORY_FACTS = [
  {
    term: "Who we serve",
    detail: "Boutique owners, online vendors and first-time fashion sellers",
  },
  {
    term: "What we stock",
    detail: "Ladies wear, dresses, jeans, shirts, kidswear, bags and shoes",
  },
  {
    term: "How we sell",
    detail: "Wholesale packs with the price per piece shown upfront",
  },
];

const TRADE_STEPS = [
  {
    num: "01",
    title: "Choose your products",
    desc: "Every listing shows the pack total and the price per piece, so you know your margin before you add anything to your cart.",
  },
  {
    num: "02",
    title: "Pay by bank transfer",
    desc: "Transfer to our business account and upload your receipt at checkout. We confirm every payment before your order is packed.",
  },
  {
    num: "03",
    title: "Pick a delivery option",
    desc: "Collect free from our warehouse, book a Lagos dispatch rider, or send interstate by park delivery. We confirm the cost with you first.",
  },
  {
    num: "04",
    title: "Receive and resell",
    desc: "Your brand-new stock leaves our Lagos warehouse packed and ready for your shelves, your page or your next market day.",
  },
];

function Eyebrow({ children }) {
  return (
    <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-800">
      <span aria-hidden="true" className="h-px w-8 bg-accent-600" />
      <span>{children}</span>
    </p>
  );
}

export default async function AboutPage() {
  const [reviewsData, categoriesData] = await Promise.all([
    catalogApi.getPublishedReviews(),
    catalogApi.getCategories(),
  ]);
  const publishedReviews = reviewsData.slice(0, 3);
  const featuredCategories = categoriesData.slice(0, 3);
  const stats = STATS.map((item) =>
    item.label === "Categories" && categoriesData.length > 0
      ? { ...item, value: String(categoriesData.length) }
      : item
  );
  const avgRating = publishedReviews.length
    ? (
        publishedReviews.reduce((sum, r) => sum + r.rating, 0) /
        publishedReviews.length
      ).toFixed(1)
    : "5.0";

  return (
    <div className="bg-white">
      {/* 1. Full-Bleed Editorial Campaign Hero (100vh incl. top nav + bottom stats strip) */}
      <section className="relative flex min-h-[calc(100vh-104px)] flex-col overflow-hidden bg-primary-950 text-white supports-[height:100svh]:min-h-[calc(100svh-104px)] sm:min-h-[calc(100vh-126px)] sm:supports-[height:100svh]:min-h-[calc(100svh-126px)]">
        <Image
          src="/images/hero-campaign.jpg"
          alt="Curated burgundy dress, navy blazer, crisp white shirt, leather bag, and loafers on a travertine plinth"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_center] sm:object-[68%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-primary-950/95 via-primary-950/80 via-48% to-primary-950/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-primary-950/85 via-transparent to-primary-950/20 lg:hidden"
        />

        <div className="site-container relative z-10 flex flex-1 flex-col justify-center py-9 sm:py-12 lg:py-16">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-300">
              <span aria-hidden="true" className="h-px w-8 bg-accent-400" />
              <span>About Humaiddan Stores</span>
            </p>
            <h1 className="display-heading mt-6 text-[clamp(2.15rem,5vw,4.35rem)] leading-[1.14] tracking-[-0.03em] text-white sm:leading-[1.1]">
              <span className="block">Quality fashion.</span>
              <span className="display-italic mt-1 block text-secondary-300">
                Sold in bulk.
              </span>
            </h1>
            <p className="mt-7 max-w-[30rem] text-base leading-[1.75] text-white/80 sm:text-[17px]">
              We source brand-new clothing, bags and shoes, pack them in
              10-piece bundles and show the price of every piece, so boutique
              owners and online sellers across Nigeria can restock with
              confidence.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-10 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-7 sm:gap-y-4">
              <Link
                href="/shop"
                className="press-scale inline-flex min-h-12 w-full items-center justify-center gap-2.5 bg-accent-500 px-7 text-[11px] font-bold uppercase tracking-[0.15em] text-primary-950 transition-colors hover:bg-accent-400 sm:w-auto"
              >
                <span>Shop All Products</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-11 w-fit items-center gap-1.5 border-b border-white/50 pb-0.5 text-[11px] font-bold uppercase tracking-[0.15em] text-white transition-colors hover:border-secondary-300 hover:text-secondary-300 sm:min-h-12"
              >
                <span>Contact Our Team</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Architectural Stats Strip anchored flush inside the 100vh fold */}
        <div className="relative z-10 shrink-0 border-t border-accent-500/20 bg-primary-900/86 backdrop-blur-md">
          <div className="site-container grid grid-cols-2 divide-white/12 lg:grid-cols-4 lg:divide-x">
            {stats.map((item, idx) => (
              <div
                key={item.label}
                className={`py-4 sm:py-6 ${
                  idx >= 2 ? "border-t border-white/12 lg:border-t-0" : ""
                } ${
                  idx % 2 === 1
                    ? "border-l border-white/12 pl-5 lg:pl-8"
                    : "pr-5 lg:pr-8"
                } ${idx > 0 ? "lg:px-8" : "lg:pl-0"}`}
              >
                <p className="font-display text-2xl font-bold tracking-[-0.03em] text-accent-300 tabular-nums sm:text-[2rem] sm:leading-none">
                  {item.value}
                </p>
                <p className="mt-2 text-[13px] font-semibold text-white sm:mt-3 sm:text-sm">
                  {item.label}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-white/60">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Our story */}
      <section className="bg-white py-10 sm:py-24 lg:py-32">
        <div className="site-container grid items-center gap-6 sm:gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-20 xl:gap-28">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gray-100 sm:aspect-[4/5]">
            <Image
              src="/images/split-editorial.jpg"
              alt="Tailored navy suit beside a crimson leather bag at Humaiddan Stores"
              fill
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="object-cover object-[50%_20%]"
            />
          </div>

          <div className="max-w-xl">
            <Eyebrow>Our story</Eyebrow>
            <h2 className="display-heading mt-5 text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.15] text-primary-500 sm:leading-[1.12]">
              <span className="block">Here to help</span>
              <span className="display-italic mt-0.5 block text-secondary-500">
                you sell.
              </span>
            </h2>
            <p className="mt-5 font-display text-lg font-medium leading-[1.5] tracking-[-0.01em] text-primary-950 sm:mt-8 sm:text-[1.4rem] sm:leading-[1.52]">
              {STORE_INFO.name} exists so that anyone selling fashion in
              Nigeria can buy brand-new stock in bulk without guesswork.
            </p>
            <p className="mt-5 hidden text-base leading-[1.8] text-gray-600 sm:block">
              From Amazon ladies wear and pleated dresses to adult jeans,
              vintage shirts, round necks, kidswear, bags and shoes, every
              bundle is picked to sell quickly and leave room for profit.
              Whether you are opening your first store or restocking every
              week, the process stays simple: honest photos, clear per-piece
              prices and steady stock from our Lagos warehouse.
            </p>

            <dl className="mt-6 divide-y divide-gray-200 border-y border-gray-200 sm:mt-10">
              {STORY_FACTS.map((fact) => (
                <div
                  key={fact.term}
                  className="grid gap-0.5 py-3 sm:grid-cols-[9rem_1fr] sm:gap-6 sm:py-5"
                >
                  <dt className="text-sm font-semibold text-primary-950">
                    {fact.term}
                  </dt>
                  <dd className="text-sm leading-6 text-gray-600">{fact.detail}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* 3. How buying works */}
      <section className="border-y border-gray-200 bg-[#FAF9F7] py-12 sm:py-24 lg:py-32">
        <div className="site-container grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20 xl:gap-28">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <Eyebrow>How we trade</Eyebrow>
            <h2 className="display-heading mt-5 text-[clamp(2rem,3.8vw,3.25rem)] leading-[1.15] text-primary-500 sm:leading-[1.12]">
              <span className="block">From cart to</span>
              <span className="display-italic mt-0.5 block text-secondary-500">
                your shelf.
              </span>
            </h2>
            <p className="mt-4 hidden max-w-sm text-base leading-[1.8] text-gray-600 sm:mt-7 sm:block">
              Four steps, the same for your first order and your weekly
              restock. Nothing is packed until payment is confirmed and nothing
              is sent until delivery is agreed.
            </p>
            <Link
              href="/shipping"
              className="mt-5 inline-flex min-h-10 items-center gap-2 border-b border-primary-500/30 text-sm font-semibold text-primary-500 transition-colors hover:border-primary-500 sm:mt-8 sm:min-h-11"
            >
              <span>Read the shipping guide</span>
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <ol className="border-t border-gray-300/80">
            {TRADE_STEPS.map((step) => (
              <li
                key={step.num}
                className="grid grid-cols-[2.25rem_1fr] gap-3 border-b border-gray-300/80 py-5 sm:grid-cols-[4.5rem_1fr] sm:gap-6 sm:py-10"
              >
                <span className="font-display text-lg font-semibold leading-7 text-accent-700 tabular-nums sm:text-2xl sm:leading-9">
                  {step.num}
                </span>
                <div>
                  <h3 className="font-display text-base font-semibold leading-6 tracking-[-0.01em] text-primary-950 sm:text-2xl sm:leading-9">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 max-w-lg text-sm leading-[1.65] text-gray-600 sm:mt-3 sm:text-base sm:leading-[1.75]">
                    {step.desc}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 4. Why choose Humaiddan Stores */}
      <WhyChooseSection />

      {/* 5. Founder note (Centered with generous breathing room & subtle pattern) */}
      <section className="relative overflow-hidden bg-primary-950 py-14 text-white sm:py-32 lg:py-40">
        {/* Subtle Architectural Hairline Pattern */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #e3b956 1px, transparent 0)",
            backgroundSize: "32px 32px",
          }}
        />
        {/* Soft Centered Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500/[0.08] blur-3xl"
        />

        <div className="site-container relative z-10 mx-auto max-w-4xl text-center">
          <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-accent-300">
            <span aria-hidden="true" className="h-px w-8 bg-accent-400/70" />
            <span>From our founder</span>
            <span aria-hidden="true" className="h-px w-8 bg-accent-400/70" />
          </p>

          <figure className="mt-7 sm:mt-12">
            <blockquote className="font-display text-[clamp(1.4rem,3.8vw,3.15rem)] font-semibold leading-[1.28] tracking-[-0.025em] text-white sm:leading-[1.24]">
              <span aria-hidden="true" className="text-accent-300">
                &ldquo;
              </span>
              {STORE_INFO.ceoIntro}
              <span aria-hidden="true" className="text-accent-300">
                &rdquo;
              </span>
            </blockquote>

            <figcaption className="mt-8 flex flex-col items-center gap-2.5 sm:mt-14 sm:gap-3">
              <span className="flex size-11 items-center justify-center rounded-full border border-accent-400/50 bg-primary-900 font-display text-xs font-semibold text-accent-300 sm:size-12 sm:text-sm">
                HM
              </span>
              <div>
                <p className="text-sm font-semibold text-white">
                  Founder and CEO
                </p>
                <p className="mt-0.5 text-xs text-white/60 sm:text-sm">
                  {STORE_INFO.name}, Lagos
                </p>
              </div>
            </figcaption>

            <p className="mx-auto mt-10 hidden max-w-xl border-t border-white/12 pt-8 text-base leading-[1.8] text-white/68 sm:block">
              That promise shapes how we work with every buyer: quality stock,
              honest advice on what sells, and support as your business grows
              from one bundle to many.
            </p>
          </figure>
        </div>
      </section>

      {/* 6. World-Class Reseller Reviews (Soft Stone Canvas + Elevated White Cards) */}
      <section className="border-t border-gray-200/80 bg-[#F7F6F3] py-12 sm:py-28 lg:py-32">
        <div className="site-container">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5 border-b border-gray-300/70 pb-6 sm:pb-8">
            <div>
              <Eyebrow>Trusted across Nigeria</Eyebrow>
              <h2 className="display-heading mt-3 text-[clamp(1.9rem,4vw,3.25rem)] text-primary-500">
                WHAT RESELLERS{" "}
                <span className="display-italic text-secondary-500">SAY.</span>
              </h2>
            </div>

            <div className="inline-flex items-center gap-3.5 rounded-full border border-gray-200/90 bg-white px-5 py-2.5 shadow-xs">
              <div className="flex gap-0.5 text-accent-500" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} className="size-4 fill-current" />
                ))}
              </div>
              <span className="h-4 w-px bg-gray-200" aria-hidden="true" />
              <span className="font-display text-sm font-extrabold text-primary-950 tabular-nums">
                {avgRating}
                <span className="font-sans text-xs font-medium text-gray-500">
                  {" "}
                  / 5 rating
                </span>
              </span>
            </div>
          </div>

          <div className="no-scrollbar -mx-5 mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:gap-7">
            {publishedReviews.map((review) => {
              const initials = review.customerName
                .split(" ")
                .map((part) => part[0])
                .join("")
                .replace(/[^A-Za-z]/g, "")
                .slice(0, 2)
                .toUpperCase();

              return (
                <figure
                  key={review.id}
                  className="group flex w-[82vw] max-w-[320px] shrink-0 snap-start flex-col rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_18px_48px_-34px_rgba(18,42,107,0.18)] transition-all duration-300 hover:-translate-y-1 hover:border-accent-300/90 hover:shadow-[0_26px_60px_-32px_rgba(18,42,107,0.28)] sm:w-auto sm:max-w-none sm:p-8"
                >
                  <div className="flex items-start justify-between gap-4">
                    <span
                      aria-hidden="true"
                      className="font-display text-5xl font-bold leading-[0.65] text-accent-400/75 select-none"
                    >
                      &ldquo;
                    </span>
                    <div className="flex items-center gap-1.5 pt-1">
                      <div
                        className="flex gap-0.5 text-accent-500"
                        role="img"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {Array.from({ length: review.rating }).map((_, idx) => (
                          <Star
                            aria-hidden="true"
                            key={idx}
                            className="size-3.5 fill-current"
                          />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-primary-950 tabular-nums">
                        {review.rating}.0
                      </span>
                    </div>
                  </div>

                  <p className="mt-5 font-display text-[1.08rem] font-bold leading-snug tracking-[-0.015em] text-primary-950">
                    {review.title}
                  </p>
                  <blockquote className="mt-2.5 text-[14.5px] leading-[1.8] text-gray-600">
                    {review.comment}
                  </blockquote>

                  {review.productName && (
                    <div className="mb-6 mt-5">
                      <span className="inline-flex rounded-full border border-gray-200 bg-[#FAF9F7] px-3 py-1 text-[11px] font-medium text-gray-600">
                        Product: {review.productName}
                      </span>
                    </div>
                  )}

                  <figcaption
                    className={`flex items-center justify-between gap-3 border-t border-gray-100 pt-5 ${
                      review.productName ? "mt-auto" : "mt-auto pt-5"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-500 font-display text-[11px] font-bold tracking-[0.04em] text-white ring-2 ring-accent-200/70"
                      >
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-primary-950">
                          {review.customerName}
                        </p>
                        <p className="text-xs text-gray-500">{review.location}</p>
                      </div>
                    </div>
                    {review.verified && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-[10.5px] font-semibold text-success-700 ring-1 ring-success-200/80">
                        <BadgeCheck aria-hidden="true" className="size-3.5" />
                        <span>Verified</span>
                      </span>
                    )}
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </div>
      </section>

      {/* 7. Elevated Light Explore Our Collections Band */}
      <section className="overflow-hidden border-t border-gray-200 bg-white py-14 sm:py-24 lg:py-28">
        <div className="site-container grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 xl:gap-24">
          <div className="max-w-xl">
            <Eyebrow>Curated Wholesale Stock</Eyebrow>
            <h2 className="display-heading mt-4 text-[clamp(2rem,4vw,3.4rem)] leading-[1.12] text-primary-500">
              EXPLORE OUR{" "}
              <span className="display-italic text-secondary-500">
                COLLECTIONS.
              </span>
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-[1.8] text-gray-600 sm:mt-5 sm:text-base">
              Fresh wholesale fashion spanning everyday staples and standout
              styles, inspected in Lagos and packed ready to move.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
              <Link
                href="/shop"
                className="press-scale inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0D1A3D] px-7 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary-900 sm:w-auto"
              >
                <span>Browse Products</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
              <Link
                href="/contact"
                className="inline-flex min-h-11 w-fit items-center gap-1.5 border-b border-[#0D1A3D]/30 pb-0.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#9A7A2E] hover:text-[#9A7A2E] sm:min-h-12"
              >
                <span>Contact Us</span>
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-5 sm:pb-6">
            {featuredCategories.map((item, idx) => (
              <Link
                key={item.slug}
                href={`/categories/${item.slug}`}
                className={`group relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#0D1A3D] shadow-[0_18px_36px_-22px_rgba(13,26,61,0.3)] ring-1 ring-black/5 transition-all duration-300 hover:shadow-[0_26px_48px_-22px_rgba(13,26,61,0.42)] ${
                  idx === 1 ? "sm:translate-y-6" : ""
                }`}
              >
                <Image
                  src={item.image}
                  alt={item.name}
                  fill
                  sizes="(max-width: 1024px) 33vw, 22vw"
                  className="editorial-zoom object-cover object-[50%_20%]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#071129]/88 via-[#071129]/24 via-45% to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2.5px] origin-left scale-x-0 bg-[#EAD08B] transition-transform duration-500 ease-out group-hover:scale-x-100"
                />
                <div className="absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2 sm:inset-x-4 sm:bottom-4">
                  <span className="font-display text-[11.5px] font-semibold leading-tight text-white sm:text-sm">
                    {item.shortLabel || item.name}
                  </span>
                  <span className="hidden size-7 shrink-0 items-center justify-center rounded-full bg-white/95 text-[#0D1A3D] transition-all duration-300 group-hover:scale-105 group-hover:bg-[#EAD08B] sm:inline-flex">
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
