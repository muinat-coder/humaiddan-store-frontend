import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-jakarta",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ),
  title: "Humaiddan Stores | Quality & Affordable Fashion",
  description:
    "Humaiddan Stores serves Nigeria with quality, affordable clothing, shoes, bags, and accessories for kids, women, men, distributors, and wholesale buyers.",
  openGraph: {
    title: "Humaiddan Stores | Great Quality. Best Prices.",
    description:
      "Fashion for kids, women, men, distributors, and wholesale buyers across Nigeria.",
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
      <body className="min-h-screen bg-white text-gray-900 antialiased">
        {children}
        <Toaster
          position="bottom-right"
          richColors
          toastOptions={{
            style: {
              fontFamily: "var(--font-sans)",
              borderRadius: "10px",
            },
          }}
        />
      </body>
    </html>
  );
}
