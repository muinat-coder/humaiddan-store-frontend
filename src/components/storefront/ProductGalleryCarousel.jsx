"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  X,
  ZoomIn,
} from "lucide-react";
import { ProductBadge } from "@/components/storefront/ProductBadge";
import { getCloudinaryUrl } from "@/lib/cloudinary";

const AUTOPLAY_MS = 4500;

export function ProductGalleryCarousel({
  images = [],
  productName,
  badge,
}) {
  const safeImages = images.length > 0 ? images : ["/images/cat-kids-wear.webp"];
  const total = safeImages.length;
  const hasMultiple = total > 1;

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [tabHidden, setTabHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const gestureRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    startTime: 0,
    axis: null,
    lastDelta: 0,
    didSwipe: false,
  });
  const lightboxGestureRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    axis: null,
    lastDelta: 0,
  });
  const [lightboxDragPx, setLightboxDragPx] = useState(0);

  const autoplayActive =
    hasMultiple &&
    !isHovered &&
    !isDragging &&
    !lightboxOpen &&
    !tabHidden &&
    !reducedMotion;

  const goTo = useCallback(
    (nextIndex) => {
      if (!hasMultiple) return;
      setActiveIndex(((nextIndex % total) + total) % total);
    },
    [hasMultiple, total],
  );

  const goPrev = useCallback(() => goTo(activeIndex - 1), [goTo, activeIndex]);
  const goNext = useCallback(() => goTo(activeIndex + 1), [goTo, activeIndex]);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (event) => setReducedMotion(event.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  // Pause autoplay when tab is backgrounded
  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Automatic slide advance (pauses on hover, focus, drag, lightbox, hidden tab)
  useEffect(() => {
    if (!autoplayActive) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, AUTOPLAY_MS);
    return () => window.clearTimeout(timer);
  }, [autoplayActive, activeIndex, total]);

  // Live 1:1 touch swipe with axis locking (preserves vertical page scroll)
  function handleTouchStart(event) {
    if (!hasMultiple || event.touches.length !== 1) return;
    const t = event.touches[0];
    gestureRef.current = {
      active: true,
      startX: t.clientX,
      startY: t.clientY,
      startTime: Date.now(),
      axis: null,
      lastDelta: 0,
      didSwipe: false,
    };
  }

  function handleTouchMove(event) {
    const g = gestureRef.current;
    if (!hasMultiple || !g.active || event.touches.length !== 1) return;
    const t = event.touches[0];
    const dx = t.clientX - g.startX;
    const dy = t.clientY - g.startY;

    if (g.axis === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (g.axis === "x") {
        setIsDragging(true);
      }
    }
    if (g.axis !== "x") return;

    g.lastDelta = dx;
    g.didSwipe = Math.abs(dx) > 10;
    // Soft rubber-band resistance at the first and last image
    const atStart = activeIndex === 0 && dx > 0;
    const atEnd = activeIndex === total - 1 && dx < 0;
    setDragOffsetPx(atStart || atEnd ? dx * 0.35 : dx);
  }

  function handleTouchEnd() {
    const g = gestureRef.current;
    if (!hasMultiple || !g.active) return;
    const delta = g.lastDelta;
    const elapsed = Math.max(1, Date.now() - g.startTime);
    const velocity = Math.abs(delta) / elapsed; // px/ms
    const isHorizontal = g.axis === "x";

    gestureRef.current.active = false;
    gestureRef.current.axis = null;
    gestureRef.current.lastDelta = 0;
    setIsDragging(false);
    setDragOffsetPx(0);

    if (!isHorizontal) return;
    if (Math.abs(delta) >= 38 || (Math.abs(delta) >= 22 && velocity >= 0.35)) {
      if (delta < 0) goNext();
      else goPrev();
    }
  }

  function handleLightboxTouchStart(event) {
    if (!hasMultiple || event.touches.length !== 1) return;
    const t = event.touches[0];
    lightboxGestureRef.current = {
      active: true,
      startX: t.clientX,
      startY: t.clientY,
      axis: null,
      lastDelta: 0,
    };
  }

  function handleLightboxTouchMove(event) {
    const g = lightboxGestureRef.current;
    if (!hasMultiple || !g.active || event.touches.length !== 1) return;
    const t = event.touches[0];
    const dx = t.clientX - g.startX;
    const dy = t.clientY - g.startY;
    if (g.axis === null) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      g.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    }
    if (g.axis !== "x") return;
    g.lastDelta = dx;
    setLightboxDragPx(dx);
  }

  function handleLightboxTouchEnd() {
    const g = lightboxGestureRef.current;
    if (!hasMultiple || !g.active) return;
    const delta = g.lastDelta;
    const isHorizontal = g.axis === "x";
    lightboxGestureRef.current.active = false;
    lightboxGestureRef.current.axis = null;
    lightboxGestureRef.current.lastDelta = 0;
    setLightboxDragPx(0);
    if (!isHorizontal || Math.abs(delta) < 40) return;
    if (delta < 0) goNext();
    else goPrev();
  }

  function handleKeyDown(event) {
    if (!hasMultiple) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrev();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goNext();
    }
  }

  // Lightbox keyboard & scroll lock
  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event) => {
      if (event.key === "Escape") setLightboxOpen(false);
      else if (event.key === "ArrowLeft" && hasMultiple) {
        setActiveIndex((i) => (i - 1 + total) % total);
      } else if (event.key === "ArrowRight" && hasMultiple) {
        setActiveIndex((i) => (i + 1) % total);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [lightboxOpen, hasMultiple, total]);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-3.5">
        {/* Desktop Vertical Thumbnail Rail */}
        {hasMultiple && (
          <div
            role="tablist"
            aria-label="Product images"
            className="hidden sm:flex sm:w-[76px] sm:shrink-0 sm:flex-col sm:gap-2.5 lg:w-[86px]"
          >
            {safeImages.map((src, idx) => {
              const active = activeIndex === idx;
              return (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show image ${idx + 1} of ${total}`}
                  onClick={() => goTo(idx)}
                  className={`group/thumb relative aspect-[3/4] w-full overflow-hidden rounded-xl border-2 bg-gray-100 transition-all duration-300 cursor-pointer ${
                    active
                      ? "border-primary-500 opacity-100 shadow-md shadow-primary-950/12 ring-2 ring-primary-500/15"
                      : "border-transparent opacity-65 hover:-translate-y-0.5 hover:border-gray-300 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={getCloudinaryUrl(src, "thumb")}
                    alt={`${productName} thumbnail ${idx + 1}`}
                    fill
                    sizes="92px"
                    className="object-cover object-[50%_18%] transition-transform duration-300 group-hover/thumb:scale-105"
                  />
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-1 bg-accent-500"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Main Clean Auto-Advancing Editorial Carousel Stage */}
        <div
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          onFocusCapture={() => setIsHovered(true)}
          onBlurCapture={() => setIsHovered(false)}
          aria-roledescription="carousel"
          aria-label={`${productName} gallery`}
          aria-live={autoplayActive ? "off" : "polite"}
          className="group relative min-w-0 flex-1 touch-pan-y overflow-hidden rounded-2xl bg-gray-100 ring-1 ring-gray-200/90 focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          {/* Sliding Horizontal Track with Live Drag & Subtle Depth Settle */}
          <div
            className={`flex aspect-[4/5] w-full motion-reduce:transition-none sm:aspect-[3/4] ${
              isDragging
                ? "transition-none"
                : "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
            }`}
            style={{
              transform: `translate3d(calc(-${activeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
            }}
          >
            {safeImages.map((src, idx) => {
              const isActive = activeIndex === idx;
              return (
                <div
                  key={`slide-${src}-${idx}`}
                  onClick={() => {
                    if (gestureRef.current.didSwipe) {
                      gestureRef.current.didSwipe = false;
                      return;
                    }
                    setLightboxOpen(true);
                  }}
                  className="relative h-full w-full shrink-0 cursor-zoom-in overflow-hidden"
                >
                  <Image
                    src={getCloudinaryUrl(src, "detail")}
                    alt={`${productName} view ${idx + 1}`}
                    fill
                    priority={idx === 0}
                    sizes="(max-width: 1024px) 100vw, 52vw"
                    className={`select-none object-cover object-[50%_18%] transition-transform duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isActive ? "scale-100" : "scale-[1.045]"
                    }`}
                    draggable={false}
                  />
                </div>
              );
            })}
          </div>

          {/* Subtle Bottom Scrim for Minimal Dots */}
          {hasMultiple && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-primary-950/35 to-transparent"
            />
          )}

          {/* Top Left Badge */}
          {badge && (
            <div className="pointer-events-none absolute left-3 top-3 z-10 sm:left-4 sm:top-4">
              <ProductBadge
                label={badge}
                className="rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.04em] shadow-sm backdrop-blur-sm sm:px-3 sm:py-1 sm:text-[11px]"
              />
            </div>
          )}

          {/* Centered Hover Zoom Button (Tap image directly on mobile) */}
          <button
            type="button"
            aria-label="Zoom product image"
            onClick={(event) => {
              event.stopPropagation();
              setLightboxOpen(true);
            }}
            className="press-scale pointer-events-none absolute left-1/2 top-1/2 z-10 hidden size-12 -translate-x-1/2 -translate-y-1/2 scale-95 cursor-pointer items-center justify-center rounded-full border border-white/75 bg-white/92 text-primary-950 opacity-0 shadow-lg shadow-primary-950/20 backdrop-blur-md transition-all duration-200 hover:bg-white sm:flex sm:group-hover:pointer-events-auto sm:group-hover:scale-100 sm:group-hover:opacity-100 sm:focus-visible:pointer-events-auto sm:focus-visible:scale-100 sm:focus-visible:opacity-100"
          >
            <ZoomIn className="size-5" strokeWidth={1.85} />
          </button>

          {/* Prev / Next Floating Glass Arrows */}
          {hasMultiple && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={(event) => {
                  event.stopPropagation();
                  goPrev();
                }}
                className="press-scale absolute left-2.5 top-1/2 z-10 flex size-9 -translate-y-1/2 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-white/60 bg-white/88 text-primary-500 shadow-md backdrop-blur-md transition-all duration-200 hover:bg-white sm:left-3.5 sm:size-10 [@media(hover:hover)]:sm:opacity-0 [@media(hover:hover)]:sm:group-hover:opacity-100 [@media(hover:hover)]:sm:focus-visible:opacity-100"
              >
                <ChevronLeft className="size-4.5 sm:size-5" strokeWidth={2} />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={(event) => {
                  event.stopPropagation();
                  goNext();
                }}
                className="press-scale absolute right-2.5 top-1/2 z-10 flex size-9 -translate-y-1/2 cursor-pointer touch-manipulation items-center justify-center rounded-full border border-white/60 bg-white/88 text-primary-500 shadow-md backdrop-blur-md transition-all duration-200 hover:bg-white sm:right-3.5 sm:size-10 [@media(hover:hover)]:sm:opacity-0 [@media(hover:hover)]:sm:group-hover:opacity-100 [@media(hover:hover)]:sm:focus-visible:opacity-100"
              >
                <ChevronRight className="size-4.5 sm:size-5" strokeWidth={2} />
              </button>
            </>
          )}

          {/* Minimal Centered Dot Indicators (no progress bar, no numbers) */}
          {hasMultiple && (
            <div
              className="absolute inset-x-0 bottom-3.5 z-10 flex items-center justify-center gap-2 sm:bottom-4"
              aria-label="Slide indicators"
            >
              {safeImages.map((_, idx) => {
                const active = activeIndex === idx;
                return (
                  <button
                    key={`dot-${idx}`}
                    type="button"
                    aria-label={`Go to image ${idx + 1} of ${total}`}
                    aria-current={active ? "true" : undefined}
                    onClick={(event) => {
                      event.stopPropagation();
                      goTo(idx);
                    }}
                    className="flex min-h-6 min-w-6 cursor-pointer items-center justify-center rounded-full"
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-2 rounded-full transition-all duration-300 ${
                        active
                          ? "w-5 bg-white shadow-sm"
                          : "w-2 bg-white/60 hover:bg-white/90"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Mobile Horizontal Thumbnail Strip */}
        {hasMultiple && (
          <div
            role="tablist"
            aria-label="Product images"
            className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 sm:hidden"
          >
            {safeImages.map((src, idx) => {
              const active = activeIndex === idx;
              return (
                <button
                  key={`mobile-thumb-${src}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Show image ${idx + 1} of ${total}`}
                  onClick={() => goTo(idx)}
                  className={`relative aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-gray-100 transition-all duration-200 cursor-pointer ${
                    active
                      ? "border-primary-500 opacity-100 ring-2 ring-primary-500/15"
                      : "border-transparent opacity-65"
                  }`}
                >
                  <Image
                    src={getCloudinaryUrl(src, "thumb")}
                    alt={`${productName} thumbnail ${idx + 1}`}
                    fill
                    sizes="72px"
                    className="object-cover object-[50%_18%]"
                  />
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-1 bg-accent-500"
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Fullscreen Editorial Lightbox Modal (portaled to body to escape sticky stacking context) */}
      {lightboxOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${productName} fullscreen gallery`}
            className="fixed inset-0 z-[90] flex flex-col items-center justify-center bg-primary-950/95 p-4 backdrop-blur-md sm:p-8"
            onClick={() => setLightboxOpen(false)}
          >
            <div className="flex w-full max-w-4xl items-center justify-between pb-4 text-white">
              <p className="truncate font-display text-sm font-bold text-white sm:text-base">
                {productName}
              </p>
              <button
                type="button"
                aria-label="Close fullscreen view"
                onClick={() => setLightboxOpen(false)}
                className="press-scale flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white ring-1 ring-white/15 transition-colors hover:bg-white/20 cursor-pointer"
              >
                <X className="size-5" />
              </button>
            </div>

            <div
              className="relative flex w-full max-w-3xl flex-1 touch-pan-y items-center justify-center overflow-hidden"
              onTouchStart={handleLightboxTouchStart}
              onTouchMove={handleLightboxTouchMove}
              onTouchEnd={handleLightboxTouchEnd}
              onTouchCancel={handleLightboxTouchEnd}
              onClick={(event) => event.stopPropagation()}
            >
              <div
                className={`relative h-full max-h-[74dvh] w-full aspect-[3/4] ${
                  lightboxDragPx !== 0
                    ? "transition-none"
                    : "transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                }`}
                style={
                  lightboxDragPx !== 0
                    ? { transform: `translate3d(${lightboxDragPx}px, 0, 0)` }
                    : undefined
                }
              >
                <Image
                  src={getCloudinaryUrl(safeImages[activeIndex], "detail")}
                  alt={`${productName} fullscreen view ${activeIndex + 1}`}
                  fill
                  sizes="90vw"
                  className="object-contain"
                />
              </div>

              {hasMultiple && (
                <>
                  <button
                    type="button"
                    aria-label="Previous image"
                    onClick={goPrev}
                    className="press-scale absolute left-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-white/25 cursor-pointer"
                  >
                    <ChevronLeft className="size-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next image"
                    onClick={goNext}
                    className="press-scale absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/15 backdrop-blur-sm transition-colors hover:bg-white/25 cursor-pointer"
                  >
                    <ChevronRight className="size-5" />
                  </button>
                </>
              )}
            </div>

            {hasMultiple && (
              <div
                className="no-scrollbar mt-4 flex max-w-full gap-2.5 overflow-x-auto pb-1"
                onClick={(event) => event.stopPropagation()}
              >
                {safeImages.map((src, idx) => (
                  <button
                    key={`lb-thumb-${idx}`}
                    type="button"
                    onClick={() => goTo(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={`relative aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-xl border-2 transition-all cursor-pointer ${
                      activeIndex === idx
                        ? "border-accent-400 opacity-100 ring-2 ring-accent-400/25"
                        : "border-transparent opacity-50 hover:opacity-90"
                    }`}
                  >
                    <Image
                      src={getCloudinaryUrl(src, "thumb")}
                      alt={`${productName} thumb ${idx + 1}`}
                      fill
                      sizes="60px"
                      className="object-cover object-[50%_18%]"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}
