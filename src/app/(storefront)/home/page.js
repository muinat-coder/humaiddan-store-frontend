import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { catalogService } from "@/services";
import { EditorialHero } from "@/components/storefront/EditorialHero";
import { ProductCard } from "@/components/storefront/ProductCard";
import { NewsletterForm } from "@/components/storefront/NewsletterForm";
import { reviews } from "@/mocks/reviews";

export const metadata = {
  title: "Home | Humaiddan Stores",
  description:
    "Shop quality, affordable fashion for kids, women, men, shoes, bags, and accessories across Nigeria.",
};

export default function StorefrontHomePage() {
  const newArrivals = catalogService.getProductsByCollection("new-arrivals").slice(0, 4);
  const bestSellers = catalogService.getProductsByCollection("best-sellers").slice(0, 4);
  const categories = catalogService.getCategories();
  const featuredCollections = catalogService.getCollections().slice(0, 3);
  const publishedReviews = reviews.filter((r) => r.status === "Published").slice(0, 3);

  const lookbookImages = [
    { src: "/images/cat-kids-wear.jpg", alt: "Kids' wear dress forms" },
    { src: "/images/cat-women.jpg", alt: "Crimson pleated midi dress" },
    { src: "/images/cat-bags.jpg", alt: "Structured leather bags" },
    { src: "/images/cat-accessories.jpg", alt: "Curated fashion accessories" },
  ];

  return (
    <div>
      {/* Hero Campaign */}
      <EditorialHero />

      {/* New Arrivals */}
      <section className="bg-white py-[clamp(4.5rem,7vw,7rem)]">
        <div className="site-container">
          <div className="flex flex-col justify-between gap-4 border-b border-gray-300 pb-7 sm:flex-row sm:items-end">
            <h2 className="display-heading text-[clamp(2rem,4vw,3.4rem)] text-primary-500">
              NEW <span className="display-italic text-accent-800">ARRIVALS.</span>
            </h2>
            <Link
              href="/collections/new-arrivals"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-primary-500 hover:text-accent-800"
            >
              <span>View all</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {newArrivals.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Shop by Category */}
      <section className="bg-gray-100 py-[clamp(4.5rem,7vw,7rem)]">
        <div className="site-container">
          <div className="flex flex-col justify-between gap-4 border-b border-primary-500/10 pb-7 sm:flex-row sm:items-end">
            <h2 className="display-heading text-[clamp(2rem,4vw,3.4rem)] text-primary-500">
              SHOP BY{" "}
              <span className="display-italic text-secondary-500">CATEGORY.</span>
            </h2>
            <Link
              href="/shop"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-primary-500 hover:text-accent-800"
            >
              <span>Browse full shop</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="group relative aspect-[4/5] overflow-hidden bg-gray-200"
              >
                <Image
                  src={cat.image}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="editorial-zoom object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary-950/85 via-primary-900/20 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-6 text-white">
                  <div>
                    <h3 className="font-display text-xl font-extrabold uppercase tracking-[-0.015em]">
                      {cat.name}
                    </h3>
                    <p className="mt-1 text-xs text-white/80 line-clamp-1">
                      {cat.description}
                    </p>
                  </div>
                  <ArrowRight className="h-5 w-5 shrink-0 text-accent-300 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Collections (Asymmetric Editorial Row) */}
      <section className="bg-white py-[clamp(4.5rem,7vw,7rem)]">
        <div className="site-container">
          <h2 className="display-heading text-[clamp(2rem,4vw,3.4rem)] text-primary-500">
            FEATURED{" "}
            <span className="display-italic text-accent-800">EDITS.</span>
          </h2>
          <div className="mt-10 grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
            <Link
              href={`/collections/${featuredCollections[0].slug}`}
              className="group relative min-h-[380px] overflow-hidden bg-primary-900 lg:min-h-[520px]"
            >
              <Image
                src={featuredCollections[0].image}
                alt={featuredCollections[0].name}
                fill
                sizes="(max-width: 1024px) 100vw, 60vw"
                className="editorial-zoom object-cover object-[70%_30%]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-primary-950/88 via-primary-900/25 to-transparent" />
              <div className="absolute bottom-8 left-8 right-8 text-white">
                <h3 className="display-heading text-3xl sm:text-4xl">
                  {featuredCollections[0].name}
                </h3>
                <p className="mt-2 max-w-md text-sm text-white/82">
                  {featuredCollections[0].tagline}
                </p>
              </div>
            </Link>

            <div className="grid gap-5">
              {featuredCollections.slice(1).map((col) => (
                <Link
                  key={col.id}
                  href={`/collections/${col.slug}`}
                  className="group relative min-h-[240px] overflow-hidden bg-gray-200"
                >
                  <Image
                    src={col.image}
                    alt={col.name}
                    fill
                    sizes="(max-width: 1024px) 100vw, 35vw"
                    className="editorial-zoom object-cover object-center"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-primary-950/85 via-primary-900/20 to-transparent" />
                  <div className="absolute bottom-6 left-6 right-6 flex items-end justify-between gap-3 text-white">
                    <div>
                      <h3 className="font-display text-2xl font-extrabold uppercase">
                        {col.name}
                      </h3>
                      <p className="mt-1 text-xs text-white/80 line-clamp-2">
                        {col.tagline}
                      </p>
                    </div>
                    <ArrowRight className="h-5 w-5 shrink-0 text-accent-300" />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      <section className="bg-gray-200 py-[clamp(4.5rem,7vw,7rem)]">
        <div className="site-container">
          <div className="flex flex-col justify-between gap-4 border-b border-primary-500/10 pb-7 sm:flex-row sm:items-end">
            <h2 className="display-heading text-[clamp(2rem,4vw,3.4rem)] text-primary-500">
              BEST <span className="display-italic text-secondary-500">SELLERS.</span>
            </h2>
            <Link
              href="/collections/best-sellers"
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-primary-500 hover:text-accent-800"
            >
              <span>Shop favorites</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {bestSellers.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Wholesale Statement Band (Midnight Navy + Champagne, NO red wall) */}
      <section className="relative overflow-hidden bg-primary-900 px-5 py-24 text-white md:py-32">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full border border-accent-500/18"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 h-[460px] w-[460px] rounded-full bg-white/[0.03]"
        />
        <div className="relative z-10 mx-auto max-w-4xl text-center">
          <h2 className="display-heading text-[clamp(2.4rem,5.4vw,5rem)] text-white">
            BUY IN BULK.
            <br />
            <span className="display-italic text-accent-300">
              GROW FASTER.
            </span>
          </h2>
          <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-white/82">
            Supplying a boutique or distributing across states? Unlock wholesale
            unit pricing, flexible carton assortments, and priority restocks.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              href="/wholesale"
              className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-white px-8 text-[11px] font-bold uppercase tracking-[0.15em] text-primary-500 transition-colors hover:bg-primary-50"
            >
              <span>Explore Wholesale</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/wholesale/apply"
              className="inline-flex min-h-[52px] items-center rounded-full border border-white/30 px-8 text-[11px] font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-white hover:text-primary-950"
            >
              Apply for Trade Account
            </Link>
          </div>
        </div>
      </section>

      {/* Brand Introduction Split */}
      <section className="bg-gray-100 py-[clamp(4.5rem,7vw,7rem)]">
        <div className="site-container grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="relative aspect-[4/5] overflow-hidden bg-gray-200">
            <Image
              src="/images/split-editorial.jpg"
              alt="Tailored navy suit beside crimson leather bag"
              fill
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
            />
          </div>
          <div>
            <h2 className="display-heading text-[clamp(2.2rem,4vw,3.8rem)] text-primary-500">
              STYLE THAT{" "}
              <span className="display-italic text-accent-800">
                RESPECTS YOUR BUDGET.
              </span>
            </h2>
            <p className="mt-6 max-w-lg text-base leading-[1.75] text-gray-600">
              Humaiddan Stores exists for shoppers and business owners across
              Nigeria who refuse to compromise on finishing or overpay for
              everyday quality. From kids&apos; party dresses to structured bags
              and footwear, every piece is chosen to look refined and wear well.
            </p>
            <Link
              href="/about"
              className="mt-8 inline-flex min-h-[48px] items-center gap-2 border border-primary-500 px-7 text-[11px] font-bold uppercase tracking-[0.15em] text-primary-500 transition-colors hover:bg-primary-500 hover:text-white"
            >
              <span>Our Story</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Customer Testimonials */}
      <section className="bg-white py-[clamp(4.5rem,7vw,7rem)]">
        <div className="site-container">
          <h2 className="display-heading text-[clamp(2rem,4vw,3.2rem)] text-primary-500">
            LOVED BY{" "}
            <span className="display-italic text-accent-800">
              CUSTOMERS.
            </span>
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {publishedReviews.map((review) => (
              <figure
                key={review.id}
                className="flex flex-col justify-between border border-gray-300 bg-gray-100 p-7"
              >
                <div>
                  <div className="flex gap-1 text-accent-800">
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="mt-4 font-display text-base font-bold text-primary-500">
                    {review.title}
                  </p>
                  <blockquote className="mt-2 text-sm leading-relaxed text-gray-600">
                    &ldquo;{review.comment}&rdquo;
                  </blockquote>
                </div>
                <figcaption className="mt-6 border-t border-gray-300 pt-4 text-xs font-semibold uppercase tracking-[0.1em] text-gray-900">
                  {review.customerName} · {review.location}
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* Social / Lookbook Gallery */}
      <section className="bg-gray-200 py-[clamp(4rem,6vw,6rem)]">
        <div className="site-container">
          <div className="flex items-end justify-between gap-4">
            <h2 className="display-heading text-[clamp(1.8rem,3.4vw,2.8rem)] text-primary-500">
              @HUMAIDDAN{" "}
              <span className="display-italic text-accent-800">STORES.</span>
            </h2>
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-600">
              Curated Lookbook
            </span>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            {lookbookImages.map((img) => (
              <div
                key={img.src}
                className="relative aspect-[3/4] overflow-hidden bg-white"
              >
                <Image
                  src={img.src}
                  alt={img.alt}
                  fill
                  sizes="(max-width: 1024px) 50vw, 25vw"
                  className="object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Newsletter Band */}
      <section className="bg-gray-100 py-[clamp(4.5rem,7vw,6.5rem)]">
        <div className="site-container grid items-end gap-10 md:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="display-heading text-[clamp(2.2rem,4.4vw,4rem)] text-primary-500">
              STAY IN THE{" "}
              <span className="display-italic text-accent-800">LOOP.</span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-gray-600 sm:text-base">
              New arrivals, seasonal markdowns, and wholesale restock notices
              sent straight to your inbox.
            </p>
          </div>
          <div className="w-full max-w-lg md:justify-self-end">
            <NewsletterForm />
          </div>
        </div>
      </section>
    </div>
  );
}
