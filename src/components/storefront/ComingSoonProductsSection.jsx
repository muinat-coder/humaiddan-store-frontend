import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";

const COMING_SOON_PRODUCTS = [
  {
    id: "cs-01",
    category: "Kids' Wear",
    name: "Navy & Blush Festive Set",
    image: "/images/cat-kids-wear.jpg",
    alt: "Boy's navy set and girl's blush bow dress on brass-topped dress forms",
    featured: true,
  },
  {
    id: "cs-02",
    category: "Women's Wear",
    name: "Burgundy Pleated Occasion Dress",
    image: "/images/cat-women.jpg",
    alt: "Burgundy pleated midi dress hung on a brass wall rail",
  },
  {
    id: "cs-03",
    category: "Men's Wear",
    name: "Tailored Navy Overshirt Set",
    image: "/images/cat-men.jpg",
    alt: "Deep navy overshirt over white tee beside folded charcoal trousers",
  },
  {
    id: "cs-04",
    category: "Bags & Purses",
    name: "Structured Tote & Crossbody Duo",
    image: "/images/cat-bags.jpg",
    alt: "Burgundy crossbody bag and deep navy leather tote on stone blocks",
  },
];

export function ComingSoonProductsSection() {
  return (
    <section
      aria-labelledby="coming-soon-products-heading"
      className="bg-gray-100 py-12 sm:py-16 lg:py-[clamp(4.5rem,7vw,7rem)]"
    >
      <div className="site-container">
        <div className="fade-up-soft flex flex-col justify-between gap-4 border-b border-gray-300 pb-5 sm:flex-row sm:items-end sm:pb-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-accent-300 bg-accent-50 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-accent-800">
              <Clock className="size-3" />
              <span>Coming Soon</span>
            </span>
            <h2
              id="coming-soon-products-heading"
              className="display-heading mt-3 text-[clamp(1.75rem,4vw,3.4rem)] text-primary-500"
            >
              COMING{" "}
              <span className="display-italic text-secondary-500">SOON.</span>
            </h2>
          </div>
          <Link
            href="/"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 text-sm font-semibold text-primary-500 transition-colors hover:text-accent-800"
          >
            <span>View coming soon</span>
            <ArrowRight className="size-4" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-10 sm:gap-4 lg:grid-cols-4 lg:gap-6">
          {COMING_SOON_PRODUCTS.map((item) => (
            <article
              key={item.id}
              className="card-lift group flex min-w-0 flex-col overflow-hidden rounded-xl border border-gray-300/90 bg-white"
            >
              <div className="relative p-1.5 pb-0 sm:p-2.5 sm:pb-0">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-lg bg-gray-200">
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    className={`editorial-zoom object-cover ${
                      item.featured ? "object-top" : "object-[50%_18%]"
                    }`}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-primary-950/65 via-primary-950/10 to-transparent"
                  />
                  <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-white/95 px-1.5 py-0.5 text-[8.5px] font-bold uppercase tracking-[0.06em] text-primary-500 shadow-sm sm:bottom-auto sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]">
                    <Clock className="size-2.5 text-secondary-500 sm:size-3" />
                    <span>Coming Soon</span>
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-2.5 pt-2.5 sm:p-4 sm:pt-3.5">
                <p className="truncate text-[10px] font-medium text-gray-600 sm:text-[11px]">
                  {item.category}
                </p>
                <h3 className="mt-1 line-clamp-2 font-display text-[13px] font-bold leading-snug text-gray-900 sm:text-[15px]">
                  {item.name}
                </h3>
                <p className="mt-1.5 text-xs font-semibold text-secondary-500 sm:mt-2 sm:text-sm">
                  Coming Soon
                </p>

                <div className="mt-auto pt-3 sm:pt-3.5">
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="inline-flex min-h-10 w-full cursor-not-allowed items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-gray-300 bg-gray-100 px-2 text-[10px] font-bold uppercase tracking-[0.07em] text-gray-600 sm:gap-2 sm:px-3 sm:text-xs sm:tracking-[0.1em]"
                  >
                    <Clock className="size-3.5 shrink-0" />
                    <span>Coming Soon</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
