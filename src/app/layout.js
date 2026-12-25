import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { AppToaster } from "@/components/shared/AppToaster";
import { CookieConsentBanner } from "@/components/shared/CookieConsentBanner";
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

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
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
    images: ["/images/hero.png"],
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
      <body className="min-h-screen bg-white text-gray-900 antialiased">
        {children}
        <AppToaster />
        <CookieConsentBanner />
        <GoogleAnalytics />
      </body>
    </html>
  );
}
