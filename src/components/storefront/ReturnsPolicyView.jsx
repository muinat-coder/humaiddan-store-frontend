import Link from "next/link";
import {
  ArrowRight,
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileWarning,
  Mail,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  ShieldCheck,
  Tag,
  Truck,
  Video,
  Wallet,
  X,
} from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";

const WHATSAPP_CLAIM_URL = `${STORE_INFO.whatsapp}?text=${encodeURIComponent(
  "Hello Humaiddan Stores Logistics Desk, I would like to report an issue with my delivered order.\n\nOrder number:\nDate received:\nIssue summary:\n(I am attaching my unboxing video and photos.)"
)}`;

const STANDARDS = [
  {
    title: "Final Sale on Wholesale Stock",
    description:
      "All items inspected and sold in good condition are final sale. We do not accept returns, exchanges, or refunds for change of mind.",
    icon: Ban,
    badgeClass: "bg-rose-50 text-rose-600 ring-rose-200/70",
  },
  {
    title: "Confirm Before You Pay",
    description:
      "Double-check quantities, category notes, and product details before transfer. Request quick WhatsApp previews anytime.",
    icon: CheckCircle2,
    badgeClass: "bg-sky-50 text-sky-600 ring-sky-200/70",
  },
  {
    title: "Warehouse Quality Check",
    description:
      "Every item is carefully counted, checked, and verified against your order invoice at our Abulegba warehouse before sealing.",
    icon: ShieldCheck,
    badgeClass: "bg-emerald-50 text-emerald-600 ring-emerald-200/70",
  },
  {
    title: "Protected Transit Packing",
    description:
      "Orders are tightly wrapped and sealed in protective sacks to guard against dust, moisture, and rough handling during transit.",
    icon: PackageCheck,
    badgeClass: "bg-[#EEF1F7] text-[#0D1A3D] ring-[#0D1A3D]/10",
  },
  {
    title: "Built for Smart Resellers",
    description:
      "Final-sale discipline lets us keep wholesale pricing sharp and accessible for boutique owners across Nigeria.",
    icon: Tag,
    badgeClass: "bg-amber-50 text-[#9A7A2E] ring-amber-200/70",
  },
  {
    title: "Scheduled Dispatch",
    description:
      "Free Abulegba pickup (Mon–Fri, 9 AM–6 PM), Lagos dispatch riders on business days, and interstate park delivery Tuesdays & Fridays only.",
    icon: Truck,
    badgeClass: "bg-indigo-50 text-indigo-600 ring-indigo-200/70",
  },
];

const COVERED_ITEMS = [
  "Count shortage verified against your order invoice or PDF receipt",
  "Wrong product, pack, or category packed by our warehouse",
  "Factory defects or torn/damaged pieces present upon arrival",
  "Clear evidence of water or handling damage from sealed packaging",
];

const NOT_COVERED_ITEMS = [
  "Change of mind, slow resale demand, or buyer preference",
  "Ordering the wrong quantity or category after payment confirmation",
  "Slight screen-to-fabric colour differences or minor print batch variations",
  "Items that have been worn, washed, altered, split up, or resold",
  "Claims reported more than 48 hours after delivery or pickup",
];

const CLAIM_STEPS = [
  {
    num: "01",
    title: "Record an Unboxing Video",
    description:
      "Film continuously before breaking the seal. Clearly show the outer sack, motor park waybill slip (if interstate), and count each piece on camera.",
    icon: Video,
  },
  {
    num: "02",
    title: "Message Within 48 Hours",
    description:
      "Send your order number, receipt or invoice reference, unboxing video, and clear photos to our Logistics Desk on WhatsApp (0906 465 7602).",
    icon: MessageCircle,
  },
  {
    num: "03",
    title: "Review (24–48 Business Hours)",
    description:
      "Our team cross-checks your proof against our packing checklist, dispatch record, and sealed item counts during business hours (Mon–Fri).",
    icon: Clock,
  },
  {
    num: "04",
    title: "Resolution Issued",
    description:
      "Verified claims are resolved with a replacement (next Tue/Fri park dispatch or Lagos rider), store credit, or bank refund to the originating account.",
    icon: Wallet,
  },
];

