"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { catalogService } from "@/services";

const SHORT_SUBTITLES = {
  "adult-jeans": "Fresh denim washes packed for profit.",
  "amazon-ladies-wears": "Chic tops and blouses ready to sell.",
  bags: "Structured totes and daily crossbody styles.",
  kids: "Smart outfits for boys and girls.",
  "ladies-dresses": "Elegant gowns made to stand out.",
  "ladies-wear": "Tailored sets and everyday staples.",
  "mens-wear": "Crisp shirts, trousers, and kaftans.",
  shoes: "Polished loafers, heels, and daily pairs.",
  "unisex-round-neck": "Heavyweight cotton tees in classic shades.",
  "unisex-vintage-shirt": "Crisp printed shirts built to move fast.",
};

// All 3 cards share the exact same height; only the center card drops down
// to match the staggered gallery layout from the reference.
const MASONRY_SLOTS = [
  "aspect-[4/5] md:aspect-[3/4] md:mt-0",
  "aspect-[4/5] md:aspect-[3/4] md:mt-12",
  "aspect-[4/5] md:aspect-[3/4] md:mt-0",
];

const VISIBLE_COUNT = 3;
const AUTO_INTERVAL_MS = 5200;

export function CollectionsShowcase() {
  const categories = catalogService.getCategories();
  const total = categories.length;

  const [startIndex, setStartIndex] = useState(0);
  const [stepCount, setStepCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(null);

  function goNext() {
    setStartIndex((prev) => (prev + VISIBLE_COUNT) % total);
    setStepCount((prev) => prev + 1);
  }

  function goPrev() {
    setStartIndex((prev) => (prev - VISIBLE_COUNT + total * 2) % total);
    setStepCount((prev) => prev + 1);
  }

  useEffect(() => {
    if (paused || total <= VISIBLE_COUNT) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setStartIndex((prev) => (prev + VISIBLE_COUNT) % total);
      setStepCount((prev) => prev + 1);
    }, AUTO_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [paused, total]);

  // Continuous wrap-around in threes so every slide always shows 3 full cards.
  const visibleCategories = Array.from({ length: VISIBLE_COUNT }, (_, slot) => {
    return categories[(startIndex + slot) % total];
  });

  function handleTouchStart(event) {
    touchStartX.current = event.touches[0]?.clientX ?? null;
    setPaused(true);
  }

  function handleTouchEnd(event) {
    const startX = touchStartX.current;
    const endX = event.changedTouches[0]?.clientX ?? null;
    touchStartX.current = null;
    setPaused(false);
    if (startX === null || endX === null) return;
    const delta = startX - endX;
    if (Math.abs(delta) > 48) {
      if (delta > 0) goNext();
      else goPrev();
    }
  }

  return (
    <section
      aria-labelledby="collections-heading"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="border-t border-gray-200 bg-[#FAF9F7] py-12 sm:py-24 lg:py-28"
    >
      <div className="site-container">
        {/* Clean Editorial Header + Minimal Slider Arrows */}
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-accent-700">
              <span aria-hidden="true" className="h-px w-6 bg-accent-500" />
              <span>Shop By Category</span>
            </p>
            <h2
              id="collections-heading"
              className="display-heading mt-3 text-[clamp(2.1rem,4.8vw,4.1rem)] leading-[1.14] text-primary-500 sm:leading-[1.1]"
            >
              FEATURED
              <br />
              <span className="display-italic text-secondary-500">
                COLLECTIONS.
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous 3 collections"
              className="press-scale inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-primary-950 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
            >
              <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next 3 collections"
              className="press-scale inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-primary-950 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
            >
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {/* Asymmetric Editorial 3-Card Masonry (Swipeable horizontal strip on mobile) */}
        <div
          key={stepCount}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory items-start gap-3.5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:mt-14 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0 sm:pb-0 lg:gap-9"
        >
          {visibleCategories.map((cat, slot) => {
            const subtitle = SHORT_SUBTITLES[cat.slug] || cat.description;

            return (
              <Link
                key={`${cat.id}-${slot}`}
                href={`/categories/${cat.slug}`}
                style={{ animationDelay: `${slot * 80}ms` }}
                className={`collection-card-in group relative block w-[78vw] max-w-[300px] shrink-0 snap-start overflow-hidden bg-primary-950 shadow-[0_24px_48px_-30px_rgba(7,19,47,0.45)] transition-shadow duration-500 hover:shadow-[0_32px_60px_-28px_rgba(7,19,47,0.58)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500 sm:w-auto sm:max-w-none ${MASONRY_SLOTS[slot]}`}
              >
                <Image
                  src={cat.image}
                  alt={cat.name}
                  fill
                  sizes="(max-width: 639px) 100vw, 33vw"
                  className={`editorial-zoom object-cover ${
                    cat.slug === "kids"
                      ? "object-top"
                      : cat.slug === "ladies-dresses"
                        ? "object-[50%_20%]"
                        : "object-[50%_22%]"
                  }`}
                />

                {/* Soft Luxury Gradient Scrim */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-primary-950/90 via-primary-950/24 via-38% to-transparent transition-opacity duration-300 group-hover:from-primary-950/95"
                />

                {/* Subtle Bottom Hairline Gold Accent on Hover */}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-accent-400 transition-transform duration-500 ease-out group-hover:scale-x-100"
                />

                {/* Clean Editorial Caption */}
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white sm:p-6 lg:p-7">
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-extrabold uppercase leading-[1.16] tracking-[-0.015em] text-white sm:text-[1.35rem] lg:text-[1.6rem]">
                      {cat.name}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-white/82 sm:text-[13px]">
                      {subtitle}
                    </p>
                  </div>
                  <ArrowRight
                    aria-hidden="true"
                    className="mb-0.5 size-5 shrink-0 text-white/85 transition-all duration-300 group-hover:translate-x-1.5 group-hover:text-accent-300"
                    strokeWidth={1.6}
                  />
                </div>
              </Link>
            );
          })}
        </div>

        {/* Minimal Centered Browse Action */}
        <div className="mt-8 flex justify-center sm:mt-16">
          <Link
            href="/shop"
            className="group inline-flex items-center gap-2 border-b border-primary-500/40 pb-1 text-[11px] font-bold uppercase tracking-[0.18em] text-primary-500 transition-colors hover:border-secondary-500 hover:text-secondary-500"
          >
            <span>View All Collections</span>
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-300 group-hover:translate-x-1"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}
