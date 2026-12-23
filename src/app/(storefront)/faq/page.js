import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export const metadata = { title: "FAQ | Humaiddan Stores" };

const FAQS = [
  { q: "How do bundles and wholesale orders work?", a: "Every product is supplied in 10-piece bundles designed for boutiques, resellers, and distributors. Approved wholesale buyers and distributors unlock deeper tiered bulk pricing and mixed-size cartons." },
  { q: "Do you deliver outside Lagos?", a: "Yes. We dispatch orders nationwide across Nigeria including Abuja, Port Harcourt, Kano, Ibadan, Onitsha, and more." },
  { q: "How do I apply for wholesale pricing?", a: "Complete the Wholesale Application form under /wholesale/apply. Our trade team reviews every application and assigns the right customer tier." },
  { q: "Is checkout live on this preview?", a: "No. This is Stage 1 (Frontend UI Preview) using realistic mock data. Payments and backend APIs will be connected in Stage 2 after review." },
];

export default function FaqPage() {
  return (
    <div className="site-container py-12 md:py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="display-heading text-[clamp(2.2rem,4.4vw,3.6rem)] text-primary-500">
          FREQUENT <span className="display-italic text-accent-800">QUESTIONS.</span>
        </h1>
        <Accordion type="single" collapsible className="mt-10 border-t border-gray-300">
          {FAQS.map((item, idx) => (
            <AccordionItem key={item.q} value={`faq-${idx}`}>
              <AccordionTrigger>{item.q}</AccordionTrigger>
              <AccordionContent>{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
}
