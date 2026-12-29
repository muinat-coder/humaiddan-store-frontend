export function formatNaira(amount) {
  const numeric = Number(amount) || 0;
  const formatted = new Intl.NumberFormat("en-NG", {
    maximumFractionDigits: 0,
  }).format(numeric);
  return `\u20A6${formatted}`;
}

export function formatShortDate(dateString) {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatRelativeTime(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  if (diffMs < 0) return "Just now";

  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return date.toDateString() === now.toDateString()
      ? `${hours} hr${hours === 1 ? "" : "s"} ago`
      : "Yesterday";
  }

  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;

  const weeks = Math.floor(days / 7);
  if (days < 30) return `${weeks} ${weeks === 1 ? "week" : "weeks"} ago`;

  const months = Math.floor(days / 30);
  if (months < 12) return `${months} ${months === 1 ? "month" : "months"} ago`;

  const years = Math.floor(months / 12);
  return `${years} ${years === 1 ? "year" : "years"} ago`;
}

export function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Converts user-entered names/titles to Proper Case while leaving ALL-CAPS strings
 * and mixed-case words (e.g., "iPhone", "McDonald", "PAT PAT") untouched.
 * Never use on emails, slugs, SKUs, passwords, promo codes, references, or URLs.
 */
export function toProperCase(input = "") {
  const str = String(input ?? "").trim().replace(/\s+/g, " ");
  if (!str) return "";
  const letters = str.replace(/[^a-zA-Z]/g, "");
  if (letters.length > 0 && letters === letters.toUpperCase()) return str;
  return str.replace(/(^|[\s\-/'’(])([a-z][^\s\-/'’()]*)/g, (match, sep, word) => {
    if (/[A-Z]/.test(word)) return match;
    if ((sep === "'" || sep === "’") && /^(s|t|d|m|re|ve|ll)\b/i.test(word)) return match;
    return `${sep}${word[0].toUpperCase()}${word.slice(1)}`;
  });
}

const CATEGORY_SKU_PREFIX = {
  "adult-jeans": "JNS",
  "amazon-ladies-wears": "AMZ",
  bags: "BAG",
  kids: "KID",
  "ladies-dresses": "DRS",
  "ladies-wear": "LDY",
  "mens-wear": "MEN",
  shoes: "SHO",
  "unisex-round-neck": "RNK",
  "unisex-vintage-shirt": "VNT",
  "pat-pat": "PTP",
  "children-mix-wears": "CMX",
};

export function getSkuPrefix(categorySlug = "", categoryName = "") {
  const slug = String(categorySlug || "").trim().toLowerCase();
  if (slug && CATEGORY_SKU_PREFIX[slug]) return CATEGORY_SKU_PREFIX[slug];

  const cleaned = String(categoryName || slug || "PRD")
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, "")
    .trim();

  const words = cleaned.split(/[\s-]+/).filter(Boolean);
  if (words.length >= 3) return `${words[0][0]}${words[1][0]}${words[2][0]}`;
  if (words.length === 2) return `${words[0][0]}${words[1].slice(0, 2)}`.padEnd(3, "X").slice(0, 3);
  const single = words[0] || "PRD";
  const consonants = single.slice(1).replace(/[AEIOU]/g, "");
  return `${single[0]}${consonants}${single.slice(1)}`.slice(0, 3).padEnd(3, "X");
}

export function buildLocalNextSku(categorySlug = "", categoryName = "", existingProducts = []) {
  const prefix = getSkuPrefix(categorySlug, categoryName);
  const pattern = new RegExp(`^${prefix}-(\\d+)$`, "i");
  let maxNum = 0;
  for (const prod of existingProducts || []) {
    const match = String(prod?.sku || "").match(pattern);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (Number.isFinite(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}-${String(maxNum + 1).padStart(3, "0")}`;
}

/**
 * Extracts the first usable phone number from a field that may hold multiple
 * numbers separated by "/", ",", ";", "or", "and", or line breaks.
 */
export function extractFirstPhone(raw = "") {
  const text = String(raw || "").trim();
  if (!text) return "";
  const parts = text
    .split(/[/,;\n|]+|\b(?:or|and)\b/i)
    .map((p) => p.trim())
    .filter((p) => /\d{7,}/.test(p.replace(/\D/g, "")));
  return parts[0] || text;
}

/**
 * Normalizes the first phone number to WhatsApp international digits without "+".
 * Returns "" if missing/dummy/invalid so callers fall back to `https://wa.me/?text=...`
 * instead of triggering WhatsApp's "Phone number shared via url is invalid" error.
 */
export function normalizeWhatsAppDigits(raw = "") {
  const first = extractFirstPhone(raw);
  let digits = String(first || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) digits = digits.slice(2);
  // Guard against two Nigerian numbers accidentally concatenated without a separator
  if (digits.length >= 20) {
    if (digits.startsWith("234") && digits.length >= 23) digits = digits.slice(0, 13);
    else if (digits.startsWith("0") && digits.length >= 22) digits = digits.slice(0, 11);
    else digits = digits.slice(0, 13);
  }
  if (digits.startsWith("2340") && digits.length === 14) {
    digits = `234${digits.slice(4)}`;
  } else if (digits.startsWith("0") && digits.length === 11) {
    digits = `234${digits.slice(1)}`;
  } else if (digits.length === 10 && /^[789]/.test(digits)) {
    digits = `234${digits}`;
  }
  if (/^0+$/.test(digits) || digits.length < 10 || digits.length > 15) return "";
  return digits;
}

export function buildSafeWhatsAppUrl(phone = "", text = "") {
  const digits = normalizeWhatsAppDigits(phone);
  const encoded = text ? `?text=${encodeURIComponent(text)}` : "";
  return digits ? `https://wa.me/${digits}${encoded}` : `https://wa.me/${encoded}`;
}

/**
 * Formats Nigerian phone numbers in crisp local display spacing:
 * "+2349064657602" / "09064657602" / "9064657602" -> "0906 465 7602".
 * Leaves non-Nigerian numbers completely untouched as entered.
 */
export function formatDisplayPhone(raw = "") {
  const text = String(raw || "").trim();
  if (!text) return "";

  const formatSingle = (part) => {
    const trimmed = String(part || "").trim();
    if (!trimmed) return "";

    // Explicitly leave non-Nigerian international numbers untouched.
    if (trimmed.startsWith("+") && !/^\+\s*234/.test(trimmed)) return trimmed;
    const rawDigits = trimmed.replace(/\D/g, "");
    if (!rawDigits) return trimmed;
    if (rawDigits.startsWith("00") && !rawDigits.startsWith("00234")) return trimmed;

    let digits = rawDigits;
    if (digits.startsWith("00234")) {
      digits = digits.slice(2);
    }
    if (digits.startsWith("2340") && digits.length === 14) {
      digits = `0${digits.slice(4)}`;
    } else if (digits.startsWith("234") && digits.length === 13) {
      digits = `0${digits.slice(3)}`;
    } else if (digits.length === 10 && /^[789][01]\d{8}$/.test(digits)) {
      digits = `0${digits}`;
    }

    // Only format genuine Nigerian mobile prefixes (070, 080, 081, 090, 091).
    if (/^0[789][01]\d{8}$/.test(digits)) {
      return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`;
    }
    return trimmed;
  };

  if (/[,;/|\n]/.test(text)) {
    return text
      .split(/[,;/|\n]+/)
      .map(formatSingle)
      .filter(Boolean)
      .join(", ");
  }
  return formatSingle(text);
}
