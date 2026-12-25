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

const DESKTOP_VISIBLE = 3;
const AUTO_INTERVAL_MS = 5200;

function CollectionCard({ cat, className = "", style }) {
  const subtitle = SHORT_SUBTITLES[cat.slug] || cat.description;

  return (
    <Link
      href={`/categories/${cat.slug}`}
      style={style}
      className={`group relative block overflow-hidden bg-primary-950 shadow-[0_24px_48px_-30px_rgba(7,19,47,0.45)] transition-shadow duration-500 hover:shadow-[0_32px_60px_-28px_rgba(7,19,47,0.58)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-500 ${className}`}
    >
      <Image
        src={cat.image}
        alt={cat.name}
        fill
        sizes="(max-width: 639px) 78vw, (max-width: 1023px) 46vw, 33vw"
        className={`editorial-zoom object-cover ${
          cat.slug === "kids"
            ? "object-top"
            : cat.slug === "ladies-dresses"
              ? "object-[50%_20%]"
              : "object-[50%_22%]"
        }`}
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-primary-950/92 via-primary-950/28 via-40% to-transparent transition-opacity duration-300 group-hover:from-primary-950/96"
      />

      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-accent-400 transition-transform duration-500 ease-out group-hover:scale-x-100"
      />

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 text-white lg:p-7">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-extrabold uppercase leading-[1.16] tracking-[-0.015em] text-white sm:text-xl lg:text-[1.55rem]">
            {cat.name}
          </h3>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/82 lg:mt-2 lg:text-[13px]">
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
}

export function CollectionsShowcase({ categories: categoriesProp }) {
  const categories = categoriesProp?.length
    ? categoriesProp
    : catalogService.getCategories();
  const total = categories.length;

  const [startIndex, setStartIndex] = useState(0);
  const [stepCount, setStepCount] = useState(0);
  const [paused, setPaused] = useState(false);
  const mobileTrackRef = useRef(null);

  function goNextDesktop() {
    setStartIndex((prev) => (prev + DESKTOP_VISIBLE) % total);
    setStepCount((prev) => prev + 1);
  }

  function goPrevDesktop() {
    setStartIndex((prev) => (prev - DESKTOP_VISIBLE + total * 2) % total);
    setStepCount((prev) => prev + 1);
  }

  function scrollMobileTrack(direction) {
    const el = mobileTrackRef.current;
    if (!el) return;
    const step = Math.round(el.clientWidth * 0.78);
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  useEffect(() => {
    if (paused || total <= DESKTOP_VISIBLE) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setStartIndex((prev) => (prev + DESKTOP_VISIBLE) % total);
      setStepCount((prev) => prev + 1);
    }, AUTO_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [paused, total]);

  // Continuous wrap-around in threes for desktop masonry.
  const desktopCategories = Array.from({ length: DESKTOP_VISIBLE }, (_, slot) => {
    return categories[(startIndex + slot) % total];
  });

  return (
    <section
      aria-labelledby="collections-heading"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="border-t border-gray-200 bg-[#FAF9F7] py-12 sm:py-20 lg:py-28"
    >
      <div className="site-container">
        {/* Clean Editorial Header + Responsive Slider Arrows */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.22em] text-accent-800">
              <span aria-hidden="true" className="h-px w-6 bg-accent-600" />
              <span>Shop By Category</span>
            </p>
            <h2
              id="collections-heading"
              className="display-heading mt-3 text-[clamp(2rem,4.8vw,4.1rem)] leading-[1.14] text-primary-500 sm:leading-[1.1]"
            >
              FEATURED
              <br />
              <span className="display-italic text-secondary-500">
                COLLECTIONS.
              </span>
            </h2>
          </div>

          {/* Mobile & Tablet Arrows (scroll native all-10 strip) */}
          <div className="flex items-center gap-2.5 lg:hidden">
            <button
              type="button"
              onClick={() => scrollMobileTrack(-1)}
              aria-label="Scroll collections left"
              className="press-scale inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-primary-950 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
            >
              <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={() => scrollMobileTrack(1)}
              aria-label="Scroll collections right"
              className="press-scale inline-flex size-10 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-primary-950 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
            >
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.6} />
            </button>
          </div>

          {/* Desktop Arrows (cycle 3-card masonry groups) */}
          <div className="hidden items-center gap-2.5 lg:flex">
            <button
              type="button"
              onClick={goPrevDesktop}
              aria-label="Previous 3 collections"
              className="press-scale inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-primary-950 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
            >
              <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.6} />
            </button>
            <button
              type="button"
              onClick={goNextDesktop}
              aria-label="Next 3 collections"
              className="press-scale inline-flex size-11 cursor-pointer items-center justify-center rounded-full border border-gray-300 bg-white text-primary-950 transition-colors hover:border-primary-500 hover:bg-primary-500 hover:text-white"
            >
              <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {/* Mobile & Tablet: Native Smooth Horizontal Snap Strip of ALL 10 Collections */}
        <div
          ref={mobileTrackRef}
          className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-5 pb-2 scroll-pl-5 sm:-mx-10 sm:mt-10 sm:gap-5 sm:px-10 sm:scroll-pl-10 lg:hidden"
        >
          {categories.map((cat) => (
            <CollectionCard
              key={cat.id}
              cat={cat}
              className="aspect-[4/5] w-[76vw] max-w-[295px] shrink-0 snap-start rounded-lg sm:w-[44vw] sm:max-w-[330px]"
            />
          ))}
        </div>

        {/* Desktop: Staggered 3-Card Editorial Masonry Carousel */}
        <div
          key={stepCount}
          className="mt-14 hidden items-start gap-9 lg:grid lg:grid-cols-3"
        >
          {desktopCategories.map((cat, slot) => (
            <CollectionCard
              key={`${cat.id}-${slot}`}
              cat={cat}
              style={{ animationDelay: `${slot * 80}ms` }}
              className={`collection-card-in aspect-[3/4] ${
                slot === 1 ? "mt-12" : "mt-0"
              }`}
            />
          ))}
        </div>

        {/* Minimal Centered Browse Action */}
        <div className="mt-8 flex justify-center sm:mt-12 lg:mt-16">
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
