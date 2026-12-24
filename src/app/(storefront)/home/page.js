import Link from "next/link";
import { ArrowRight, BadgeCheck, Star } from "lucide-react";
import { catalogService } from "@/services";
import { EditorialHero } from "@/components/storefront/EditorialHero";
import { CollectionsShowcase } from "@/components/storefront/CollectionsShowcase";
import { LagosDeliverySection } from "@/components/storefront/LagosDeliverySection";
import { RecentlyViewedSection } from "@/components/storefront/RecentlyViewedSection";
import { ComingSoonProductsSection } from "@/components/storefront/ComingSoonProductsSection";
import { ProductCard } from "@/components/storefront/ProductCard";
import { reviews } from "@/mocks/reviews";

export const metadata = {
  title: "Home | Humaiddan Stores",
  description:
    "Nigeria's trusted wholesale fashion hub in Lagos. Shop brand-new wears in bulk across 10 curated collections with nationwide delivery.",
};

const sectionSpacing = "py-12 sm:py-16 lg:py-[clamp(4.5rem,7vw,6.5rem)]";
const sectionHeader =
  "flex flex-wrap items-baseline justify-between gap-x-4 border-b border-gray-300 pb-3 sm:pb-6";
const sectionLink =
  "inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold text-primary-500 transition-colors hover:text-accent-800";
const productGrid =
  "mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-4 lg:gap-6";

export default function StorefrontHomePage() {
  const inStockProducts = catalogService
    .getProducts()
    .filter((p) => p.stockStatus === "In Stock")
    .slice(0, 4);
  const newArrivals = catalogService
    .getProductsByCollection("new-arrivals")
    .slice(0, 4);
  const bestSellers = catalogService
    .getProductsByCollection("best-sellers")
    .slice(0, 4);
  const publishedReviews = reviews
    .filter((r) => r.status === "Published")
    .slice(0, 3);
  const avgRating = publishedReviews.length
    ? (
        publishedReviews.reduce((sum, r) => sum + r.rating, 0) /
        publishedReviews.length
      ).toFixed(1)
    : "5.0";

  return (
    <div>
      {/* 1. Hero Campaign (Exact Design + 3-Slide Heading Carousel) */}
      <EditorialHero />

      {/* 2. In Stock */}
      <section className={`bg-white ${sectionSpacing}`}>
        <div className="site-container">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-accent-200 pb-4 sm:pb-6">
            <div>
              <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-700">
                <span aria-hidden="true" className="h-px w-6 bg-accent-500" />
                <span>Ready To Ship</span>
              </p>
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

      {/* 3. Featured Collections */}
      <CollectionsShowcase />

      {/* 4. New Arrivals (Right above Best Sellers) */}
      <section className={`bg-white ${sectionSpacing}`}>
        <div className="site-container">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-accent-200 pb-4 sm:pb-6">
            <div>
              <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-700">
                <span aria-hidden="true" className="h-px w-6 bg-accent-500" />
                <span>Just In</span>
              </p>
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

      {/* 5. Best Sellers (Matches New Arrivals Pattern) */}
      <section className={`bg-[#FAF9F7] ${sectionSpacing}`}>
        <div className="site-container">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-accent-200 pb-4 sm:pb-6">
            <div>
              <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-700">
                <span aria-hidden="true" className="h-px w-6 bg-accent-500" />
                <span>Most Loved</span>
              </p>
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

      {/* 5. Animated Lagos → Nationwide Delivery */}
      <LagosDeliverySection />

      {/* 7. Recently Viewed */}
      <RecentlyViewedSection />

      {/* 8. Coming Soon Products */}
      <ComingSoonProductsSection />

      {/* 9. Wholesale CTA Band (Patterned Editorial Redesign) */}
      <section className="relative overflow-hidden bg-primary-950 px-5 py-14 text-white sm:py-28 md:py-32">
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
          <p className="inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.24em] text-accent-300">
            <span aria-hidden="true" className="h-px w-7 bg-accent-400/70" />
            <span>Wholesale Ready</span>
            <span aria-hidden="true" className="h-px w-7 bg-accent-400/70" />
          </p>

          <h2 className="display-heading mt-5 text-[clamp(2rem,9vw,4.6rem)] leading-[1.12] text-white sm:mt-6">
            <span className="block">STOCK BETTER.</span>
            <span className="display-italic mt-1 block text-secondary-300">
              SELL FASTER.
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl text-sm leading-[1.8] text-white/80 sm:mt-6 sm:text-base">
            Fresh 10-piece bundles priced for real profit. Restock your boutique
            or online store directly from Lagos with nationwide delivery.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:justify-center sm:gap-4">
            <Link
              href="/shop"
              className="press-scale inline-flex min-h-12 items-center justify-center gap-2 bg-accent-500 px-8 text-[11px] font-bold uppercase tracking-[0.14em] text-primary-950 transition-colors hover:bg-accent-400 focus-visible:outline-accent-200"
            >
              <span>Browse Bundles</span>
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/wholesale/apply"
              className="press-scale inline-flex min-h-12 items-center justify-center border border-white/40 bg-white/[0.04] px-8 text-[11px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur-xs transition-colors hover:border-white hover:bg-white hover:text-primary-950 focus-visible:outline-accent-200"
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

      {/* 10. Customer Reviews (World-Class Editorial Cards) */}
      <section className="border-t border-gray-200/80 bg-[#F7F6F3] py-12 sm:py-24 lg:py-28">
        <div className="site-container">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-5 border-b border-gray-300/70 pb-6 sm:pb-8">
            <div>
              <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-800">
                <span aria-hidden="true" className="h-px w-6 bg-accent-600" />
                <span>Customer Feedback</span>
              </p>
              <h2 className="display-heading mt-2 text-[clamp(1.85rem,4vw,3.4rem)] text-primary-500">
                CUSTOMER{" "}
                <span className="display-italic text-secondary-500">
                  REVIEWS.
                </span>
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

          <div className="mt-7 grid gap-4 sm:mt-12 sm:gap-6 md:grid-cols-3 lg:gap-7">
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
                  className="group flex flex-col rounded-2xl border border-gray-200/80 bg-white p-5 shadow-[0_18px_48px_-34px_rgba(18,42,107,0.18)] transition-all duration-300 hover:-translate-y-1 hover:border-accent-300/90 hover:shadow-[0_26px_60px_-32px_rgba(18,42,107,0.28)] sm:p-8"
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
                        Bundle: {review.productName}
                      </span>
                    </div>
                  )}

                  <figcaption className="mt-auto flex items-center justify-between gap-3 border-t border-gray-100 pt-5">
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
    </div>
  );
}
