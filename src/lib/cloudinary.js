/**
 * Cloudinary Free-Tier Preset Helper
 *
 * Keeps transformations capped to 4 fixed named presets so monthly
 * Cloudinary credits aren't exhausted by arbitrary responsive widths.
 *
 * Create these 4 named transformations in Cloudinary Console:
 *   t_thumb  -> c_fill,w_120,h_150,f_auto,q_auto:eco
 *   t_card   -> c_fill,g_auto,w_480,h_600,f_auto,q_auto:good
 *   t_detail -> c_limit,w_960,f_auto,q_auto:good
 *   t_hero   -> c_fill,g_auto,w_1440,f_auto,q_auto:good
 */

export const CLOUDINARY_PRESETS = {
  thumb: "t_thumb",
  card: "t_card",
  detail: "t_detail",
  hero: "t_hero",
};

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";

/**
 * Returns a transformed Cloudinary URL when given a public_id or Cloudinary URL.
 * Local paths ("/images/...") and non-Cloudinary URLs are returned unchanged.
 */
export function getCloudinaryUrl(src, preset = "card") {
  if (!src || typeof src !== "string") return "";

  // Leave local static assets, data URLs, and blob URLs untouched (served by Vercel CDN).
  if (
    src.startsWith("/") ||
    src.startsWith("data:") ||
    src.startsWith("blob:")
  ) {
    return src;
  }

  const namedTransform =
    CLOUDINARY_PRESETS[preset] || CLOUDINARY_PRESETS.card;

  // Already a full Cloudinary URL - inject preset if not already present.
  if (src.includes("res.cloudinary.com/")) {
    const marker = "/image/upload/";
    const idx = src.indexOf(marker);
    if (idx === -1) return src;
    const prefix = src.slice(0, idx + marker.length);
    const rest = src.slice(idx + marker.length);
    if (
      Object.values(CLOUDINARY_PRESETS).some((t) => rest.startsWith(`${t}/`)) ||
      rest.startsWith("v") === false && rest.includes("f_auto")
    ) {
      return src;
    }
    return `${prefix}${namedTransform}/${rest}`;
  }

  // Leave other external URLs untouched.
  if (src.startsWith("http://") || src.startsWith("https://")) {
    return src;
  }

  // Treat bare string as Cloudinary public_id when cloud name is configured.
  if (!CLOUD_NAME) return src;
  const cleanId = src.replace(/^\/+/, "");
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${namedTransform}/${cleanId}`;
}
