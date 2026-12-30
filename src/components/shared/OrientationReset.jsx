"use client";

import { useEffect, useRef } from "react";

/**
 * Resets transient UI layout state cleanly when a mobile/tablet device rotates
 * between portrait and landscape:
 *  - Closes the software keyboard on focused text inputs (stops stuck zoom/offset)
 *  - Resets any stray horizontal scroll offset left by mobile browsers
 *  - Dispatches `hmd:orientation-change` so drawers/menus reset cleanly
 *  - Fires a frame-aligned resize signal so carousels & grids recalculate widths
 * Does not reload the page or change the current route.
 */
export function OrientationReset() {
  const lastOrientationRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia?.("(orientation: landscape)");
    if (!mq) return;

    lastOrientationRef.current = mq.matches ? "landscape" : "portrait";

    let rafId = 0;
    let timerId = 0;

    function handleOrientationSwitch(isLandscape) {
      const next = isLandscape ? "landscape" : "portrait";
      if (next === lastOrientationRef.current) return;
      lastOrientationRef.current = next;

      // Only reset on mobile/tablet sized screens (never interfere with desktop resizes)
      const isCompactDevice =
        Math.min(window.screen?.width || 9999, window.screen?.height || 9999) < 1024 ||
        window.innerWidth < 1024;
      if (!isCompactDevice) return;

      // Dismiss active software keyboard to prevent iOS/Android shifted viewports
      const active = document.activeElement;
      if (
        active &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT")
      ) {
        active.blur?.();
      }

      // Broadcast so drawers, overlays, and dropdowns reset cleanly
      window.dispatchEvent(
        new CustomEvent("hmd:orientation-change", {
          detail: { orientation: next },
        })
      );

      // Clear any stray horizontal scroll offset and recalculate layout after browser settles
      window.clearTimeout(timerId);
      cancelAnimationFrame(rafId);
      timerId = window.setTimeout(() => {
        if (window.scrollX !== 0) {
          window.scrollTo({ left: 0, behavior: "instant" });
        }
        rafId = requestAnimationFrame(() => {
          window.dispatchEvent(new Event("resize"));
        });
      }, 80);
    }

    const onMediaChange = (event) => handleOrientationSwitch(event.matches);
    const onLegacyChange = () => handleOrientationSwitch(mq.matches);

    mq.addEventListener?.("change", onMediaChange);
    window.addEventListener("orientationchange", onLegacyChange);

    return () => {
      mq.removeEventListener?.("change", onMediaChange);
      window.removeEventListener("orientationchange", onLegacyChange);
      window.clearTimeout(timerId);
      cancelAnimationFrame(rafId);
    };
  }, []);

  return null;
}
