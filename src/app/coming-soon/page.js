import { ComingSoonPage } from "@/components/storefront/ComingSoonPage";

export const metadata = {
  title: "Coming Soon | Humaiddan Stores",
  description:
    "Preview the Humaiddan Stores coming soon launch page, contact details, and official bank account.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export default function ComingSoonRoutePage() {
  return <ComingSoonPage />;
}
