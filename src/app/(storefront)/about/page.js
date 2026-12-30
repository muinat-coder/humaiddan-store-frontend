import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Landmark,
  PackageCheck,
  ShoppingBag,
  Star,
  Truck,
} from 'lucide-react';
import { WhyChooseSection } from '@/components/storefront/WhyChooseSection';
import { CategoryStripCarousel } from '@/components/storefront/CategoryStripCarousel';
import { Eyebrow as SharedEyebrow } from '@/components/shared/Eyebrow';
import { STORE_INFO } from '@/lib/constants';
import { CORE_SEO_KEYWORDS } from '@/lib/sourcing-guides';
import { catalogApi } from '@/services/catalog-api';

export const metadata = {
  title: 'About Humaiddan Stores | Wholesale Fashion Lagos',
  description:
    'Wholesale fashion shop in Abule Egba, Lagos supplying brand-new bundles, PatPat bales, ladies polo, night wears, dresses, jeans, bags and shoes.',
  keywords: CORE_SEO_KEYWORDS,
  alternates: {
    canonical: '/about',
  },
  openGraph: {
    title:
      'About Humaiddan Stores | Wholesale Fashion Store in Lagos, Nigeria',
    description:
      "Brand-new wholesale clothing bundles and bales in Abule Egba, Lagos: ladies wear, men's wear, kidswear, dresses, denim, bags, shoes, plus PatPat, ladies polo shirts, and night wears shipped nationwide.",
    url: '/about',
    type: 'website',
    images: ['/images/hero-campaign.webp'],
  },
  twitter: {
    card: 'summary_large_image',
    title:
      'About Humaiddan Stores | Wholesale Fashion Store in Lagos, Nigeria',
    description:
      "Brand-new wholesale clothing bundles and bales in Abule Egba, Lagos: ladies wear, men's wear, kidswear, dresses, denim, bags, shoes, plus PatPat, ladies polo shirts, and night wears shipped nationwide.",
    images: ['/images/hero-campaign.webp'],
  },
};

const STATS = [
  { value: '100%', label: 'Brand-new stock', detail: 'Never thrift or okrika' },
  { value: 'Curated', label: 'Categories', detail: 'Ready-to-resell products' },
  {
    value: 'Lagos',
    label: 'Physical shop',
    detail: 'Abule Egba, Ekoro Road',
  },
  { value: '36+', label: 'States covered', detail: 'Nationwide park delivery' },
];

const STORY_STOCK_LINKS = [
  { label: 'PatPat wholesale', href: '/shop?q=pat+pat', featured: true },
  { label: 'Ladies polo', href: '/shop?q=polo', featured: true },
  { label: 'Night wears', href: '/shop?q=night+wears', featured: true },
  { label: 'Children mix wears', href: '/shop?q=children+mix' },
  { label: 'Amazon ladies wears', href: '/categories/amazon-ladies-wears' },
  { label: 'Ladies dresses', href: '/categories/ladies-dresses' },
  { label: 'Adult jeans', href: '/categories/adult-jeans' },
  { label: 'Vintage shirts', href: '/categories/unisex-vintage-shirt' },
  { label: 'Round necks', href: '/categories/unisex-round-neck' },
  { label: 'Bags & shoes', href: '/shop?category=bags' },
];

const STORY_FACTS = [
  {
    term: 'Who we serve',
    detail: 'Boutique owners, online vendors, and resellers across Nigeria',
  },
  {
    term: 'How we sell',
    detail: 'Brand-new 10-piece wholesale bundles with clear per-piece pricing',
  },
];

