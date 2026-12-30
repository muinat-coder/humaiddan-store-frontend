import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { catalogApi } from "@/services/catalog-api";
import { STORE_INFO } from "@/lib/constants";
import { CORE_SEO_KEYWORDS, SOURCING_GUIDES } from "@/lib/sourcing-guides";
import { EditorialHero } from "@/components/storefront/EditorialHero";
import { MobileQuickSearchBar } from "@/components/storefront/MobileQuickSearchBar";
import { CollectionsShowcase } from "@/components/storefront/CollectionsShowcase";
import { LagosDeliverySection } from "@/components/storefront/LagosDeliverySection";
import { RecentlyViewedSection } from "@/components/storefront/RecentlyViewedSection";
import { ComingSoonProductsSection } from "@/components/storefront/ComingSoonProductsSection";
import { SourcingGuideCarousel } from "@/components/storefront/SourcingGuideCarousel";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Eyebrow } from "@/components/shared/Eyebrow";

export const metadata = {
  title:
    "Humaiddan Stores | Wholesale Fashion Store in Lagos, Nigeria",
  description:
    "Trusted wholesale fashion store in Abule Egba, Lagos selling brand-new clothing bundles, PatPat bales, ladies polo, night wears, bags and shoes.",
  keywords: CORE_SEO_KEYWORDS,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title:
      "Humaiddan Stores | Wholesale Fashion Store in Lagos, Nigeria",
    description:
      "Brand-new wholesale clothing bundles and bales in Abule Egba, Lagos: dresses, denim, kidswear, bags, shoes, plus PatPat, ladies polo shirts, and night wears shipped nationwide.",
    url: "/",
    type: "website",
    images: ["/images/hero-og.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "Humaiddan Stores | Wholesale Fashion Store in Lagos, Nigeria",
    description:
      "Shop brand-new wholesale fashion in bulk from our Lagos shop, including PatPat bales, ladies polo shirts, night wears, dresses, jeans, bags, and shoes.",
    images: ["/images/hero-og.webp"],
  },
};

const sectionSpacing = "py-12 sm:py-16 lg:py-[clamp(4.5rem,7vw,6.5rem)]";
const sectionLink =
  "group inline-flex min-h-9 shrink-0 touch-manipulation select-none items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DCE2EE] bg-[#F5F6F8] px-3.5 text-[11.5px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white sm:min-h-10 sm:gap-2 sm:px-5 sm:text-xs";
const productGrid =
  "mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 2xl:gap-7";

