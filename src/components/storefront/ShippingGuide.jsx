import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Bike,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Globe,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { catalogApi } from "@/services/catalog-api";
import { formatNaira } from "@/lib/format";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { ShippingEstimator } from "@/components/storefront/ShippingEstimator";

const FULFILLMENT_OPTIONS = [
  {
    icon: MapPin,
    badge: "Free",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    title: "Abulegba Warehouse Pickup",
    description:
      "Walk into our Lagos warehouse to inspect your items and collect directly during business hours (Monday to Friday, 9:00 AM–6:00 PM WAT).",
    note: STORE_INFO.address,
  },
  {
    icon: Bike,
    badge: "Same / Next Day",
    badgeClass: "bg-sky-50 text-sky-700 ring-sky-200/80",
    title: "Lagos Dispatch Rider",
    description:
      "Direct rider delivery across Lagos Mainland and Island. The rider fee is set by the delivery app and paid directly to the rider on arrival.",
    note: "Typically 1 to 2 business days within Lagos.",
  },
  {
    icon: Truck,
    badge: "Tuesdays & Fridays",
    badgeClass: "bg-amber-50 text-[#9A7A2E] ring-amber-200/80",
    title: "Interstate Park / Waybill",
    description:
      "Nationwide park delivery from Lagos to all 36 states and Abuja (FCT). Waybill fee is agreed directly with the park driver - zero store markup.",
    note: "Dispatched on Tuesdays and Fridays only. Typically 2 to 6 business days.",
  },
];

const DISPATCH_STEPS = [
  {
    num: "01",
    title: "Place Your Order",
    desc: "Checkout online or send your product list straight to our WhatsApp Sales Desk.",
  },
  {
    num: "02",
    title: "Count & Quality Check",
    desc: "We inspect every item, verify counts and styles, and pack cleanly for transit.",
  },
  {
    num: "03",
    title: "Confirm Fee & Method",
    desc: "Before your parcel leaves Lagos, rider or park waybill charges are confirmed with you.",
  },
  {
    num: "04",
    title: "Dispatch & Waybill Slip",
    desc: "Receive your rider contact or park waybill details on WhatsApp so you can track arrival.",
  },
];