const TRADE_STEPS = [
  {
    num: '01',
    icon: ShoppingBag,
    iconClass: 'bg-primary-50 text-primary-500 ring-1 ring-primary-100',
    title: 'Choose your products',
    desc: 'Every listing shows the pack total and the price per piece, so you know your margin before you add anything to your cart.',
  },
  {
    num: '02',
    icon: Landmark,
    iconClass: 'bg-accent-50 text-accent-800 ring-1 ring-accent-200',
    title: 'Pay by bank transfer',
    desc: 'Transfer to our business account and upload your receipt at checkout. We confirm every payment before your order is packed.',
  },
  {
    num: '03',
    icon: Truck,
    iconClass: 'bg-secondary-50 text-secondary-500 ring-1 ring-secondary-100',
    title: 'Pick a delivery option',
    desc: 'Collect free from our shop, book a Lagos dispatch rider, or send interstate by park delivery. We confirm the cost with you first.',
  },
  {
    num: '04',
    icon: PackageCheck,
    iconClass: 'bg-success-50 text-success-700 ring-1 ring-success-200',
    title: 'Receive and resell',
    desc: 'Your brand-new stock leaves our Lagos warehouse packed and ready for your shelves, your page or your next market day.',
  },
];

function Eyebrow({ children }) {
  return <SharedEyebrow>{children}</SharedEyebrow>;
}

const SHOW_ABOUT_REVIEWS = false;

