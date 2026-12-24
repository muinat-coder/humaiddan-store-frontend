import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { ShippingGuide } from "@/components/storefront/ShippingGuide";

const POLICIES = {
  returns: {
    eyebrow: "Final Sale Policy",
    title: "Final Sale Policy",
    sections: [
      {
        heading: "Goods sold in good condition are final sale",
        body: "Because our bundles are priced strictly for wholesale resale, all goods inspected and sold in good condition are final sale and cannot be returned or exchanged after dispatch or pickup.",
      },
      {
        heading: "Confirm before you order",
        body: "Please double-check bundle counts (10 or 20 pieces), sizes, colors, and category details before confirming your order or making payment. Our Sales Desk is happy to send quick confirmation photos or video previews on WhatsApp.",
      },
      {
        heading: "Transit shortages or genuine defects",
        body: "In the rare event of a count shortage or transit damage upon arrival, report it to our Logistics Desk on WhatsApp within 48 hours of receipt with clear unboxing evidence so we can review and resolve promptly.",
      },
    ],
  },
  privacy: {
    eyebrow: "Legal",
    title: "Privacy Policy",
    sections: [
      {
        heading: "Stage 1 preview",
        body: "Placeholder privacy policy for Stage 1 UI preview. Full legal copy will be finalized before production launch.",
      },
    ],
  },
  terms: {
    eyebrow: "Legal",
    title: "Terms & Conditions",
    sections: [
      {
        heading: "Stage 1 preview",
        body: "Placeholder terms for Stage 1 UI preview. Final wholesale trading terms will be published ahead of Stage 2 launch.",
      },
    ],
  },
};

export function generateStaticParams() {
  return [
    { slug: "returns" },
    { slug: "shipping" },
    { slug: "privacy" },
    { slug: "terms" },
  ];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  if (slug === "shipping") {
    return {
      title: "Shipping & Delivery | Humaiddan Stores",
      description:
        "Abulegba warehouse pickup, Lagos dispatch rider, and nationwide interstate park delivery from Lagos.",
    };
  }
  const policy = POLICIES[slug] || POLICIES.returns;
  return {
    title: `${policy.title} | Humaiddan Stores`,
    description: policy.sections?.[0]?.body?.slice(0, 155),
  };
}

export default async function PolicyPage({ params }) {
  const { slug } = await params;

  if (slug === "shipping") {
    return <ShippingGuide />;
  }

  const policy = POLICIES[slug] || POLICIES.returns;

  return (
    <div className="bg-[#FAF9F7]">
      <PageHeroBanner
        eyebrow={policy.eyebrow}
        title={`${policy.title.toUpperCase()}.`}
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: policy.title },
        ]}
      />
      <div className="site-container py-12 md:py-20">
        <div className="mx-auto max-w-3xl rounded-2xl border border-gray-200 bg-white p-7 shadow-xs sm:p-10 md:p-12">
          <div className="space-y-6">
            {policy.sections.map((section) => (
              <section key={section.heading}>
                <h2 className="font-display text-lg font-bold text-primary-950">
                  {section.heading}
                </h2>
                <p className="mt-2 text-sm leading-[1.8] text-gray-600 sm:text-base">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          <div className="mt-10 flex flex-wrap gap-3 border-t border-gray-200 pt-6">
            <Link
              href="/shipping"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary-500 px-5 text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-primary-700"
            >
              <span>View Shipping Guide</span>
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex min-h-11 items-center rounded-xl border border-gray-300 bg-white px-5 text-xs font-bold uppercase tracking-[0.12em] text-primary-950 transition-colors hover:border-primary-500"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
