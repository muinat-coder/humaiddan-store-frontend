"use client";

export const GOOGLE_CLIENT_ID = (
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || ""
).trim();

const GSI_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
const GSI_SCRIPT_ATTR = "data-humaiddan-gsi";

let gsiLoadPromise = null;

/**
 * Loads Google Identity Services once with a 6s timeout so slow networks
 * or ad-blockers never leave the sign-in UI stuck loading.
 */
export function loadGoogleIdentityScript(clientId = GOOGLE_CLIENT_ID) {
  if (typeof window === "undefined" || !clientId) {
    return Promise.resolve(false);
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve(true);
  }

  if (gsiLoadPromise) {
    return gsiLoadPromise;
  }

  gsiLoadPromise = new Promise((resolve) => {
    let settled = false;
    let timeoutId = null;

    const finish = (ok) => {
      if (settled) return;
      settled = true;
      if (timeoutId) window.clearTimeout(timeoutId);
      if (!ok) gsiLoadPromise = null;
      resolve(ok);
    };

    timeoutId = window.setTimeout(
      () => finish(Boolean(window.google?.accounts?.id)),
      6000
    );

    const existing = document.querySelector(`script[${GSI_SCRIPT_ATTR}="true"]`);
    if (existing) {
      if (window.google?.accounts?.id) {
        finish(true);
      } else {
        existing.addEventListener(
          "load",
          () => finish(Boolean(window.google?.accounts?.id)),
          { once: true }
        );
        existing.addEventListener("error", () => finish(false), { once: true });
      }
      return;
    }

    const script = document.createElement("script");
    script.src = GSI_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.setAttribute(GSI_SCRIPT_ATTR, "true");
    script.onload = () => finish(Boolean(window.google?.accounts?.id));
    script.onerror = () => finish(false);
    document.head.appendChild(script);
  });

  return gsiLoadPromise;
}
