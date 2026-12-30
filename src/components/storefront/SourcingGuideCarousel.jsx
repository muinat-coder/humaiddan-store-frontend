"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Moon,
  Package,
  Shirt,
  Truck,
} from "lucide-react";
import { Eyebrow } from "@/components/shared/Eyebrow";
import { STORE_INFO } from "@/lib/constants";
import {
  SOURCING_GUIDES,
  STOREFRONT_MORE_CATEGORIES,
} from "@/lib/sourcing-guides";

const ICON_MAP = {
  mapPin: MapPin,
  package: Package,
  truck: Truck,
  shirt: Shirt,
  moon: Moon,
};

const AUTOPLAY_INTERVAL_MS = 6500;

export function SourcingGuideCarousel({ guides = SOURCING_GUIDES }) {
  const total = guides.length;
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  const startXRef = useRef(null);
  const startYRef = useRef(null);
  const axisRef = useRef(null);
  const didDragRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!mq) return;
    setReducedMotion(mq.matches);
    const handler = (e) => setReducedMotion(e.matches);
    mq.addEventListener?.("change", handler);
    return () => mq.removeEventListener?.("change", handler);
  }, []);

  const goTo = useCallback(
    (index) => {
      if (total <= 1) return;
      const next = ((index % total) + total) % total;
      setDragOffsetPx(0);
      setActiveIndex(next);
    },
    [total]
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [goTo, activeIndex]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [goTo, activeIndex]);

  useEffect(() => {
    if (total <= 1 || isPaused || isDragging || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [total, isPaused, isDragging, reducedMotion]);

  function handleTabKeyDown(e) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goPrev();
    } else if (e.key === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      goTo(total - 1);
    }
  }

  function handlePointerDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    axisRef.current = null;
    didDragRef.current = false;
  }

  function handlePointerMove(e) {
    if (startXRef.current === null) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (!axisRef.current && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      axisRef.current = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (axisRef.current === "x") {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }
    }

    if (axisRef.current === "x") {
      if (Math.abs(dx) > 10) didDragRef.current = true;
      setIsDragging(true);
      setDragOffsetPx(dx * 0.65);
    }
  }

  function handlePointerEnd() {
    if (startXRef.current === null) return;
    const threshold = 55;
    if (axisRef.current === "x") {
      if (dragOffsetPx <= -threshold) {
        goNext();
      } else if (dragOffsetPx >= threshold) {
        goPrev();
      } else {
        setDragOffsetPx(0);
      }
    }
    startXRef.current = null;
    startYRef.current = null;
    axisRef.current = null;
    setIsDragging(false);
  }

  function handleClickCapture(e) {
    if (didDragRef.current) {
      e.preventDefault();
      e.stopPropagation();
      didDragRef.current = false;
    }
  }

  const activeGuide = guides[activeIndex] || guides[0];

  return (
    <section
      aria-labelledby="sourcing-guide-heading"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setIsPaused(false);
      }}
      className="overflow-x-clip border-t border-gray-200/80 bg-white py-10 sm:py-20 lg:py-24"
    >
      <div className="site-container">
        {/* Header synced to active guide */}
        <div className="flex flex-col gap-5 border-b border-accent-200 pb-5 sm:pb-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <Eyebrow>{activeGuide.eyebrow}</Eyebrow>
            <h2
              id="sourcing-guide-heading"
              className="display-heading mt-2 text-[clamp(1.75rem,3.6vw,3rem)] text-primary-500"
            >
              {activeGuide.headingLead}{" "}
              <span className="display-italic text-secondary-500">
                {activeGuide.headingAccent}
              </span>
            </h2>
            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-gray-600 sm:text-[15px]">
              {activeGuide.subtitle}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <Link
              href={activeGuide.ctaHref}
              className="group inline-flex min-h-10 shrink-0 touch-manipulation select-none items-center gap-2 rounded-full border border-[#DCE2EE] bg-[#F5F6F8] px-5 text-xs font-semibold text-[#0D1A3D] transition-[color,background-color,border-color] hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
            >
              <span>{activeGuide.ctaLabel}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>

            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous sourcing guide"
                className="inline-flex size-10 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full border border-[#DCE2EE] bg-white text-[#0D1A3D] transition-[color,background-color,border-color] hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
              >
                <ChevronLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next sourcing guide"
                className="inline-flex size-10 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full border border-[#DCE2EE] bg-white text-[#0D1A3D] transition-[color,background-color,border-color] hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
              >
                <ChevronRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Switcher Tabs */}
        <div className="mt-4 flex flex-col gap-2 sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <div
            role="tablist"
            aria-label="Wholesale sourcing guides"
            onKeyDown={handleTabKeyDown}
            className="grid w-full grid-cols-3 items-center gap-1 rounded-full border border-gray-200/90 bg-[#FAF9F7] p-1 sm:flex sm:w-auto sm:gap-1.5"
          >
            {guides.map((guide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={guide.id}
                  id={`sourcing-tab-${guide.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`sourcing-panel-${guide.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => goTo(idx)}
                  className={`relative min-h-9 shrink-0 cursor-pointer touch-manipulation select-none truncate rounded-full px-2 text-center text-[11.5px] font-semibold transition-[color,background-color] duration-200 sm:px-5 sm:text-xs ${
                    isActive
                      ? "bg-[#0D1A3D] text-white shadow-xs"
                      : "text-[#475569] hover:bg-white hover:text-[#0D1A3D]"
                  }`}
                >
                  {guide.tabLabel}
                </button>
              );
            })}
          </div>

          <span
            aria-live="polite"
            className="self-end text-[11px] font-semibold text-[#64748B] tabular-nums sm:self-auto sm:text-xs"
          >
            0{activeIndex + 1} / 0{total}
          </span>
        </div>

        {/* Swipeable 3-Card Carousel Track (all slides stay in DOM for SEO indexing) */}
        <div
          className="mt-5 overflow-hidden touch-pan-y select-none sm:mt-7"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onClickCapture={handleClickCapture}
        >
          <div
            className={`flex ${
              isDragging || reducedMotion
                ? "transition-none"
                : "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            }`}
            style={{
              transform: `translate3d(calc(-${activeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
            }}
          >
            {guides.map((guide, slideIdx) => {
              const isActive = slideIdx === activeIndex;
              return (
                <div
                  key={guide.id}
                  id={`sourcing-panel-${guide.id}`}
                  role="tabpanel"
                  aria-labelledby={`sourcing-tab-${guide.id}`}
                  aria-hidden={!isActive}
                  className="grid w-full shrink-0 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6 2xl:gap-7"
                >
                  {guide.items.map((item) => {
                    const CardIcon = ICON_MAP[item.icon] || Package;
                    return (
                      <article
                        key={`${guide.id}-${item.q}`}
                        className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-200/90 bg-[#FAF9F7] p-4 shadow-[0_12px_32px_-26px_rgba(13,26,61,0.2)] transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-accent-300 sm:p-6 sm:[&:last-child]:col-span-2 lg:[&:last-child]:col-span-1"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-[#0D1A3D] via-[#C9A24B] to-[#0D1A3D] opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                        />
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE]">
                            <CardIcon
                              className="size-4.5"
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                          </span>
                          <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#8C6A1D]">
                            {item.eyebrow}
                          </span>
                        </div>
                        <h3 className="mt-4 font-display text-[16px] font-bold leading-snug tracking-[-0.01em] text-primary-950">
                          {item.q}
                        </h3>
                        <p className="mt-2 select-text text-[13.5px] leading-[1.75] text-gray-600 sm:text-sm">
                          {item.addressLinkText ? (
                            <>
                              {item.beforeAddress}
                              <a
                                href={STORE_INFO.mapsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                tabIndex={isActive ? 0 : -1}
                                className="font-semibold text-[#0D1A3D] underline decoration-[#C9A24B] underline-offset-2 transition-colors hover:text-[#8C6A1D]"
                              >
                                {item.addressLinkText}
                              </a>
                              {item.afterAddress}
                            </>
                          ) : (
                            item.a
                          )}
                        </p>
                        <Link
                          href={item.href}
                          tabIndex={isActive ? 0 : -1}
                          className="mt-auto inline-flex items-center gap-1.5 pt-5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:text-[#8C6A1D]"
                        >
                          <span>{item.linkLabel}</span>
                          <ArrowRight
                            className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                            aria-hidden="true"
                          />
                        </Link>
                      </article>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* Mobile dots & arrows */}
        <div className="mt-5 flex items-center justify-between gap-4 sm:hidden">
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous sourcing guide"
            className="inline-flex size-10 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full border border-[#DCE2EE] bg-white text-[#0D1A3D] active:bg-[#0D1A3D] active:text-white"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </button>

          <div className="flex items-center gap-2">
            {guides.map((guide, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={guide.id}
                  type="button"
                  onClick={() => goTo(idx)}
                  aria-label={`Show ${guide.tabLabel} guide`}
                  aria-current={isActive ? "true" : undefined}
                  className="flex min-h-8 min-w-4 cursor-pointer touch-manipulation items-center justify-center"
                >
                  <span
                    aria-hidden="true"
                    className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                      isActive ? "w-6 bg-[#0D1A3D]" : "w-1.5 bg-[#CBD5E1]"
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={goNext}
            aria-label="Next sourcing guide"
            className="inline-flex size-10 cursor-pointer touch-manipulation select-none items-center justify-center rounded-full border border-[#DCE2EE] bg-white text-[#0D1A3D] active:bg-[#0D1A3D] active:text-white"
          >
            <ArrowRight className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Full Wholesale Store Internal Links (keeps featured 3 in context) */}
        <div className="mt-6 flex flex-col gap-3 border-t border-gray-200/80 pt-4 sm:mt-9 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:pt-5">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2 sm:gap-y-2">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8C6A1D] sm:mr-1 sm:text-[11px]">
              More wholesale stock
            </span>
            <div className="no-scrollbar -mx-5 flex flex-nowrap items-center gap-2 overflow-x-auto px-5 pb-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
              {STOREFRONT_MORE_CATEGORIES.map((cat) => (
                <Link
                  key={cat.href}
                  href={cat.href}
                  className="stock-link-chip shrink-0 whitespace-nowrap"
                >
                  {cat.label}
                </Link>
              ))}
            </div>
          </div>
          <Link
            href="/shop"
            className="inline-flex min-h-9 w-fit shrink-0 touch-manipulation items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-[#0D1A3D] transition-colors hover:text-[#8C6A1D]"
          >
            <span>Browse full catalog</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
