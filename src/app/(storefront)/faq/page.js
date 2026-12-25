import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";

export const metadata = { title: "FAQ | Humaiddan Stores" };

const FAQS = [
  {
    q: "How do wholesale orders work?",
    a: "Every product is supplied in wholesale packs designed for boutiques, resellers, and distributors. Approved wholesale buyers and distributors unlock deeper tiered bulk pricing and mixed-size cartons.",
  },
  {
    q: "Do you deliver outside Lagos?",
    a: "Yes. We dispatch orders nationwide across Nigeria including Abuja, Port Harcourt, Kano, Ibadan, Onitsha, and more. Exact park fees are confirmed before dispatch.",
  },
  {
    q: "Are your goods brand-new or thrift?",
    a: "Every piece is 100% brand-new stock. Nothing we sell is thrift, okrika, second-hand, or pre-loved.",
  },
  {
    q: "What is your return policy?",
    a: "Goods sold in good condition are final sale. Please confirm bundle counts, sizes, and details before payment. Genuine shortages or transit damage must be reported within 48 hours of receipt with unboxing proof.",
  },
  {
    q: "How do I apply for distributor pricing?",
    a: "All Humaiddan Stores products already ship at wholesale prices. To unlock extra distributor volume discounts, complete the Distributor Registration form at /distributor/apply. Our team reviews every request and upgrades your account tier.",
  },
];

export default function FaqPage() {
  return (
    <div className="bg-[#FAF9F7]">
      <PageHeroBanner
        eyebrow="Help Center"
        title="FREQUENT QUESTIONS."
        description="Straight answers about wholesale stock, brand-new quality, Lagos pickup, and nationwide delivery."
        breadcrumbs={[{ label: "Home", href: "/home" }, { label: "FAQ" }]}
      />
      <div className="site-container py-12 md:py-20">
        <div className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-6 shadow-xs sm:p-10">
          <Accordion type="single" collapsible className="divide-y divide-gray-200">
            {FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </div>
  );
}
