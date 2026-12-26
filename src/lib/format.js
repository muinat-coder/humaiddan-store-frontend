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