const FAQS = [
  {
    q: "Should I inspect my Lagos pickup order at the warehouse?",
    a: "Yes. For free pickups at our Abulegba warehouse (Mon–Fri, 9:00 AM–6:00 PM WAT), please inspect and confirm item counts right at the counter before leaving. Once signed out from the warehouse, counts are considered confirmed.",
  },
  {
    q: "What if my interstate motor park waybill arrives short or damaged?",
    a: "Keep the sack and motor park waybill slip intact, record an unboxing video immediately, and message us on WhatsApp within 48 hours. We will review packing records and assist with waybill follow-ups where transit mishandling occurred.",
  },
  {
    q: "Can I exchange an item if a style sells slowly in my boutique?",
    a: "No. Because our pricing is strictly wholesale for resale, unsold stock cannot be returned or exchanged. Our Sales Desk is happy to send quick previews and advise on fast-moving products before you order.",
  },
  {
    q: "How are approved refunds paid out?",
    a: "Approved refunds are transferred strictly back to the same bank account that originally paid for the order, typically within 3–5 business days after verification. Third-party rider and motor park waybill fees are paid directly to carriers and are non-refundable once dispatched.",
  },
];

export function ReturnsPolicyView() {
  return (
    <div className="bg-[#F5F6F8]">
      <PageHeroBanner
        eyebrow="Policy · Final Sale & Claims"
        title="RETURNS & CLAIMS."
        description="Wholesale products sold in good condition are final sale. If an order arrives short, damaged, or incorrect, report it within 48 hours and we will make it right."
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: "Returns & Claims" },
        ]}
      />

      {/* Overlapping At-a-Glance Strip */}
      <div className="site-container -mt-7 relative z-10">
        <div className="grid divide-y divide-gray-100 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_10px_30px_rgba(13,26,61,0.06)] md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="flex items-center gap-4 px-6 py-5 sm:px-7">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#9A7A2E] ring-1 ring-amber-200/70">
              <Clock className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-bold tracking-[-0.02em] text-[#0D1A3D]">
                48 Hours
              </p>
              <p className="text-xs text-gray-500">
                Claim window from delivery or pickup
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 px-6 py-5 sm:px-7">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF1F7] text-[#0D1A3D] ring-1 ring-[#0D1A3D]/10">
              <Tag className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-bold tracking-[-0.02em] text-[#0D1A3D]">
                Final Sale
              </p>
              <p className="text-xs text-gray-500">
                Wholesale goods sold in good condition
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 px-6 py-5 sm:px-7">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
              <Wallet className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-lg font-bold tracking-[-0.02em] text-[#0D1A3D]">
                3–5 Business Days
              </p>
              <p className="text-xs text-gray-500">
                Approved refund or replacement turnaround
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="site-container space-y-14 py-12 md:space-y-18 md:py-16">
        {/* Our Wholesale Standard - Balanced 3×2 Grid */}
        <section>
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7A2E]">
              Our Wholesale Standard
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-3xl">
              Clear rules that keep pricing sharp for every reseller
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-gray-600">
              Every order leaving {STORE_INFO.name} follows the same transparent packing,
              confirmation, and post-delivery claim standard across Lagos and nationwide routes.
            </p>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {STANDARDS.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-shadow hover:shadow-[0_6px_18px_rgba(13,26,61,0.06)]"
                >
                  <span
                    className={`flex size-10 items-center justify-center rounded-xl ring-1 ${item.badgeClass}`}
                  >
                    <Icon className="size-4.5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-display text-[15.5px] font-semibold tracking-[-0.01em] text-[#0D1A3D]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-[1.65] text-gray-600">
                    {item.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Eligibility Matrix - Covered vs Not Covered */}
        <section>
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7A2E]">
              Claim Eligibility
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-3xl">
              What is covered - and what is final sale
            </h2>
          </div>

          <div className="mt-7 grid gap-5 lg:grid-cols-2">
            {/* Covered */}
            <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
              <div className="flex items-center gap-3 border-b border-emerald-100 bg-emerald-50/70 px-6 py-4">
                <span className="flex size-7 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <Check className="size-4" strokeWidth={2.5} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-semibold text-emerald-950">
                    Eligible for Review &amp; Resolution
                  </h3>
                  <p className="text-[11.5px] text-emerald-800/80">
                    When reported within 48 hours with clear unboxing proof
                  </p>
                </div>
              </div>
              <ul className="divide-y divide-gray-100 px-6 py-2">
                {COVERED_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 py-3.5 text-[13.5px] leading-relaxed text-gray-700"
                  >
                    <CheckCircle2
                      className="mt-0.5 size-4 shrink-0 text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Not Covered */}
            <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
              <div className="flex items-center gap-3 border-b border-rose-100 bg-rose-50/70 px-6 py-4">
                <span className="flex size-7 items-center justify-center rounded-full bg-rose-600 text-white">
                  <X className="size-4" strokeWidth={2.5} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="font-display text-sm font-semibold text-rose-950">
                    Not Eligible (Final Sale)
                  </h3>
                  <p className="text-[11.5px] text-rose-800/80">
                    Returns, exchanges, or refunds are not accepted for these
                  </p>
                </div>
              </div>
              <ul className="divide-y divide-gray-100 px-6 py-2">
                {NOT_COVERED_ITEMS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 py-3.5 text-[13.5px] leading-relaxed text-gray-700"
                  >
                    <Ban
                      className="mt-0.5 size-4 shrink-0 text-rose-500"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* 4-Step Claim Process */}
        <section className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-9 lg:p-10">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7A2E]">
                How Claims Work
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-3xl">
                Four simple steps to resolve an issue
              </h2>
            </div>
            <p className="text-xs text-gray-500">
              Reviews run Monday–Friday, 9:00 AM–6:00 PM WAT
            </p>
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {CLAIM_STEPS.map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.num} className="relative flex flex-col">
                  {index < CLAIM_STEPS.length - 1 ? (
                    <span
                      aria-hidden="true"
                      className="absolute left-12 right-[-1.5rem] top-5 hidden h-px bg-gray-200 lg:block"
                    />
                  ) : null}
                  <div className="relative z-10 flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold tracking-[0.08em] text-[#9A7A2E]">
                      STEP {step.num}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-[15px] font-semibold text-[#0D1A3D]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-[1.65] text-gray-600">
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Unboxing Evidence + Refund & Statutory Notice */}
        <section className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-amber-50 text-[#9A7A2E] ring-1 ring-amber-200/70">
                <FileWarning className="size-4.5" aria-hidden="true" />
              </span>
              <h2 className="font-display text-lg font-semibold text-[#0D1A3D]">
                Before You Open Your Parcel
              </h2>
            </div>
            <ul className="mt-5 space-y-3 text-[13.5px] leading-relaxed text-gray-600">
              <li className="flex items-start gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#C9A24B]" />
                <span>
                  <strong className="text-gray-900">Keep the outer sack &amp; waybill:</strong>{" "}
                  for interstate park deliveries, hold on to the driver’s waybill slip until
                  every item is counted.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#C9A24B]" />
                <span>
                  <strong className="text-gray-900">Record in good lighting:</strong> start
                  filming before cutting the tape so shortages or damage are clearly visible.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#C9A24B]" />
                <span>
                  <strong className="text-gray-900">Do not split or wash disputed goods:</strong>{" "}
                  keep affected pieces together in their original packaging until our Logistics
                  Desk completes review.
                </span>
              </li>
            </ul>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-8">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0D1A3D]">
                Refunds, Delivery Fees &amp; Your Rights
              </h2>
              <p className="mt-3 text-[13.5px] leading-[1.75] text-gray-600">
                Approved refunds are paid strictly via bank transfer back to the{" "}
                <strong className="text-gray-900">originating account</strong> used for payment
                (we do not pay refunds to third-party accounts).
              </p>
              <p className="mt-3 text-[13.5px] leading-[1.75] text-gray-600">
                Rider and interstate motor park waybill fees are paid directly to independent
                carriers and are non-refundable once an order is handed over for dispatch.
              </p>
            </div>
            <p className="mt-5 rounded-xl bg-[#EEF1F7]/75 px-4 py-3 text-[12px] leading-relaxed text-[#0D1A3D]/85">
              <strong>Statutory notice:</strong> Nothing in this policy limits your mandatory
              rights relating to defective or misdescribed goods under the{" "}
              <strong>Federal Competition and Consumer Protection Act 2018 (FCCPA)</strong> or
              other applicable Nigerian law.
            </p>
          </div>
        </section>

        {/* Compact FAQ Accordion (zero JS overhead via <details>) */}
        <section>
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7A2E]">
              Common Questions
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
              Quick answers on wholesale claims
            </h2>
          </div>

          <div className="mt-6 divide-y divide-gray-200 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white">
            {FAQS.map((item) => (
              <details key={item.q} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-4.5 text-left text-[14.5px] font-semibold text-[#0D1A3D] transition-colors hover:bg-gray-50/70 [&::-webkit-details-marker]:hidden">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="size-4 shrink-0 text-gray-400 transition-transform duration-200 group-open:rotate-180 group-open:text-[#0D1A3D]"
                    aria-hidden="true"
                  />
                </summary>
                <div className="px-6 pb-5 pt-0 text-[13.5px] leading-[1.75] text-gray-600">
                  {item.a}
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* Bottom CTA & Related Documents */}
        <section className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl bg-[#0D1A3D] p-7 text-white sm:p-8">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#EAD08B]">
                Logistics &amp; Claims Desk
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold">
                Need to report a delivery issue?
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-white/75">
                Message our Logistics Desk within 48 hours of receiving your parcel with your
                order number, unboxing video, and photos.
              </p>
              <div className="mt-5 space-y-2 text-xs text-white/90">
                <a
                  href={`mailto:${STORE_INFO.email}`}
                  className="flex items-center gap-2 hover:text-[#EAD08B]"
                >
                  <Mail className="size-3.5 shrink-0 text-[#EAD08B]" />
                  <span>{STORE_INFO.email}</span>
                </a>
                <p className="flex items-center gap-2 tabular-nums">
                  <Phone className="size-3.5 shrink-0 text-[#EAD08B]" />
                  <span>0906 465 7602 · 0903 309 4913</span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#EAD08B]" />
                  <span>
                    No 89, Transformer Agbelekale, Ekoro road, Abulegba, Lagos State, Nigeria
                  </span>
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href={WHATSAPP_CLAIM_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#EBFBF1] px-5 text-xs font-bold text-[#15803D] transition-colors hover:bg-[#DCFCE7]"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                <span>Report on WhatsApp</span>
              </a>
              <Link
                href="/contact"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 px-5 text-xs font-semibold text-white transition-colors hover:bg-white/10"
              >
                <span>Contact Form</span>
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-7 sm:p-8">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#0D1A3D]">
                Related Documents
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                Review our full wholesale trading terms, delivery schedules, and privacy
                policies.
              </p>
              <div className="mt-5 flex flex-col gap-2.5">
                {[
                  { label: "Shipping & Delivery Guide", href: "/shipping" },
                  { label: "Terms of Service", href: "/policies/terms" },
                  { label: "Privacy Policy", href: "/policies/privacy" },
                  { label: "Cookie Policy", href: "/policies/cookies" },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]/40 hover:bg-[#EEF1F7]/60"
                  >
                    <span>{item.label}</span>
                    <ArrowRight className="size-3.5 text-gray-400" />
                  </Link>
                ))}
              </div>
            </div>
            <p className="mt-5 text-[11px] text-gray-400">
              Last updated: 25 December 2026 · Version 1.0 · {STORE_INFO.name}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
