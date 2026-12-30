import { CORE_SEO_KEYWORDS } from "@/lib/sourcing-guides";

export const metadata = {
  title:
    "Contact Us | Humaiddan Stores Wholesale Fashion Lagos",
  description:
    "Contact Humaiddan Stores at 89 Ekoro Road, Abule Egba, Lagos for wholesale orders, PatPat bales, ladies polo, night wears and shipping support.",
  keywords: CORE_SEO_KEYWORDS,
  alternates: {
    canonical: "/contact",
  },
};

export default function ContactLayout({ children }) {
  return children;
}
