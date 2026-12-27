import { ShippingGuide } from "@/components/storefront/ShippingGuide";

export const metadata = {
  title: "Shipping & Delivery | Humaiddan Stores",
  description:
    "Humaiddan Stores Shop pickup, dispatch rider delivery, and nationwide interstate park waybill delivery from Lagos.",
  alternates: {
    canonical: "/shipping",
  },
};

export default function ShippingPage() {
  return <ShippingGuide />;
}
