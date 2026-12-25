"use client";

import { useEffect } from "react";
import { trackPurchase } from "@/lib/analytics";
import { COOKIE_CONSENT_EVENT } from "@/lib/cookie-consent";

export function PurchaseTracker({ orderId, total }) {
  useEffect(() => {
    if (!orderId) return;
    const key = `ga_purchase_tracked:${orderId}`;

    function sendIfNeeded() {
      try {
        if (window.sessionStorage.getItem(key) === "1") return;
      } catch {
        // Ignore sessionStorage errors.
      }
      const sent = trackPurchase(orderId, Number(total) || 0, []);
      if (sent) {
        try {
          window.sessionStorage.setItem(key, "1");
        } catch {
          // Ignore sessionStorage errors.
        }
      }
    }

    sendIfNeeded();
    // Retry slightly later if user grants analytics consent on confirmation page
    window.addEventListener(COOKIE_CONSENT_EVENT, sendIfNeeded);
    return () => {
      window.removeEventListener(COOKIE_CONSENT_EVENT, sendIfNeeded);
    };
  }, [orderId, total]);

  return null;
}
