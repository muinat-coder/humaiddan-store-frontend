const BASE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || "https://www.humaiddanstore.com";

export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/checkout",
          "/checkout/",
          "/cart",
          "/wishlist",
          "/login",
          "/register",
          "/forgot-password",
          "/set-password",
          "/dashboard",
          "/dashboard/",
          "/wholesale/dashboard",
          "/wholesale/dashboard/",
          "/design-system",
          "/coming-soon",
          "/api/",
        ],
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
