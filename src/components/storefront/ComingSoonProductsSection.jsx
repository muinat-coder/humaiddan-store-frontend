import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/shared/Eyebrow";
import { ProductCard } from "@/components/storefront/ProductCard";

export function ComingSoonProductsSection({ products = [] }) {
  if (!Array.isArray(products) || products.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="coming-soon-products-heading"
      className="bg-gray-100 py-12 sm:py-16 lg:py-[clamp(4.5rem,7vw,7rem)]"
    >
      <div className="site-container">
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-b border-accent-200 pb-4 sm:pb-6">
          <div>
            <Eyebrow>Dropping Soon</Eyebrow>
            <h2
              id="coming-soon-products-heading"
              className="display-heading mt-2 text-[clamp(1.85rem,4vw,3.4rem)] text-primary-500"
            >
              COMING{" "}
              <span className="display-italic text-secondary-500">SOON.</span>
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold text-primary-500 transition-colors hover:text-accent-800"
          >
            <span>Browse all products</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 2xl:gap-7">
          {products.map((item) => (
            <ProductCard
              key={item.id || item._id || item.slug}
              product={{ ...item, stockStatus: "Coming Soon" }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
