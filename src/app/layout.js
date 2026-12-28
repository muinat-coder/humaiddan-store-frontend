import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { AppToaster } from "@/components/shared/AppToaster";
import { ImpersonationBanner } from "@/components/shared/ImpersonationBanner";
import { GoogleAnalytics } from "@/components/shared/GoogleAnalytics";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0D1A3D" },
  ],
};

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.humaiddanstore.com"
  ),
  title: "Humaiddan Stores | Luxury Wholesale Fashion for Smart Resellers",
  description:
    "Shop brand-new wears in bulk from our Lagos warehouse. Curated wholesale stock priced for profit with dispatch rider, pickup, and nationwide park delivery across Nigeria.",
  icons: {
    icon: [
      { url: "/favicon-96x96.png", type: "image/png", sizes: "96x96" },
      { url: "/favicon.svg", type: "image/svg+xml" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: {
    title: "Humaiddan Stores",
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "Humaiddan Stores | Great Quality. Best Prices.",
    description:
      "Nigeria's trusted wholesale fashion hub in Lagos for smart resellers and boutique owners.",
    type: "website",
    images: ["/images/hero-og.webp"],
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${inter.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://res.cloudinary.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://res.cloudinary.com" />
      </head>
      <body className="min-h-[100dvh] bg-white text-gray-900 antialiased">
        <ImpersonationBanner />
        {children}
        <AppToaster />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