export default async function StorefrontHomePage() {
  const {
    inStock: inStockProducts = [],
    newArrivals = [],
    bestSellers = [],
    comingSoon = [],
    categories = [],
  } = await catalogApi.getHomeBundle();

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.humaiddanstore.com"
  ).replace(/\/$/, "");

  const storeJsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: STORE_INFO.name,
        url: `${siteUrl}/`,
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl}/shop?q={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "ClothingStore",
        name: STORE_INFO.name,
        url: `${siteUrl}/`,
        image: `${siteUrl}/images/hero-og.webp`,
        description: metadata.description,
        telephone: "+2349064657602",
        email: STORE_INFO.email,
        openingHours: "Mo-Fr 09:00-18:00",
        hasMap: STORE_INFO.mapsUrl,
        address: {
          "@type": "PostalAddress",
          streetAddress: "No 89, Transformer Agbelekale, Ekoro Road, Abule Egba",
          addressLocality: "Lagos",
          addressRegion: "Lagos",
          addressCountry: "NG",
        },
        areaServed: "Nigeria",
        sameAs: STORE_INFO.socials.map((s) => s.url).filter(Boolean),
        knowsAbout: [
          "Wholesale fashion Nigeria",
          "Wholesale clothing Lagos",
          "Brand-new clothing bundles and bales",
          "Ladies wear and dresses wholesale",
          "Men's wear and adult jeans wholesale",
          "Kids wear and children mix wears",
          "Wholesale bags and shoes Lagos",
          "PatPat wholesale Nigeria",
          "PatPat bale supplier Lagos",
          "Ladies polo wholesale Nigeria",
          "Night wears wholesale Nigeria",
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: SOURCING_GUIDES.flatMap((guide) =>
          guide.items.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: {
              "@type": "Answer",
              text: item.a,
            },
          }))
        ),
      },
    ],
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(storeJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      {/* 1. Hero Campaign (Exact Design + 3-Slide Heading Carousel) */}
      <EditorialHero />

      {/* 1b. Mobile Quick Search & Top Categories (hidden on tablet & desktop) */}
      <MobileQuickSearchBar />

      {/* 2. In Stock */}
      {inStockProducts.length > 0 && (
        <section className={`bg-white ${sectionSpacing}`}>
          <div className="site-container">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-accent-200 pb-4 sm:pb-6">
              <div>
                <Eyebrow>Ready To Ship</Eyebrow>
                <h2 className="display-heading mt-2 text-[clamp(1.85rem,4vw,3.4rem)] text-primary-500">
                  IN <span className="display-italic text-secondary-500">STOCK.</span>
                </h2>
              </div>
              <Link href="/shop" className={sectionLink}>
                <span>View all</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className={productGrid}>
              {inStockProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 3. Featured Categories */}
      <CollectionsShowcase categories={categories} />

      {/* 4. New Arrivals (Right above Best Sellers) */}
      {newArrivals.length > 0 && (
        <section className={`bg-white ${sectionSpacing}`}>
          <div className="site-container">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-accent-200 pb-4 sm:pb-6">
              <div>
                <Eyebrow>Just In</Eyebrow>
                <h2 className="display-heading mt-2 text-[clamp(1.85rem,4vw,3.4rem)] text-primary-500">
                  NEW{" "}
                  <span className="display-italic text-secondary-500">
                    ARRIVALS.
                  </span>
                </h2>
              </div>
              <Link href="/collections/new-arrivals" className={sectionLink}>
                <span>View all</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className={productGrid}>
              {newArrivals.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. Best Sellers (Matches New Arrivals Pattern) */}
      {bestSellers.length > 0 && (
        <section className={`bg-[#FAF9F7] ${sectionSpacing}`}>
          <div className="site-container">
            <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-accent-200 pb-4 sm:pb-6">
              <div>
                <Eyebrow>Most Loved</Eyebrow>
                <h2 className="display-heading mt-2 text-[clamp(1.85rem,4vw,3.4rem)] text-primary-500">
                  BEST{" "}
                  <span className="display-italic text-secondary-500">
                    SELLERS.
                  </span>
                </h2>
              </div>
              <Link href="/collections/best-sellers" className={sectionLink}>
                <span>Shop favorites</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className={productGrid}>
              {bestSellers.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Animated Lagos -> Nationwide Delivery */}
      <LagosDeliverySection />

      {/* 7. Recently Viewed */}
      <RecentlyViewedSection />

      {/* 8. Coming Soon Products (Backend-driven; hidden when empty) */}
      <ComingSoonProductsSection products={comingSoon} />

      {/* 9. Wholesale CTA Band (Patterned Editorial Redesign) */}
      <section className="relative overflow-hidden bg-primary-950 px-5 py-12 text-white sm:py-28 md:py-32">
        {/* Subtle Champagne-Gold Dot Pattern (Matches /about Founder band) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #e3b956 1px, transparent 0)",
            backgroundSize: "32px 32px",
          }}
        />
        {/* Soft Centered Ambient Warmth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500/[0.08] blur-3xl"
        />

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <Eyebrow tone="dark" align="center">Wholesale Ready</Eyebrow>

          <h2 className="display-heading mt-5 text-[clamp(2rem,9vw,4.6rem)] leading-[1.12] text-white sm:mt-6">
            <span className="block">STOCK BETTER.</span>
            <span className="display-italic mt-1 block text-secondary-300">
              SELL FASTER.
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-[1.8] text-white/80 sm:mt-6 sm:text-base">
            Brand-new wholesale clothing, bales, and bundles priced for real
            profit, including PatPat, ladies polo shirts, night wears, dresses,
            denim, bags, and shoes. Restock from Abule Egba, Lagos with
            nationwide delivery.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4">
            <Link
              href="/shop"
              className="press-scale inline-flex min-h-12 items-center justify-center gap-2 bg-accent-500 px-8 text-[11px] font-bold uppercase tracking-[0.14em] text-primary-950 transition-colors hover:bg-accent-400 focus-visible:outline-accent-200"
            >
              <span>Browse Products</span>
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/distributor/apply"
              className="press-scale inline-flex min-h-12 items-center justify-center border border-white/40 bg-white/[0.06] px-8 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:border-white hover:bg-white hover:text-primary-950 focus-visible:outline-accent-200"
            >
              Register as a Distributor
            </Link>
          </div>

          <div className="mx-auto mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-white/12 pt-5 text-[11px] font-medium text-white/68 sm:mt-10 sm:gap-x-5 sm:gap-y-2 sm:pt-6 sm:text-[13px]">
            <span>100% brand-new stock</span>
            <span aria-hidden="true" className="size-1 rounded-full bg-accent-400" />
            <span>Clear per-piece pricing</span>
            <span aria-hidden="true" className="size-1 rounded-full bg-accent-400" />
            <span>Nationwide park delivery</span>
          </div>
        </div>
      </section>

      {/* 9b. Wholesale Sourcing Guide Carousel: PatPat, Ladies Polo & Night Wears */}
      <SourcingGuideCarousel guides={SOURCING_GUIDES} />
    </div>
  );
}
