export const COOKIE_CONSENT_KEY = "site_cookie_consent";
export const COOKIE_CONSENT_EVENT = "cookie-consent-updated";
export const OPEN_COOKIE_SETTINGS_EVENT = "open-cookie-settings";

const TWELVE_MONTHS_MS = 365 * 24 * 60 * 60 * 1000;

export function readCookieConsent() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (
      typeof parsed.updatedAt === "number" &&
      Date.now() - parsed.updatedAt > TWELVE_MONTHS_MS
    ) {
      window.localStorage.removeItem(COOKIE_CONSENT_KEY);
      return null;
    }
    return {
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
      updatedAt: parsed.updatedAt || Date.now(),
    };
  } catch {
    return null;
  }
}

export function isAnalyticsAllowed() {
  const stored = readCookieConsent();
  // Opted in by default until the visitor explicitly opts out.
  return stored ? Boolean(stored.analytics) : true;
}

export function isMarketingAllowed() {
  const stored = readCookieConsent();
  return stored ? Boolean(stored.marketing) : true;
}

export function saveCookieConsent({ analytics, marketing }) {
  const payload = {
    analytics: Boolean(analytics),
    marketing: Boolean(marketing),
    updatedAt: Date.now(),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors.
    }
    window.dispatchEvent(
      new CustomEvent(COOKIE_CONSENT_EVENT, { detail: payload })
    );
  }
  return payload;
}

export function openCookieSettings() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
  }
}
