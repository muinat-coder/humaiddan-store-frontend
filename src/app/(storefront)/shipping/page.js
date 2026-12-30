import { ShippingGuide } from "@/components/storefront/ShippingGuide";
import { CORE_SEO_KEYWORDS } from "@/lib/sourcing-guides";

export const metadata = {
  title: "Shipping & Delivery | Humaiddan Stores Lagos",
  description:
    "Free shop pickup in Abule Egba, Lagos dispatch riders, and Tuesday/Friday interstate park delivery for wholesale clothing orders across Nigeria.",
  keywords: CORE_SEO_KEYWORDS,
  alternates: {
    canonical: "/shipping",
  },
};

export default function ShippingPage() {
  return <ShippingGuide />;
}
