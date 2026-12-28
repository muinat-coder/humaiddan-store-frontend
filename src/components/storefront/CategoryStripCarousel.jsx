"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { getCloudinaryUrl } from "@/lib/cloudinary";

const AUTOPLAY_INTERVAL_MS = 4500;

export function CategoryStripCarousel({ categories = [] }) {
  const items = useMemo(
    () => (Array.isArray(categories) ? categories : []),
    [categories]
  );
  const total = items.length;

  const extended = useMemo(() => {
    if (total === 0) return [];
    return [...items, ...items, ...items];
  }, [items, total]);

  const [trackIndex, setTrackIndex] = useState(total);
  const [animate, setAnimate] = useState(true);
  const [visibleCount, setVisibleCount] = useState(3);
  const [dragOffsetPx, setDragOffsetPx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const pointerStartXRef = useRef(null);
  const pointerStartYRef = useRef(null);
  const didDragRef = useRef(false);
  const dragLockedAxisRef = useRef(null);
  const viewportRef = useRef(null);

  useEffect(() => {
    setReducedMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
    function updateVisible() {
      const w = window.innerWidth;
      if (w >= 640) setVisibleCount(3);
      else setVisibleCount(2.15);
    }
    updateVisible();
    window.addEventListener("resize", updateVisible, { passive: true });
    return () => window.removeEventListener("resize", updateVisible);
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

  useEffect(() => {
    if (total <= 1 || isPaused || isDragging || reducedMotion) return;
    const id = window.setInterval(() => {
      step(1);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [total, isPaused, isDragging, reducedMotion, step]);

  function handleTransitionEnd(e) {
    if (e.target !== e.currentTarget || e.propertyName !== "transform") return;
    if (trackIndex >= total * 2) {
      setAnimate(false);
      setTrackIndex((prev) => prev - total);
    } else if (trackIndex < total) {
      setAnimate(false);
      setTrackIndex((prev) => prev + total);
    }
  }

  useEffect(() => {
    if (!animate) {
      const raf = requestAnimationFrame(() => setAnimate(true));
      return () => cancelAnimationFrame(raf);
    }
  }, [animate]);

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
      const threshold = Math.min(64, (viewportRef.current?.clientWidth || 320) * 0.14);
      if (dx <= -threshold) step(1);
      else if (dx >= threshold) step(-1);
      else setAnimate(true);
    }

    window.setTimeout(() => {
      didDragRef.current = false;
    }, 60);
  }

  if (total === 0) return null;

  const slotWidthPct = 100 / visibleCount;

  return (
    <div
      aria-roledescription="carousel"
      aria-label="Wholesale categories"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="min-w-0"
    >
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        className={`overflow-hidden touch-pan-y select-none ${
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
          {extended.map((item, idx) => (
            <div
              key={`${item.slug || item.id}-${idx}`}
              style={{ width: `${slotWidthPct}%` }}
              className="shrink-0 pr-3 sm:pr-4"
            >
              <Link
                href={`/categories/${item.slug}`}
                draggable={false}
                onClick={(e) => {
                  if (didDragRef.current) e.preventDefault();
                }}
                className="group relative block aspect-[3/4] overflow-hidden rounded-2xl bg-[#0D1A3D] shadow-[0_18px_36px_-22px_rgba(13,26,61,0.3)] ring-1 ring-black/5 transition-all duration-300 hover:shadow-[0_26px_48px_-22px_rgba(13,26,61,0.42)]"
              >
                <Image
                  src={getCloudinaryUrl(item.image || "/images/cat-kids-wear.webp", "card")}
                  alt={`Wholesale ${item.name} at ${STORE_INFO.name} Lagos`}
                  fill
                  draggable={false}
                  sizes="(max-width: 639px) 46vw, 22vw"
                  className="editorial-zoom pointer-events-none object-cover object-[50%_20%]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#071129]/88 via-[#071129]/24 via-45% to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2.5px] origin-left scale-x-0 bg-[#EAD08B] transition-transform duration-500 ease-out group-hover:scale-x-100"
                />
                <div className="absolute inset-x-2.5 bottom-2.5 flex items-end justify-between gap-2 sm:inset-x-4 sm:bottom-4">
                  <span className="font-display text-[11.5px] font-semibold leading-tight text-white sm:text-sm">
                    {item.shortLabel || item.name}
                  </span>
                  <span className="hidden size-7 shrink-0 items-center justify-center rounded-full bg-white/95 text-[#0D1A3D] transition-all duration-300 group-hover:scale-105 group-hover:bg-[#EAD08B] sm:inline-flex">
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </div>

      {total > 1 && (
        <div className="mt-4 flex items-center justify-end gap-2">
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
      )}
    </div>
  );
}
