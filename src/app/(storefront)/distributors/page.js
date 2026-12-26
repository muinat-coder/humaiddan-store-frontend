import { DistributorsDirectory } from "@/components/storefront/DistributorsDirectory";

export const metadata = {
  title: "Authorized Distributors | Humaiddan Stores",
  description:
    "Browse verified Humaiddan Stores distributors and premium partners grouped by state across Nigeria.",
  alternates: {
    canonical: "/distributors",
  },
};

export default function DistributorsPage() {
  return <DistributorsDirectory />;
}