export async function ShippingGuide() {
  const shippingZones = await catalogApi.getShippingZones();
  const deliveryDesk =
    STORE_INFO.whatsappContacts.find((c) => c.id === "delivery") ||
    STORE_INFO.whatsappContacts[0];
  const whatsappHref = `${deliveryDesk.whatsappUrl}?text=${encodeURIComponent(deliveryDesk.prefill)}`;

  return (
    <div className="bg-[#F5F6F8]">
      {/* 1. Spacious Editorial Shipping Hero */}
      <section className="relative overflow-hidden bg-[#0D1A3D] text-white">
        {/* Subtle tonal wash & restrained architectural grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_85%_18%,rgba(201,162,75,0.14),transparent_68%),radial-gradient(ellipse_55%_60%_at_12%_100%,rgba(59,130,246,0.12),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #EAD08B 1px, transparent 0)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="site-container relative z-10 pb-14 pt-8 sm:pb-20 sm:pt-12 lg:pb-24 lg:pt-14">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="mb-8 sm:mb-10">
            <ol className="flex flex-wrap items-center gap-1.5 text-xs text-white/55">
              <li className="inline-flex items-center gap-1.5">
                <Link href="/home" className="transition-colors hover:text-[#EAD08B]">
                  Home
                </Link>
              </li>
              <li className="inline-flex items-center gap-1.5">
                <ChevronRight aria-hidden="true" className="size-3.5 text-white/30" />
                <span className="font-medium text-white/90">Shipping &amp; Delivery</span>
              </li>
            </ol>
          </nav>

          {/* Balanced Two-Column Composition */}
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
            {/* Left: Editorial Copy & Quiet Action Row */}
            <div className="fade-up-soft lg:col-span-7">
              <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#EAD08B]">
                <span aria-hidden="true" className="h-px w-7 bg-[#C9A24B]" />
                <span>Dispatch &amp; Delivery</span>
              </p>

              <h1 className="mt-4 font-display text-[clamp(2.35rem,6vw,4.15rem)] font-bold leading-[1.03] tracking-[-0.035em] text-white">
                Shipping &amp;{" "}
                <span className="display-italic font-normal text-[#EAD08B]">
                  Delivery.
                </span>
              </h1>

              <p className="mt-5 max-w-lg text-[15px] leading-[1.75] text-white/74 sm:text-base">
                Packed and dispatched from our Abulegba, Lagos warehouse to all 36 states
                and Abuja (FCT). Delivery fees are paid directly to your rider or park
                driver - zero store markup.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <a
                  href="#estimator"
                  className="press-scale inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 text-xs font-semibold text-[#0D1A3D] shadow-sm transition-colors hover:bg-[#EAD08B]"
                >
                  <span>Estimate Your State</span>
                  <ArrowDown className="size-3.5" aria-hidden="true" />
                </a>

                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="press-scale inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full border border-white/20 bg-white/[0.06] px-6 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:border-[#25D366]/60 hover:bg-[#25D366]/15"
                >
                  <WhatsAppIcon className="size-4 text-[#4ADE80]" />
                  <span>Chat with Logistics</span>
                </a>
              </div>
            </div>

            {/* Right: Calm, Airy Dispatch Schedule Card */}
            <aside
              aria-label="Dispatch summary"
              className="lg:col-span-5"
            >
              <div className="overflow-hidden rounded-3xl border border-white/12 bg-white/[0.045] p-6 backdrop-blur-md sm:p-7">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/60">
                    Dispatch Schedule
                  </p>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/12 px-2.5 py-1 text-[10.5px] font-semibold text-emerald-300 ring-1 ring-emerald-400/20">
                    <span className="size-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    Lagos Hub
                  </span>
                </div>

                <ul className="divide-y divide-white/10">
                  <li className="flex items-start gap-4 py-4.5">
                    <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-400/12 text-emerald-300 ring-1 ring-emerald-400/20">
                      <MapPin className="size-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-display text-[15px] font-semibold text-white">
                          Abulegba Pickup
                        </p>
                        <span className="shrink-0 text-[11px] font-semibold uppercase tracking-[0.08em] text-emerald-300">
                          Free
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-white/62">
                        Monday–Friday, 9:00 AM–6:00 PM WAT
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-4 py-4.5">
                    <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-400/12 text-sky-300 ring-1 ring-sky-400/20">
                      <Clock className="size-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-display text-[15px] font-semibold text-white">
                          Lagos Dispatch Rider
                        </p>
                        <span className="shrink-0 text-[11px] font-semibold text-sky-300">
                          1–2 Days
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-white/62">
                        Fee set by delivery app, paid to rider
                      </p>
                    </div>
                  </li>

                  <li className="flex items-start gap-4 py-4.5">
                    <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#C9A24B]/16 text-[#EAD08B] ring-1 ring-[#C9A24B]/25">
                      <CalendarClock className="size-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="font-display text-[15px] font-semibold text-white">
                          Interstate Park Delivery
                        </p>
                        <span className="shrink-0 text-[11px] font-semibold text-[#EAD08B]">
                          Tue &amp; Fri
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-white/62">
                        All 36 states &amp; FCT · direct waybill
                      </p>
                    </div>
                  </li>
                </ul>

                <div className="mt-1 flex items-center justify-between gap-2 border-t border-white/10 pt-4 text-[11.5px] text-white/60">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="size-3.5 text-[#EAD08B]" aria-hidden="true" />
                    Zero store markup
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="size-3.5 text-white/50" aria-hidden="true" />
                    International by quote
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* 2. Interactive 36-State Map & Cost Estimator */}
      <section id="estimator" className="scroll-mt-20 py-14 md:py-20">
        <div className="site-container">
          <div className="mb-8 max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7A2E]">
              Live Dispatch Network &amp; Estimator
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-3xl">
              Check your state &amp; estimated shipping cost
            </h2>
          </div>
          <ShippingEstimator />
        </div>
      </section>

      {/* 4. Three Balanced Fulfillment Options */}
      <section className="border-y border-gray-200/80 bg-white py-12 md:py-16">
        <div className="site-container">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7A2E]">
              How Your Order Travels
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-3xl">
              Three flexible ways to receive your order
            </h2>
          </div>

          <div className="mt-7 grid gap-5 md:grid-cols-3">
            {FULFILLMENT_OPTIONS.map(
              ({ icon: Icon, badge, badgeClass, title, description, note }) => (
                <article
                  key={title}
                  className="flex flex-col rounded-2xl border border-[#E5E7EB] bg-[#FAFBFD] p-6 transition-shadow hover:shadow-[0_6px_18px_rgba(13,26,61,0.05)]"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="inline-flex size-10 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
                      <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
                    </span>
                    <span
                      className={`rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.06em] ring-1 ${badgeClass}`}
                    >
                      {badge}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-semibold text-[#0D1A3D]">
                    {title}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-[1.7] text-gray-600">
                    {description}
                  </p>
                  <p className="mt-auto border-t border-gray-200 pt-4 text-xs font-medium text-[#0D1A3D]/80">
                    {note}
                  </p>
                </article>
              )
            )}
          </div>

          <div className="mt-6 flex items-center gap-3 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-4 py-3 text-[13px] text-emerald-950">
            <ShieldCheck className="size-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <p>
              All delivery and waybill charges are handled directly between you and the
              dispatch rider or park driver -{" "}
              <strong>{STORE_INFO.name} does not add any profit or markup to shipping.</strong>
            </p>
          </div>

          {/* Dedicated International Supply Band */}
          <div className="mt-6 flex flex-col justify-between gap-6 rounded-2xl border border-[#DCE2EE] bg-[#0D1A3D] p-6 text-white sm:p-8 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#EAD08B] ring-1 ring-white/15">
                <Globe className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="max-w-xl">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#EAD08B]">
                  International Supply
                </p>
                <h3 className="mt-1 font-display text-lg font-semibold text-white sm:text-xl">
                  Ordering from outside Nigeria?
                </h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/75">
                  We also supply wholesale stock to buyers in other countries. Reach out to our
                  export desk before paying so we can confirm freight partners, customs notes,
                  shipping quotes, and estimated transit time to your country.
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
              <a
                href={`${STORE_INFO.whatsapp}?text=${encodeURIComponent(
                  "Hello Humaiddan Stores, I'd like to enquire about international wholesale shipping to my country."
                )}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#EBFBF1] px-5 text-xs font-bold text-[#15803D] transition-colors hover:bg-[#DCFCE7]"
              >
                <WhatsAppIcon className="size-4" />
                <span>Request Quote</span>
              </a>
              <Link
                href="/contact"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/25 px-5 text-xs font-semibold text-white transition-colors hover:bg-white/10"
              >
                <span>Contact Us</span>
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Zone Rates Table */}
      <section className="py-12 md:py-16">
        <div className="site-container">
          <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="border-b border-gray-200 bg-[#FAFBFD] px-5 py-4 sm:px-6">
              <h3 className="font-display text-base font-semibold text-[#0D1A3D]">
                Regional Guide Rates Summary
              </h3>
              <p className="mt-1 text-xs text-gray-500">
                Starting guide figures from Abulegba, Lagos - exact fees depend on sack weight
                and your preferred motor park.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-xs tabular-nums sm:text-sm">
                <thead className="border-b border-gray-200 bg-white text-[11px] uppercase tracking-[0.06em] text-gray-500">
                  <tr>
                    <th className="px-5 py-3.5">Zone</th>
                    <th className="px-5 py-3.5">Mode</th>
                    <th className="px-5 py-3.5">Starting Estimate</th>
                    <th className="px-5 py-3.5">ETA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {shippingZones.map((zone) => (
                    <tr key={zone.id} className="align-top">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-[#0D1A3D]">{zone.name}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-gray-500">
                          {zone.states.join(", ")}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-gray-700">{zone.deliveryMode}</td>
                      <td className="px-5 py-4 font-semibold text-[#0D1A3D]">
                        From {formatNaira(zone.standardRate)}
                      </td>
                      <td className="px-5 py-4 text-gray-700">{zone.eta}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Four-Step Dispatch Flow */}
      <section className="bg-[#0D1A3D] py-14 text-white md:py-20">
        <div className="site-container">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#EAD08B]">
              How Dispatch Works
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-white sm:text-3xl">
              From checkout to collection
            </h2>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {DISPATCH_STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-white/12 bg-white/[0.05] p-6"
              >
                <span className="font-mono text-sm font-bold tracking-[0.06em] text-[#EAD08B]">
                  {step.num}
                </span>
                <h3 className="mt-3 font-display text-base font-semibold text-white">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Packing & Final Sale Callout */}
      <section className="py-12 md:py-16">
        <div className="site-container grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-7">
            <div className="flex items-center gap-2.5 text-[#0D1A3D]">
              <ClipboardCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
              <h3 className="font-display text-base font-semibold">
                Final Sale &amp; Inspection Note
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              Goods sold in good condition are final sale. Please confirm your item counts,
              styles, and sizes before payment. Genuine shortages or transit damage must be
              reported within 48 hours of receipt with clear unboxing video proof.
            </p>
            <Link
              href="/policies/returns"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-[#0D1A3D] underline underline-offset-4 hover:text-[#9A7A2E]"
            >
              <span>Read Returns &amp; Claims Policy</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 sm:p-7">
            <div className="flex items-center gap-2.5 text-[#0D1A3D]">
              <PackageCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
              <h3 className="font-display text-base font-semibold">
                Need a Bulk or Custom Quote?
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              Ordering multiple cartons or shipping to a specific motor park in your state?
              Chat directly with our Lagos logistics team for exact waybill rates and Tuesday /
              Friday dispatch timing.
            </p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#EBFBF1] px-5 text-xs font-bold text-[#15803D] transition-colors hover:bg-[#DCFCE7]"
            >
              <WhatsAppIcon className="size-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
