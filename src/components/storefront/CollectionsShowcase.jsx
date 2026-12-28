"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eyebrow } from "@/components/shared/Eyebrow";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { catalogService } from "@/services";
import { getCloudinaryUrl } from "@/lib/cloudinary";

const AUTOPLAY_INTERVAL_MS = 4500;

const SHORT_SUBTITLES = {
  "adult-jeans": "Fresh denim washes built for daily resale",
  "amazon-ladies-wears": "Chic tops and blouses ready to sell",
  bags: "Structured totes and crossbody staples",
  kids: "Smart everyday outfits for boys and girls",
  "ladies-dresses": "Elegant gowns made to stand out",
  "ladies-wear": "Tailored sets and boutique essentials",
  "mens-wear": "Crisp shirts, trousers, and kaftans",
  shoes: "Polished loafers, heels, and daily pairs",
  "unisex-round-neck": "Heavyweight cotton tees in classic shades",
  "unisex-vintage-shirt": "Crisp printed shirts built to move fast",
};

function getObjectPosition(slug) {
  if (slug === "kids") return "object-top";
  if (slug === "ladies-dresses") return "object-[50%_20%]";
  return "object-[50%_22%]";
}

function FeaturedCard({ cat, isLowered, shouldSuppressClick }) {
  const subtitle = SHORT_SUBTITLES[cat.slug] || cat.description;

  return (
    <Link
      href={`/categories/${cat.slug}`}
      draggable={false}
      onClick={(e) => {
        if (shouldSuppressClick?.()) {
          e.preventDefault();
        }
      }}
      className={`group flex h-full select-none flex-col transition-transform duration-500 ease-out focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0D1A3D] ${
        isLowered ? "md:translate-y-6" : "md:translate-y-0"
      }`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-[#0D1A3D] shadow-[0_18px_38px_-22px_rgba(13,26,61,0.32)] ring-1 ring-black/5 transition-all duration-300 group-hover:shadow-[0_28px_52px_-22px_rgba(13,26,61,0.46)] sm:aspect-[3/4]">
        <Image
          src={getCloudinaryUrl(cat.image, "card")}
          alt={cat.name}
          fill
          draggable={false}
          sizes="(max-width: 639px) 80vw, (max-width: 767px) 46vw, (max-width: 1023px) 33vw, 25vw"
          className={`editorial-zoom pointer-events-none object-cover ${getObjectPosition(cat.slug)}`}
        />

        {/* Rich multi-stop bottom scrim so text stays crystal clear on all screens */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#071129]/95 via-[#071129]/48 via-40% to-transparent transition-opacity duration-300 group-hover:from-[#071129]/98"
        />

        {/* Gold hairline hover accent */}
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[2.5px] origin-left scale-x-0 bg-[#EAD08B] transition-transform duration-500 ease-out group-hover:scale-x-100"
        />

        {/* Crisp High-Contrast Caption */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2.5 p-4 text-white sm:p-5">
          <div className="min-w-0">
            <h3 className="font-display text-[1.08rem] font-semibold leading-[1.2] tracking-[-0.015em] text-white sm:text-[1.06rem] xl:text-[1.16rem]">
              {cat.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-[12px] leading-[1.45] text-white/88 sm:mt-1.5">
              {subtitle}
            </p>
          </div>
          <span className="mb-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-white/95 text-[#0D1A3D] shadow-sm transition-all duration-300 group-hover:scale-105 group-hover:bg-[#EAD08B] sm:size-8 xl:size-9">
            <ArrowUpRight
              aria-hidden="true"
              className="size-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
              strokeWidth={1.9}
            />
          </span>
        </div>
      </div>
    </Link>
  );
}

export function CollectionsShowcase({ categories: categoriesProp }) {
  const categories = useMemo(
    () =>
      Array.isArray(categoriesProp)
        ? categoriesProp.filter((c) => c?.featured !== false)
        : catalogService.getCategories().filter((c) => c?.featured !== false),
    [categoriesProp]
  );
  const total = categories.length;

  // Triple-cloned track enables seamless infinite looping in both directions.
  const extended = useMemo(() => {
    if (total === 0) return [];
    return [...categories, ...categories, ...categories];
  }, [categories, total]);

  const [trackIndex, setTrackIndex] = useState(total);
  const [animate, setAnimate] = useState(true);
  // Fractional visible cards create natural next-card peeking on mobile & portrait tablet
  const [visibleCount, setVisibleCount] = useState(4);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const pointerStartXRef = useRef(null);
  const pointerStartYRef = useRef(null);
  const didDragRef = useRef(false);
  const dragLockedAxisRef = useRef(null); // "x" | "y" | null
  const viewportRef = useRef(null);

  useEffect(() => {
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    function updateVisible() {
      const w = window.innerWidth;
      if (w >= 1024) setVisibleCount(4);
      else if (w >= 768) setVisibleCount(3);
      else if (w >= 640) setVisibleCount(2.2);
      else setVisibleCount(1.22);
    }
    updateVisible();
    window.addEventListener("resize", updateVisible, { passive: true });
    return () => window.removeEventListener("resize", updateVisible, { passive: true });
  }, []);

  useEffect(() => {
    setAnimate(false);
    setTrackIndex(total);
  }, [total]);

  const step = useCallback(
    (delta) => {
      if (total <= 1) return;
      setAnimate(true);
      setDragOffsetPx(0);
      setTrackIndex((prev) => prev + delta);
    },
    [total]
  );

  const goToSlide = useCallback(
    (targetIdx) => {
      if (total <= 1) return;
      setAnimate(true);
      setDragOffsetPx(0);
      setTrackIndex(total + targetIdx);
    },
    [total]
  );

  // Auto-advance seamlessly unless hovered, focused, dragging, or reduced-motion.
  useEffect(() => {
    if (total <= 1 || isPaused || isDragging || reducedMotion) return;
    const id = window.setInterval(() => {
      step(1);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [total, isPaused, isDragging, reducedMotion, step]);

  const handleTransitionEnd = (e) => {
    if (e.target !== e.currentTarget || e.propertyName !== "transform") return;
    if (trackIndex >= total * 2) {
      setAnimate(false);
      setTrackIndex((prev) => prev - total);
    } else if (trackIndex < total) {
      setAnimate(false);
      setTrackIndex((prev) => prev + total);
    }
  };

  useEffect(() => {
    if (!animate) {
      const raf = requestAnimationFrame(() => {
        setAnimate(true);
      });
      return () => cancelAnimationFrame(raf);
    }
  }, [animate]);

  // 1:1 Pointer / Touch dragging with vertical scroll protection
  function handlePointerDown(e) {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
    pointerStartXRef.current = e.clientX;
    pointerStartYRef.current = e.clientY;
    didDragRef.current = false;
    dragLockedAxisRef.current = null;
    setIsDragging(false);
  }

  function handlePointerMove(e) {
    if (pointerStartXRef.current === null) return;
    const dx = e.clientX - pointerStartXRef.current;
    const dy = e.clientY - pointerStartYRef.current;

    if (!dragLockedAxisRef.current && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      dragLockedAxisRef.current = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      if (dragLockedAxisRef.current === "x") {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
    }

    if (dragLockedAxisRef.current === "x") {
      if (Math.abs(dx) > 8) didDragRef.current = true;
      setIsDragging(true);
      setAnimate(false);
      setDragOffsetPx(dx);
    }
  }

  function finishDrag(e) {
    if (pointerStartXRef.current === null) return;
    const dx = dragOffsetPx;
    const wasHorizontal = dragLockedAxisRef.current === "x";

    if (wasHorizontal && e?.pointerId !== undefined) {
      try {
        e.currentTarget.releasePointerCapture?.(e.pointerId);
      } catch {
        // Ignore if not captured
      }
    }

    pointerStartXRef.current = null;
    pointerStartYRef.current = null;
    dragLockedAxisRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    if (wasHorizontal) {
      const threshold = Math.min(72, (viewportRef.current?.clientWidth || 320) * 0.14);
      if (dx <= -threshold) {
        step(1);
      } else if (dx >= threshold) {
        step(-1);
      } else {
        setAnimate(true);
      }
    }
    // Reset click suppression right after the browser dispatches click
    window.setTimeout(() => {
      didDragRef.current = false;
    }, 60);
  }

  const slotWidthPct = total > 0 ? 100 / visibleCount : 100;
  const activeDot = total > 0 ? ((trackIndex % total) + total) % total : 0;

  if (total === 0) return null;

  return (
    <section
      aria-labelledby="collections-heading"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="overflow-hidden border-t border-[#E5E7EB] bg-[#F6F7FA] py-12 sm:py-20 lg:py-24"
    >
      <div className="site-container">
        {/* Refined Editorial Header + Inline Carousel Arrows */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-5">
          <div className="max-w-xl">
            <Eyebrow>Shop By Category</Eyebrow>
            <h2
              id="collections-heading"
              className="mt-2.5 font-display text-[clamp(1.85rem,6.5vw,3.3rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#0D1A3D]"
            >
              Featured{" "}
              <span className="display-italic font-normal text-secondary-500">
                Categories.
              </span>
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-500 sm:mt-2.5 sm:text-[15px]">
              Curated wholesale categories crafted for fast resale across Nigeria.
            </p>
          </div>

          <Link
            href="/shop"
            className="group inline-flex min-h-10 w-fit shrink-0 items-center gap-2 rounded-full border border-[#DCE2EE] bg-white px-5 text-xs font-semibold text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.04)] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
          >
            <span>Explore All Categories</span>
            <ArrowRight
              aria-hidden="true"
              className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
            />
          </Link>
        </div>

        {/* Seamless 1:1 Swipeable Carousel Viewport */}
        <div
          ref={viewportRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className={`relative -mx-5 mt-7 touch-pan-y select-none overflow-hidden px-5 pb-3 sm:-mx-10 sm:mt-11 sm:px-10 md:pb-10 lg:mx-0 lg:px-0 ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          <div
            onTransitionEnd={handleTransitionEnd}
            style={{
              transform: `translate3d(calc(-${trackIndex * slotWidthPct}% + ${dragOffsetPx}px), 0, 0)`,
              transition: animate
                ? "transform 480ms cubic-bezier(0.32, 0.72, 0, 1)"
                : "none",
            }}
            className="flex will-change-transform"
          >
            {extended.map((cat, idx) => (
              <div
                key={`${cat.id || cat.slug}-${idx}`}
                style={{ width: `${slotWidthPct}%` }}
                className="shrink-0 pr-3 sm:pr-4 md:px-2.5 lg:px-3"
              >
                <FeaturedCard
                  cat={cat}
                  isLowered={idx % 2 === 1}
                  shouldSuppressClick={() => didDragRef.current}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Carousel Pagination Dots, Counter, Autoplay Toggle & Mobile Arrows */}
        {total > 1 && (
          <div
            role="group"
            aria-label="Featured categories carousel controls"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE2EE] pt-4"
          >
            <div className="flex items-center gap-3">
              <span className="font-display text-xs font-semibold text-[#0D1A3D] tabular-nums">
                {String(activeDot + 1).padStart(2, "0")}{" "}
                <span className="font-normal text-gray-600">
                  / {String(total).padStart(2, "0")}
                </span>
              </span>
              <div className="flex items-center gap-0" role="tablist" aria-label="Choose slide">
                {categories.map((cat, idx) => {
                  const isActive = idx === activeDot;
                  return (
                    <button
                      key={`dot-${cat.id || cat.slug}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-label={`Go to ${cat.name}`}
                      onClick={() => goToSlide(idx)}
                      className="flex min-h-6 min-w-6 cursor-pointer items-center justify-center rounded-full"
                    >
                      <span
                        aria-hidden="true"
                        className={`block h-1.5 rounded-full transition-all duration-300 ${
                          isActive
                            ? "w-5 bg-[#0D1A3D]"
                            : "w-1.5 bg-[#94A3B8] hover:bg-[#64748B]"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous category"
                className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#DCE2EE] bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.04)] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white sm:size-10"
              >
                <ArrowLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next category"
                className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#DCE2EE] bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.04)] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white sm:size-10"
              >
                <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
