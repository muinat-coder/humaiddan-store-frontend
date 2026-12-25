import Link from "next/link";
import {
  ArrowRight,
  Bike,
  CalendarClock,
  ClipboardCheck,
  Clock,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { catalogApi } from "@/services/catalog-api";
import { formatNaira } from "@/lib/format";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { ShippingEstimator } from "@/components/storefront/ShippingEstimator";

const FULFILLMENT_OPTIONS = [
  {
    icon: MapPin,
    badge: "Free",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    title: "Abulegba Warehouse Pickup",
    description:
      "Walk into our Lagos warehouse to inspect your items and collect directly during business hours (Monday to Friday, 9:00 AM–5:00 PM WAT).",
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
      "Nationwide park delivery from Lagos to all 36 states and Abuja (FCT). Waybill fee is agreed directly with the park driver — zero store markup.",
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
      {/* 1. Shared Editorial Hero */}
      <PageHeroBanner
        eyebrow="Customer Care · Dispatch & Delivery"
        title="SHIPPING & DELIVERY."
        description="Inspected, carefully packed, and dispatched from our Abulegba, Lagos warehouse to resellers across all 36 states and Abuja (FCT). Exact delivery fees are paid directly to riders or park drivers — zero hidden markup."
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: "Shipping & Delivery" },
        ]}
        rightSlot={
          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="press-scale inline-flex min-h-12 shrink-0 items-center justify-center gap-2.5 rounded-full bg-whatsapp px-6 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-lg shadow-primary-950/25 transition-transform hover:-translate-y-0.5"
          >
            <WhatsAppIcon className="size-4" />
            <span>Chat with Logistics</span>
          </a>
        }
      />

      {/* 2. Overlapping Quick Facts Strip */}
      <div className="site-container relative z-10 -mt-7">
        <div className="grid divide-y divide-gray-100 overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_10px_30px_rgba(13,26,61,0.06)] md:grid-cols-3 md:divide-x md:divide-y-0">
          <div className="flex items-center gap-4 px-6 py-5 sm:px-7">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
              <MapPin className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-bold text-[#0D1A3D]">
                Free Pickup · Abulegba
              </p>
              <p className="text-xs text-gray-500">Monday–Friday, 9:00 AM–5:00 PM WAT</p>
            </div>
          </div>

          <div className="flex items-center gap-4 px-6 py-5 sm:px-7">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 ring-1 ring-sky-200/70">
              <Clock className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-bold text-[#0D1A3D]">
                Lagos Rider · 1–2 Days
              </p>
              <p className="text-xs text-gray-500">Fee set by delivery app, paid to rider</p>
            </div>
          </div>

          <div className="flex items-center gap-4 px-6 py-5 sm:px-7">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#9A7A2E] ring-1 ring-amber-200/70">
              <CalendarClock className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-bold text-[#0D1A3D]">
                Park Delivery · Tue &amp; Fri
              </p>
              <p className="text-xs text-gray-500">
                All 36 states &amp; FCT · dispatched twice weekly
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Interactive 36-State Map & Cost Estimator */}
      <section className="py-12 md:py-16">
        <div className="site-container">
          <div className="mb-7 max-w-2xl">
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
              dispatch rider or park driver —{" "}
              <strong>{STORE_INFO.name} does not add any profit or markup to shipping.</strong>
            </p>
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
                Starting guide figures from Abulegba, Lagos — exact fees depend on sack weight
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
