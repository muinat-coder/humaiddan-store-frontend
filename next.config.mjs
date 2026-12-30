import path from "node:path";
import { fileURLToPath } from "node:url";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isProduction = process.env.NODE_ENV === "production";

function getApiOrigin() {
  const raw = process.env.NEXT_PUBLIC_API_URL;
  if (!raw) return "";
  try {
    return new URL(raw).origin;
  } catch {
    return "";
  }
}

const apiOrigin = getApiOrigin();
const CSP_DIRECTIVES = [
  "default-src 'self'",
  [
    "script-src 'self' 'unsafe-inline'",
    isProduction ? "'wasm-unsafe-eval'" : "'unsafe-eval'",
    "https://accounts.google.com https://www.googletagmanager.com",
  ]
    .filter(Boolean)
    .join(" "),
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://accounts.google.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://res.cloudinary.com https://lh3.googleusercontent.com https://www.google-analytics.com https://*.google-analytics.com https://*.googletagmanager.com",
  [
    "connect-src 'self'",
    apiOrigin,
    "https://api.cloudinary.com",
    "https://res.cloudinary.com",
    "https://accounts.google.com",
    "https://www.google-analytics.com",
    "https://*.google-analytics.com",
    "https://*.analytics.google.com",
    "https://*.googletagmanager.com",
    !isProduction
      ? "http://localhost:* http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*"
      : "",
  ]
    .filter(Boolean)
    .join(" "),
  "worker-src 'self' blob:",
  "frame-src 'self' blob: https://accounts.google.com https://www.google.com https://maps.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
];

const securityHeaders = [
  { key: "Content-Security-Policy", value: CSP_DIRECTIVES.join("; ") },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ...(isProduction
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

/** @type {(phase: string) => import('next').NextConfig} */
export default function createNextConfig(phase) {
  return {
    outputFileTracingRoot: __dirname,
    // Keep dev and production build artifacts separate so `next build`
    // never deletes manifests out from under a running `next dev` server.
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    reactStrictMode: true,
    poweredByHeader: false,
    compress: true,
    experimental: {
      optimizePackageImports: ["lucide-react", "recharts"],
    },
    images: {
      // Keep Vercel Image Optimization at 0 transformations; serve optimized
      // static assets from /public and dynamic photos via Cloudinary presets.
      unoptimized: true,
    },
    async redirects() {
      // Keep old /images/*.jpg URLs (existing DB records, order snapshots, caches)
      // working seamlessly after removing static .jpg files.
      return [
        {
          source: "/home",
          destination: "/",
          permanent: true,
        },
        {
          source: "/images/:name.jpg",
          destination: "/images/:name.webp",
          permanent: true,
        },
        {
          source: "/images/:name.jpeg",
          destination: "/images/:name.webp",
          permanent: true,
        },
      ];
    },
    async headers() {
      return [
        {
          source: "/coming-soon",
          headers: [
            {
              key: "X-Robots-Tag",
              value: "noindex, nofollow, noarchive",
            },
          ],
        },
        {
          source: "/:path*",
          headers: securityHeaders,
        },
        {
          source: "/images/:path*",
          headers: [
            {
              key: "Cache-Control",
              value: "public, max-age=31536000, immutable",
            },
          ],
        },
        {
          source: "/fonts/:path*",
          headers: [
            {
              key: "Cache-Control",
              value: "public, max-age=31536000, immutable",
            },
          ],
        },
        {
          source: "/pdf.worker.min.mjs",
          headers: [
            {
              key: "Cache-Control",
              value: "public, max-age=31536000, immutable",
            },
          ],
        },
      ];
    },
  };
}
