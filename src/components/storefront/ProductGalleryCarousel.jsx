"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  Maximize2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function ProductGalleryCarousel({
  images = [],
  productName,
  badge,
  isSaved = false,
  onToggleWishlist,
}) {
  const safeImages = images.length > 0 ? images : ["/images/cat-kids-wear.jpg"];
  const total = safeImages.length;
  const hasMultiple = total > 1;

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef(null);

  function goTo(nextIndex) {
    if (!hasMultiple) return;
    setActiveIndex(((nextIndex % total) + total) % total);
  }

  function goPrev() {
    goTo(activeIndex - 1);
  }

  function goNext() {
    goTo(activeIndex + 1);
  }

  function handleTouchStart(event) {
    if (!hasMultiple) return;
    touchStartX.current = event.touches[0].clientX;
  }

  function handleTouchEnd(event) {
    if (!hasMultiple || touchStartX.current === null) return;
    const delta = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) < 40) return;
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
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-start sm:gap-4">
        {/* Desktop Vertical Thumbnail Rail */}
        {hasMultiple && (
          <div
            role="tablist"
            aria-label="Product images"
            className="hidden sm:flex sm:w-[76px] sm:shrink-0 sm:flex-col sm:gap-3 lg:w-[84px]"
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
                  onClick={() => setActiveIndex(idx)}
                  className={`relative aspect-[3/4] w-full overflow-hidden rounded-lg border-2 bg-gray-100 transition-[border-color,opacity] duration-200 cursor-pointer ${
                    active
                      ? "border-primary-500 opacity-100 shadow-sm"
                      : "border-transparent opacity-65 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={src}
                    alt={`${productName} thumbnail ${idx + 1}`}
                    fill
                    sizes="90px"
                    className="object-cover object-[50%_18%]"
                  />
                </button>
              );
            })}
          </div>
        )}

        {/* Main Swipeable Editorial Carousel Stage */}
        <div
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          aria-roledescription="carousel"
          aria-label={`${productName} gallery`}
          className="group relative flex-1 min-w-0 overflow-hidden rounded-lg bg-gray-100 ring-1 ring-gray-200 focus-visible:outline-2 focus-visible:outline-primary-500"
        >
          {/* Sliding Horizontal Track */}
          <div
            className="flex aspect-[4/5] w-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:aspect-[3/4]"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {safeImages.map((src, idx) => (
              <div
                key={`slide-${src}-${idx}`}
                className="relative h-full w-full shrink-0"
              >
                <Image
                  src={src}
                  alt={`${productName} view ${idx + 1}`}
                  fill
                  priority={idx === 0}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="select-none object-cover object-[50%_18%]"
                  draggable={false}
                />
              </div>
            ))}
          </div>

          {/* Subtle Bottom Vignette for Indicator Contrast */}
          {hasMultiple && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-primary-950/35 to-transparent"
            />
          )}

          {/* Top Left Badge */}
          {badge && (
            <div className="pointer-events-none absolute left-3 top-3 z-10 sm:left-4 sm:top-4">
              <Badge
                className="rounded-sm px-1.5 py-0.5 text-[10px] font-medium tracking-normal normal-case shadow-none sm:px-2 sm:py-1 sm:text-[11px]"
                variant={badge === "Sale" ? "secondary" : "white"}
              >
                {badge}
              </Badge>
            </div>
          )}

          {/* Top Right Actions (Wishlist + Expand Zoom) */}
          <div className="absolute right-2.5 top-2.5 z-10 flex gap-1.5 sm:right-4 sm:top-4 sm:gap-2">
            {onToggleWishlist && (
              <button
                type="button"
                aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
                aria-pressed={isSaved}
                onClick={onToggleWishlist}
                className={`flex size-9 items-center justify-center rounded-full border border-gray-300 bg-white/95 transition-colors sm:size-11 cursor-pointer ${
                  isSaved
                    ? "text-secondary-500"
                    : "text-primary-500 hover:text-secondary-500"
                }`}
              >
                <Heart className={`size-4 sm:size-4.5 ${isSaved ? "fill-current" : ""}`} />
              </button>
            )}
            <button
              type="button"
              aria-label="Zoom image fullscreen"
              onClick={() => setLightboxOpen(true)}
              className="flex size-9 items-center justify-center rounded-full border border-gray-300 bg-white/95 text-primary-500 transition-colors hover:bg-gray-100 sm:size-11 cursor-pointer"
            >
              <Maximize2 className="size-3.5 sm:size-4" strokeWidth={1.9} />
            </button>
          </div>

          {/* Prev / Next Floating Glass Arrows */}
          {hasMultiple && (
            <>
              <button
                type="button"
                aria-label="Previous image"
                onClick={goPrev}
                className="press-scale absolute left-2.5 top-1/2 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary-500 shadow-md backdrop-blur-sm transition-opacity duration-200 hover:bg-white sm:left-3 sm:size-10 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 cursor-pointer"
              >
                <ChevronLeft className="size-4 sm:size-5" strokeWidth={1.9} />
              </button>
              <button
                type="button"
                aria-label="Next image"
                onClick={goNext}
                className="press-scale absolute right-2.5 top-1/2 z-10 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-primary-500 shadow-md backdrop-blur-sm transition-opacity duration-200 hover:bg-white sm:right-3 sm:size-10 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 cursor-pointer"
              >
                <ChevronRight className="size-4 sm:size-5" strokeWidth={1.9} />
              </button>
            </>
          )}

          {/* Bottom Pill Dots + Slide Counter */}
          {hasMultiple && (
            <div className="absolute inset-x-4 bottom-4 z-10 flex items-center justify-between">
              <div className="flex items-center gap-1.5" aria-label="Slide indicators">
                {safeImages.map((_, idx) => {
                  const active = activeIndex === idx;
                  return (
                    <button
                      key={`dot-${idx}`}
                      type="button"
                      aria-label={`Go to image ${idx + 1}`}
                      aria-current={active ? "true" : undefined}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        active
                          ? "w-6 bg-white shadow-sm"
                          : "w-1.5 bg-white/60 hover:bg-white/90"
                      }`}
                    />
                  );
                })}
              </div>
              <span className="rounded-full bg-primary-950/75 px-2.5 py-0.5 text-[10px] font-semibold text-white tabular-nums backdrop-blur-sm sm:px-3 sm:py-1 sm:text-[11px]">
                {activeIndex + 1} / {total}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Editorial Lightbox Modal */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} fullscreen gallery`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-primary-950/95 p-4 backdrop-blur-md sm:p-8"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="flex w-full max-w-4xl items-center justify-between pb-4 text-white">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/80 tabular-nums">
              {productName} · {activeIndex + 1} / {total}
            </span>
            <button
              type="button"
              aria-label="Close fullscreen view"
              onClick={() => setLightboxOpen(false)}
              className="press-scale flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
            >
              <X className="size-5" />
            </button>
          </div>

          <div
            className="relative flex w-full max-w-3xl flex-1 items-center justify-center"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="relative h-full max-h-[75vh] w-full aspect-[3/4]">
              <Image
                src={safeImages[activeIndex]}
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
                  className="press-scale absolute left-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 cursor-pointer"
                >
                  <ChevronLeft className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next image"
                  onClick={goNext}
                  className="press-scale absolute right-0 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 cursor-pointer"
                >
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}
          </div>

          {hasMultiple && (
            <div
              className="mt-4 flex gap-2.5 overflow-x-auto"
              onClick={(event) => event.stopPropagation()}
            >
              {safeImages.map((src, idx) => (
                <button
                  key={`lb-thumb-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`relative aspect-[3/4] w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity cursor-pointer ${
                    activeIndex === idx
                      ? "border-accent-400 opacity-100"
                      : "border-transparent opacity-50 hover:opacity-90"
                  }`}
                >
                  <Image
                    src={src}
                    alt={`${productName} thumb ${idx + 1}`}
                    fill
                    sizes="60px"
                    className="object-cover object-[50%_18%]"
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
