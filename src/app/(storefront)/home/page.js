import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Quote, Star } from "lucide-react";
import { catalogService } from "@/services";
import { EditorialHero } from "@/components/storefront/EditorialHero";
import { ComingSoonProductsSection } from "@/components/storefront/ComingSoonProductsSection";
import { ProductCard } from "@/components/storefront/ProductCard";
import { reviews } from "@/mocks/reviews";

export const metadata = {
  title: "Home | Humaiddan Stores",
  description:
    "Shop quality, affordable fashion for kids, women, men, shoes, bags, and accessories across Nigeria.",
};

const sectionSpacing = "py-12 sm:py-16 lg:py-[clamp(4.5rem,7vw,7rem)]";
const sectionHeader = "flex flex-wrap items-baseline justify-between gap-x-4 border-b border-gray-300 pb-3 sm:pb-6";
const sectionLink = "inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold text-primary-500 transition-colors hover:text-accent-800";
const productGrid = "mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-4 lg:gap-6";

export default function StorefrontHomePage() {
  const newArrivals = catalogService.getProductsByCollection("new-arrivals").slice(0, 4);
  const bestSellers = catalogService.getProductsByCollection("best-sellers").slice(0, 4);
  const categories = catalogService.getCategories();
  const featuredCollections = catalogService.getCollections().slice(0, 3);
  const publishedReviews = reviews.filter((r) => r.status === "Published").slice(0, 3);
  const avgRating = publishedReviews.length
    ? (publishedReviews.reduce((sum, r) => sum + r.rating, 0) / publishedReviews.length).toFixed(1)
    : "5.0";

  return (
    <div>
      {/* Hero Campaign */}
      <EditorialHero />

      {/* New Arrivals */}
      <section className={`bg-white ${sectionSpacing}`}>
        <div className="site-container">
          <div className={sectionHeader}>
            <h2 className="display-heading text-[clamp(1.75rem,4vw,3.4rem)] text-primary-500">
              NEW <span className="display-italic text-accent-600">ARRIVALS.</span>
            </h2>
            <Link
              href="/collections/new-arrivals"
              className={sectionLink}
            >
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

      {/* Coming Soon Products */}
      <ComingSoonProductsSection />

      {/* Shop by Category */}
      <section className={`bg-white ${sectionSpacing}`}>
        <div className="site-container">
          <div className={sectionHeader}>
            <h2 className="display-heading text-[clamp(1.75rem,4vw,3.4rem)] text-primary-500">
              SHOP BY{" "}
              <span className="display-italic text-secondary-500">CATEGORY.</span>
            </h2>
            <Link
              href="/shop"
              className={sectionLink}
            >
              <span>Browse full shop</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 lg:grid-cols-3 lg:gap-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="relative overflow-hidden border border-gray-300 bg-white transition-colors hover:border-accent-800 sm:aspect-[4/5] sm:border-0"
              >
                <div className="relative aspect-[4/5] bg-gray-200 sm:absolute sm:inset-0 sm:aspect-auto">
                  <Image
                    src={cat.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 33vw, 50vw"
                    className={`object-cover ${
                      cat.slug === "kids" ? "object-top" : "object-[50%_20%]"
                    }`}
                  />
                  <div aria-hidden="true" className="absolute inset-0 hidden bg-gradient-to-t from-primary-950/90 via-primary-950/20 to-transparent sm:block" />
                </div>
                <div className="flex items-start justify-between gap-1 p-3 text-primary-500 sm:absolute sm:inset-x-0 sm:bottom-0 sm:items-end sm:gap-3 sm:p-6 sm:text-white">
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-semibold leading-snug sm:text-xl sm:font-extrabold sm:uppercase">
                      {cat.name}
                    </h3>
                    <p className="mt-1 hidden text-xs text-white/85 sm:line-clamp-1">
                      {cat.description}
                    </p>
                  </div>
                  <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-accent-800 sm:size-5 sm:text-accent-300" strokeWidth={1.5} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Collections (Asymmetric Editorial Row) */}
      <section className={`bg-gray-100 ${sectionSpacing}`}>
        <div className="site-container">
          <h2 className="display-heading text-[clamp(2rem,4vw,3.4rem)] text-primary-500">
            FEATURED{" "}
            <span className="display-italic text-accent-600">COLLECTIONS.</span>
          </h2>
          <div className="mt-6 grid gap-3 sm:mt-10 sm:gap-5">
            <Link
              href={`/collections/${featuredCollections[0].slug}`}
              className="group relative flex aspect-[16/10] w-full items-end overflow-hidden bg-primary-900 p-5 sm:aspect-[16/9] sm:max-h-[540px] sm:p-8"
            >
              <Image
                src={featuredCollections[0].image}
                alt=""
                fill
                sizes="100vw"
                className="editorial-zoom object-cover object-[72%_20%]"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-primary-950/90 via-primary-950/20 to-transparent" />
              <div className="relative flex w-full items-end justify-between gap-3 text-white">
                <div>
                  <h3 className="display-heading text-2xl sm:text-4xl">
                    {featuredCollections[0].name}
                  </h3>
                  <p className="mt-2 max-w-md text-sm text-white/85">
                    {featuredCollections[0].tagline}
                  </p>
                </div>
                <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-accent-300 transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
              </div>
            </Link>

            <div className="grid gap-3 sm:grid-cols-2 sm:gap-5">
              {featuredCollections.slice(1).map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className="group relative flex aspect-[4/5] items-end overflow-hidden bg-primary-900 p-5 sm:p-6"
                >
                  <Image
                    src={col.image}
                    alt=""
                    fill
                    sizes="(max-width: 639px) 100vw, 50vw"
                    className={`editorial-zoom object-cover ${
                      col.slug === "kids-edit" ? "object-top" : "object-[50%_20%]"
                    }`}
                  />
                  <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-primary-950/90 via-primary-950/20 to-transparent" />
                  <div className="relative flex w-full items-end justify-between gap-3 text-white">
                    <div>
                      <h3 className="font-display text-xl font-bold sm:text-2xl sm:uppercase">
                        {col.name}
                      </h3>
                      <p className="mt-1 text-sm text-white/85">
                        {col.tagline}
                      </p>
                    </div>
                    <ArrowRight aria-hidden="true" className="size-5 shrink-0 text-accent-300 transition-transform group-hover:translate-x-1" strokeWidth={1.5} />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      <section className={`bg-gray-200 ${sectionSpacing}`}>
        <div className="site-container">
          <div className={sectionHeader}>
            <h2 className="display-heading text-[clamp(1.75rem,4vw,3.4rem)] text-primary-500">
              BEST <span className="display-italic text-secondary-500">SELLERS.</span>
            </h2>
            <Link
              href="/collections/best-sellers"
              className={sectionLink}
            >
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

      <section className="bg-primary-900 px-5 py-16 text-white sm:py-24 md:py-32">
        <div className="mx-auto max-w-4xl sm:text-center">
          <h2 className="display-heading text-[clamp(2.4rem,5.4vw,5rem)] text-white">
            BUY IN BULK.
            <br />
            <span className="display-italic text-accent-300">
              GROW FASTER.
            </span>
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:mx-auto sm:mt-6">
            Stocking a boutique or distributing across states? We offer
            wholesale pricing, flexible carton assortments, and priority restocks.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:justify-center">
            <Link
              href="/wholesale"
              className="inline-flex min-h-12 items-center justify-center gap-2 bg-accent-500 px-6 text-sm font-semibold text-primary-950 transition-colors hover:bg-accent-400 focus-visible:outline-accent-200"
            >
              <span>Explore wholesale</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/wholesale/apply"
              className="press-scale inline-flex min-h-12 items-center justify-center border border-white/50 px-6 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-primary-950 focus-visible:outline-accent-200"
            >
              Register as a Distributor
            </Link>
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className={`bg-white ${sectionSpacing}`}>
        <div className="site-container">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-200 pb-6 sm:flex-row sm:items-end">
            <div>
              <h2 className="display-heading text-[clamp(2rem,4vw,3.2rem)] text-primary-500">
                CUSTOMER{" "}
                <span className="display-italic text-accent-600">
                  REVIEWS.
                </span>
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Trusted feedback from boutique owners, resellers, and wholesale distributors across Nigeria.
              </p>
            </div>
            <div className="inline-flex w-fit items-center gap-2.5 rounded-full border border-gray-200 bg-gray-50 px-4 py-2">
              <div className="flex gap-0.5 text-accent-600" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <Star key={idx} className="size-3.5 fill-current" />
                ))}
              </div>
              <span className="text-xs font-bold text-primary-500 tabular-nums">
                {avgRating} / 5 Average Rating
              </span>
            </div>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3 lg:gap-6">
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
                  className="card-lift relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 border-t-2 border-t-primary-500 bg-white p-6 shadow-sm shadow-primary-950/5 hover:border-primary-200 hover:shadow-lg hover:shadow-primary-950/6 sm:p-7"
                >
                  <Quote
                    aria-hidden="true"
                    className="pointer-events-none absolute right-5 top-5 size-10 text-primary-500/8"
                    strokeWidth={1.5}
                  />

                  <div className="relative">
                    <div className="flex items-center gap-2">
                      <div
                        className="flex gap-0.5 text-accent-600"
                        role="img"
                        aria-label={`${review.rating} out of 5 stars`}
                      >
                        {Array.from({ length: review.rating }).map((_, idx) => (
                          <Star aria-hidden="true" key={idx} className="size-4 fill-current" />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-gray-900 tabular-nums">
                        {review.rating}.0
                      </span>
                    </div>

                    <p className="mt-5 font-display text-lg font-extrabold leading-snug text-primary-500">
                      {review.title}
                    </p>
                    <blockquote className="mt-2.5 text-sm leading-[1.7] text-gray-700">
                      &ldquo;{review.comment}&rdquo;
                    </blockquote>
                    {review.productName && (
                      <p className="mt-4 text-xs font-medium text-gray-500">
                        Item:{" "}
                        <span className="font-semibold text-gray-700">
                          {review.productName}
                        </span>
                      </p>
                    )}
                  </div>

                  <figcaption className="mt-6 flex items-center justify-between gap-3 border-t border-gray-200 pt-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-500 font-display text-xs font-bold text-white"
                      >
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-display text-sm font-bold text-gray-900">
                          {review.customerName}
                        </p>
                        <p className="text-xs text-gray-600">{review.location}</p>
                      </div>
                    </div>
                    {review.verified && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-[10px] font-bold text-success-700">
                        <BadgeCheck className="size-3" />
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
