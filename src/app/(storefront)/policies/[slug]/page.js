import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { CookiePolicyView } from "@/components/storefront/CookiePolicyView";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { PrivacyPolicyView } from "@/components/storefront/PrivacyPolicyView";
import { ReturnsPolicyView } from "@/components/storefront/ReturnsPolicyView";
import { ShippingGuide } from "@/components/storefront/ShippingGuide";
import { TermsOfServiceView } from "@/components/storefront/TermsOfServiceView";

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
    { slug: "cookies" },
    { slug: "terms" },
  ];
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  if (slug === "returns") {
    return {
      title: "Returns, Final Sale & Claims Policy | Humaiddan Stores",
      description:
        "Wholesale products sold in good condition are final sale. Learn how to report count shortages, transit damage, or defects within 48 hours.",
      alternates: { canonical: "/policies/returns" },
    };
  }
  if (slug === "shipping") {
    return {
      title: "Shipping & Delivery | Humaiddan Stores",
      description:
        "Humaiddan Stores Shop pickup, Lagos dispatch rider, and nationwide interstate park delivery from Lagos.",
      alternates: { canonical: "/shipping" },
    };
  }
  if (slug === "privacy") {
    return {
      title: "Privacy Policy | Humaiddan Stores",
      description:
        "How Humaiddan Stores collects, uses, shares and protects personal information under the Nigeria Data Protection Act 2023 (NDPA).",
      alternates: { canonical: "/policies/privacy" },
    };
  }
  if (slug === "cookies") {
    return {
      title: "Cookie Policy | Humaiddan Stores",
      description:
        "What cookies, local storage and similar technologies Humaiddan Stores uses and how you stay in control.",
      alternates: { canonical: "/policies/cookies" },
    };
  }
  if (slug === "terms") {
    return {
      title: "Terms of Service | Humaiddan Stores",
      description:
        "The terms that apply when you browse Humaiddan Stores, create an account, or place a wholesale order with us.",
      alternates: { canonical: "/policies/terms" },
    };
  }
  const policy = POLICIES[slug] || POLICIES.returns;
  return {
    title: `${policy.title} | Humaiddan Stores`,
    description: policy.sections?.[0]?.body?.slice(0, 155),
    alternates: { canonical: `/policies/${slug}` },
  };
}

export default async function PolicyPage({ params }) {
  const { slug } = await params;

  if (slug === "returns") {
    return <ReturnsPolicyView />;
  }

  if (slug === "shipping") {
    return <ShippingGuide />;
  }

  if (slug === "privacy") {
    return <PrivacyPolicyView />;
  }

  if (slug === "cookies") {
    return <CookiePolicyView />;
  }

  if (slug === "terms") {
    return <TermsOfServiceView />;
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
