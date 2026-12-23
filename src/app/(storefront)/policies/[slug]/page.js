const POLICIES = {
  shipping: {
    title: "Shipping Policy",
    body: "Orders within Lagos typically arrive in 1 to 2 business days. Interstate orders arrive within 3 to 6 business days via trusted dispatch partners.",
  },
  returns: {
    title: "Returns & Exchanges",
    body: "Unworn items with tags intact may be exchanged within 7 days of delivery. Wholesale carton issues must be reported within 48 hours of receipt.",
  },
  privacy: {
    title: "Privacy Policy",
    body: "Placeholder policy for Stage 1 UI preview. Full legal copy will be finalised before production launch.",
  },
  terms: {
    title: "Terms & Conditions",
    body: "Placeholder terms for Stage 1 UI preview. Final business terms will be published ahead of Stage 2 launch.",
  },
};

export default async function PolicyPage({ params }) {
  const { slug } = await params;
  const policy = POLICIES[slug] || POLICIES.shipping;

  return (
    <div className="site-container py-12 md:py-20">
      <div className="mx-auto max-w-3xl">
        <h1 className="display-heading text-[clamp(2.2rem,4vw,3.4rem)] text-primary-500">
          {policy.title.toUpperCase()}.
        </h1>
        <p className="mt-6 text-base leading-[1.8] text-gray-600">{policy.body}</p>
      </div>
    </div>
  );
}
