import { ShippingGuide } from "@/components/storefront/ShippingGuide";

export const metadata = {
  title: "Shipping & Delivery | Humaiddan Stores",
  description:
    "Lagos warehouse pickup, dispatch rider delivery, and nationwide interstate park waybill delivery from Abulegba, Lagos.",
  alternates: {
    canonical: "/shipping",
  },
};

export default function ShippingPage() {
  return <ShippingGuide />;
}