export default async function AboutPage() {
  const [reviewsData, categoriesData] = await Promise.all([
    SHOW_ABOUT_REVIEWS ? catalogApi.getPublishedReviews() : Promise.resolve([]),
    catalogApi.getCategories(),
  ]);
  const allReviews = Array.isArray(reviewsData) ? reviewsData : [];
  const publishedReviews = allReviews.slice(0, 3);
  const allCategories = Array.isArray(categoriesData) ? categoriesData : [];
  const flaggedFeatured = allCategories.filter((c) => c.featured === true);
  const featuredCategories =
    flaggedFeatured.length > 0 ? flaggedFeatured : allCategories;
  const stats = STATS.map((item) =>
    item.label === 'Categories' && allCategories.length > 0
      ? { ...item, value: String(allCategories.length) }
      : item,
  );
  const avgRating = allReviews.length
    ? (
        allReviews.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) /
        allReviews.length
      ).toFixed(1)
    : null;

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || 'https://www.humaiddanstore.com'
  ).replace(/\/$/, '');
  const organizationJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ClothingStore',
    name: STORE_INFO.name,
    url: `${siteUrl}/about`,
    image: `${siteUrl}/images/hero-campaign.webp`,
    description: metadata.description,
    telephone: '+2349064657602',
    email: STORE_INFO.email,
    openingHours: 'Mo-Fr 09:00-18:00',
    hasMap: STORE_INFO.mapsUrl,
    geo: {
      '@type': 'GeoCoordinates',
      latitude: STORE_INFO.coordinates.lat,
      longitude: STORE_INFO.coordinates.lng,
    },
    sameAs: STORE_INFO.socials.map((s) => s.url).filter(Boolean),
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'No 89, Transformer Agbelekale, Ekoro Road, Abule Egba',
      addressLocality: 'Lagos',
      addressRegion: 'Lagos',
      addressCountry: 'NG',
    },
    areaServed: 'Nigeria',
    knowsAbout: [
      'Wholesale fashion Nigeria',
      'Wholesale clothing Lagos',
      'Brand-new clothing bundles and bales',
      'Ladies dresses wholesale Nigeria',
      'Adult jeans wholesale Lagos',
      'Vintage shirts and round neck tees wholesale',
      'Wholesale bags and shoes Lagos',
      'Children mix wears',
      'Where can I buy PatPat in Nigeria',
      'PatPat wholesale Nigeria',
      'PatPat bale supplier Lagos',
      'Ladies polo wholesale Nigeria',
      'Wholesale ladies polo shirts Lagos',
      'Night wears wholesale Nigeria',
      'Wholesale night wears Lagos',
    ],
    ...(allReviews.length > 0 && avgRating
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: Number(avgRating),
            reviewCount: allReviews.length,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  return (
    <div className="bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      {/* 1. Full-Bleed Editorial Campaign Hero (100vh incl. top nav + bottom stats strip) */}
      <section data-pos-hero className="relative flex min-h-[calc(100vh-104px)] flex-col overflow-hidden bg-primary-950 text-white supports-[height:100svh]:min-h-[calc(100svh-104px)] sm:min-h-[calc(100vh-126px)] sm:supports-[height:100svh]:min-h-[calc(100svh-126px)]">
        <Image
          src="/images/hero-campaign.webp"
          alt="Wholesale burgundy dress, navy blazer, white shirt, and bag"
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
            <SharedEyebrow tone="dark">About Humaiddan Stores</SharedEyebrow>
            <h1 className="display-heading mt-6 text-[clamp(2.15rem,5vw,4.35rem)] leading-[1.14] tracking-[-0.03em] text-white sm:leading-[1.1]">
              <span className="block">Quality fashion.</span>
              <span className="display-italic mt-1 block text-secondary-300">
                Sold in bulk.
              </span>
            </h1>
            <p className="mt-5 max-w-[30rem] text-base leading-[1.7] text-white/80 sm:mt-6 sm:text-[17px]">
              Your trusted wholesale fashion store in Abule Egba, Lagos,
              stocking 100% brand-new dresses, jeans, shirts, kidswear, bags,
              and shoes alongside fast-moving PatPat bales, cotton ladies polo
              shirts, and night wears.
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
          <div className="site-container grid grid-cols-2 divide-white/12 md:grid-cols-4 md:divide-x">
            {stats.map((item, idx) => (
              <div
                key={item.label}
                className={`py-4 sm:py-6 ${
                  idx >= 2 ? 'border-t border-white/12 md:border-t-0' : ''
                } ${
                  idx % 2 === 1
                    ? 'border-l border-white/12 pl-5 md:pl-6 lg:pl-8'
                    : 'pr-5 md:pr-6 lg:pr-8'
                } ${idx > 0 ? 'md:px-6 lg:px-8' : 'md:pl-0'}`}
              >
                <p className="font-display text-2xl font-bold tracking-[-0.03em] text-accent-300 tabular-nums sm:text-[2rem] sm:leading-none">
                  {item.value}
                </p>
                <p className="mt-2 text-[13px] font-semibold text-white sm:mt-3 sm:text-sm">
                  {item.label}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-white/60">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Our story */}
      <section className="bg-white py-10 sm:py-20 lg:py-24">
        <div className="site-container grid items-center gap-6 sm:gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16 xl:gap-24 2xl:gap-28">
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-gray-100 sm:aspect-[4/5]">
            <Image
              src="/images/split-editorial.webp"
              alt="Wholesale PatPat bales, ladies polo shirts, and night wears at Humaiddan Stores Lagos"
              fill
              sizes="(max-width: 1024px) 100vw, 48vw"
              className="object-cover object-[50%_20%]"
            />
          </div>

          <div className="max-w-xl">
            <Eyebrow>Our story</Eyebrow>
            <h2 className="display-heading mt-4 text-[clamp(2rem,3.6vw,3.1rem)] leading-[1.08] tracking-[-0.028em] text-primary-500">
              <span className="block">Built for smart</span>
              <span className="display-italic mt-0.5 block text-secondary-500">
                Nigerian resellers.
              </span>
            </h2>
            <p className="mt-6 text-[16px] leading-[1.72] tracking-[-0.006em] text-gray-700 sm:text-[17px]">
              {STORE_INFO.name} is a full wholesale fashion store based in Abule
              Egba, Lagos built for Nigerian boutique owners, online vendors,
              and resellers. From dresses, denim, vintage shirts, bags, and
              shoes to high-demand lines like PatPat wholesale bales, fitted
              ladies polo shirts, and night wears, every pack is
              100% brand new with honest photos and clear per-piece pricing.
            </p>

            <dl className="mt-8 divide-y divide-gray-200/90 border-y border-gray-200/90">
              <div className="grid gap-1 py-4 sm:grid-cols-[8.5rem_1fr] sm:gap-6">
                <dt className="font-display text-[13px] font-semibold tracking-[-0.005em] text-primary-950">
                  {STORY_FACTS[0].term}
                </dt>
                <dd className="text-[14.5px] leading-[1.6] text-gray-600">
                  {STORY_FACTS[0].detail}
                </dd>
              </div>

              <div className="grid gap-2.5 py-4 sm:grid-cols-[8.5rem_1fr] sm:items-start sm:gap-6">
                <dt className="font-display text-[13px] font-semibold tracking-[-0.005em] text-primary-950 sm:pt-1">
                  What we stock
                </dt>
                <dd>
                  <ul className="flex flex-wrap gap-2">
                    {STORY_STOCK_LINKS.map((item) => (
                      <li key={item.label}>
                        <Link
                          href={item.href}
                          className={`stock-link-chip group ${
                            item.featured ? 'stock-link-chip--featured' : ''
                          }`}
                        >
                          <span>{item.label}</span>
                          <ArrowUpRight
                            aria-hidden="true"
                            className="size-3 opacity-55 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>

              <div className="grid gap-1 py-4 sm:grid-cols-[8.5rem_1fr] sm:gap-6">
                <dt className="font-display text-[13px] font-semibold tracking-[-0.005em] text-primary-950">
                  {STORY_FACTS[1].term}
                </dt>
                <dd className="text-[14.5px] leading-[1.6] text-gray-600">
                  {STORY_FACTS[1].detail}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 3. How buying works */}
      <section className="border-y border-gray-200 bg-[#FAF9F7] py-14 sm:py-24 lg:py-28">
        <div className="site-container grid items-start gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-14 xl:gap-20">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <Eyebrow>How we trade</Eyebrow>
            <h2 className="display-heading mt-4 text-[clamp(2rem,3.8vw,3.2rem)] leading-[1.1] tracking-[-0.025em] text-primary-500">
              <span className="block">From cart to</span>
              <span className="display-italic mt-0.5 block text-secondary-500">
                your shelf.
              </span>
            </h2>
            <p className="mt-5 max-w-sm text-[15px] leading-[1.75] text-gray-600 sm:text-base">
              Four steps, the same for your first order and your weekly restock.
              Nothing is packed until payment is confirmed and nothing is sent
              until delivery is agreed.
            </p>
            <Link
              href="/shipping"
              className="press-scale mt-7 inline-flex min-h-11 items-center gap-2 rounded-full border border-primary-200 bg-white px-5 text-xs font-semibold text-primary-500 shadow-xs transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
            >
              <span>Read the shipping guide</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>

          <ol className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            {TRADE_STEPS.map((step) => {
              const StepIcon = step.icon;
              return (
                <li
                  key={step.num}
                  className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200/85 bg-white p-6 shadow-[0_14px_38px_-28px_rgba(18,42,107,0.18)] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-0.5 hover:border-accent-300 hover:shadow-[0_22px_48px_-28px_rgba(18,42,107,0.26)] sm:p-7"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-[2.5px] origin-left scale-x-0 bg-accent-400 transition-transform duration-300 ease-out group-hover:scale-x-100"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <span
                      className={`inline-flex size-10 items-center justify-center rounded-xl ${step.iconClass}`}
                    >
                      <StepIcon
                        className="size-[18px]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="font-display text-2xl font-extrabold leading-none tracking-[-0.03em] text-primary-100 tabular-nums transition-colors duration-300 group-hover:text-accent-400">
                      {step.num}
                    </span>
                  </div>

                  <h3 className="mt-6 font-display text-[1.08rem] font-bold leading-snug tracking-[-0.015em] text-primary-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[14px] leading-[1.7] text-gray-600">
                    {step.desc}
                  </p>
                </li>
              );
            })}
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
              'radial-gradient(circle at 1px 1px, #e3b956 1px, transparent 0)',
            backgroundSize: '32px 32px',
          }}
        />
        {/* Soft Centered Ambient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500/[0.08] blur-3xl"
        />

        <div className="site-container relative z-10 mx-auto max-w-4xl text-center">
          <SharedEyebrow tone="dark" align="center">
            From our founder
          </SharedEyebrow>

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

      {/* 6. World-Class Reseller Reviews (hidden for now via SHOW_ABOUT_REVIEWS) */}
      {SHOW_ABOUT_REVIEWS && publishedReviews.length > 0 && (
        <section className="border-t border-gray-200/80 bg-[#F7F6F3] py-12 sm:py-28 lg:py-32">
          <div className="site-container">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5 border-b border-gray-300/70 pb-6 sm:pb-8">
              <div>
                <Eyebrow>Trusted across Nigeria</Eyebrow>
                <h2 className="display-heading mt-3 text-[clamp(1.9rem,4vw,3.25rem)] text-primary-500">
                  WHAT RESELLERS{' '}
                  <span className="display-italic text-secondary-500">
                    SAY.
                  </span>
                </h2>
              </div>

              {avgRating && (
                <div className="inline-flex items-center gap-3.5 rounded-full border border-gray-200/90 bg-white px-5 py-2.5 shadow-xs">
                  <div
                    className="flex gap-0.5 text-accent-500"
                    aria-hidden="true"
                  >
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star key={idx} className="size-4 fill-current" />
                    ))}
                  </div>
                  <span className="h-4 w-px bg-gray-200" aria-hidden="true" />
                  <span className="font-display text-sm font-extrabold text-primary-950 tabular-nums">
                    {avgRating}
                    <span className="font-sans text-xs font-medium text-gray-500">
                      {' '}
                      / 5 ({allReviews.length}{' '}
                      {allReviews.length === 1 ? 'review' : 'reviews'})
                    </span>
                  </span>
                </div>
              )}
            </div>

            <div className="no-scrollbar -mx-5 mt-6 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:mt-12 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3 lg:gap-7 2xl:gap-8">
              {publishedReviews.map((review) => {
                const initials = review.customerName
                  .split(' ')
                  .map((part) => part[0])
                  .join('')
                  .replace(/[^A-Za-z]/g, '')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <figure
                    key={review.id}
                    className="group flex w-[82vw] max-w-[320px] shrink-0 snap-start flex-col rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_18px_48px_-34px_rgba(18,42,107,0.18)] transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-accent-300/90 hover:shadow-[0_26px_60px_-32px_rgba(18,42,107,0.28)] sm:w-auto sm:max-w-none sm:p-8 sm:[&:last-child]:col-span-2 lg:[&:last-child]:col-span-1"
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
                          {Array.from({ length: review.rating }).map(
                            (_, idx) => (
                              <Star
                                aria-hidden="true"
                                key={idx}
                                className="size-3.5 fill-current"
                              />
                            ),
                          )}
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
                        review.productName ? 'mt-auto' : 'mt-auto pt-5'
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
                          <p className="text-xs text-gray-500">
                            {review.location}
                          </p>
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
      )}

      {/* 7. Elevated Light Explore Our Categories Band */}
      <section className="overflow-hidden border-t border-gray-200 bg-white py-12 sm:py-20 lg:py-24">
        <div className="site-container grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 xl:gap-24">
          <div className="max-w-xl">
            <Eyebrow>Curated Wholesale Stock</Eyebrow>
            <h2 className="display-heading mt-4 text-[clamp(2rem,4vw,3.3rem)] leading-[1.12] text-primary-500">
              EXPLORE OUR{' '}
              <span className="display-italic text-secondary-500">
                CATEGORIES.
              </span>
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-[1.75] text-gray-600 sm:mt-5 sm:text-base">
              Shop PatPat wholesale bundles and bales, cotton ladies polo
              shirts, night wears, children mix wears, adult denim,
              dresses, and vintage shirts, inspected in Abule Egba, Lagos and
              ready to ship nationwide.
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

          <CategoryStripCarousel categories={featuredCategories} />
        </div>
      </section>
    </div>
  );
}
