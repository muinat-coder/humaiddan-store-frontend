import { DistributorsDirectory } from "@/components/storefront/DistributorsDirectory";
import { CORE_SEO_KEYWORDS } from "@/lib/sourcing-guides";

export const metadata = {
  title: "Authorized Distributors | Humaiddan Stores Wholesale Fashion",
  description:
    "Find verified Humaiddan Stores distributors across Nigeria for wholesale clothing bundles, PatPat bales, ladies polo shirts and night wears.",
  keywords: CORE_SEO_KEYWORDS,
  alternates: {
    canonical: "/distributors",
  },
};

export default function DistributorsPage() {
  return <DistributorsDirectory />;
}
