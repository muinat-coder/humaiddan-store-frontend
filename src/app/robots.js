const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://humaiddanstore.com";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/account",
          "/account/",
          "/checkout",
          "/checkout/",
          "/cart",
          "/wishlist",
          "/login",
          "/register",
          "/forgot-password",
          "/design-system",
          "/api/",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
