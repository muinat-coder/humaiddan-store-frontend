import Link from "next/link";
import {
  ArrowRight,
  Bike,
  ClipboardCheck,
  MapPin,
  PackageCheck,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { catalogService } from "@/services";
import { formatNaira } from "@/lib/format";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { NigeriaDeliveryMap } from "@/components/storefront/NigeriaDeliveryMap";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";

const FULFILLMENT_OPTIONS = [
  {
    icon: MapPin,
    badge: "Free",
    title: "Abulegba Warehouse Pickup",
    description:
      "Walk into our Lagos warehouse to inspect your bundles and collect directly during business hours (Mon–Fri, 9:00 AM–5:00 PM WAT).",
    note: STORE_INFO.address,
  },
  {
    icon: Bike,
    badge: "Same / Next Day",
    title: "Lagos Dispatch Rider",
    description:
      "Direct rider delivery across Lagos Mainland and Island. Rider timing and exact fee are confirmed with you before dispatch moves.",
    note: "Typically 1 to 2 business days within Lagos.",
  },
  {
    icon: Truck,
    badge: "Nationwide",
    title: "Interstate Park / Waybill",
    description:
      "Reliable park delivery from Lagos to all 36 states and Abuja (FCT). Exact park fee is confirmed before dispatch—zero surprises at collection.",
    note: "Typically 2 to 6 business days depending on distance.",
  },
];

const DISPATCH_STEPS = [
  {
    num: "01",
    title: "Place Your Order",
    desc: "Checkout online or send your bundle list straight to our WhatsApp Sales Desk.",
  },
  {
    num: "02",
    title: "Count & Quality Check",
    desc: "We inspect every bundle, verify counts and styles, and pack cleanly for transit.",
  },
  {
    num: "03",
    title: "Confirm Fee & Method",
    desc: "Before your parcel leaves Lagos, we confirm rider or park delivery charges with you.",
  },
  {
    num: "04",
    title: "Dispatch & Waybill Receipt",
    desc: "Receive your rider contact or park waybill details on WhatsApp so you can track arrival.",
  },
];

export function ShippingGuide() {
  const shippingZones = catalogService.getShippingZones();
  const deliveryDesk =
    STORE_INFO.whatsappContacts.find((c) => c.id === "delivery") ||
    STORE_INFO.whatsappContacts[0];
  const whatsappHref = `${deliveryDesk.whatsappUrl}?text=${encodeURIComponent(deliveryDesk.prefill)}`;

  return (
    <div className="bg-white">
      {/* 1. Shared Editorial Hero */}
      <PageHeroBanner
        eyebrow="Customer Care · Dispatch & Delivery"
        title="SHIPPING & DELIVERY."
        description="Thoughtfully inspected, neatly packed, and dispatched from our Abulegba, Lagos warehouse to resellers and boutique owners across Nigeria. Delivery timing and exact fees are always confirmed before your order is finalized."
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

      {/* 2. Three Fulfillment Options */}
      <section className="bg-gray-50 py-14 md:py-20">
        <div className="site-container">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-800">
              How Your Order Travels
            </p>
            <h2 className="display-heading mt-2 text-[clamp(1.85rem,3.6vw,3rem)] text-primary-500">
              THREE FLEXIBLE{" "}
              <span className="display-italic text-secondary-500">OPTIONS.</span>
            </h2>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {FULFILLMENT_OPTIONS.map(({ icon: Icon, badge, title, description, note }) => (
              <article
                key={title}
                className="flex flex-col rounded-2xl border border-gray-200 bg-white p-6 shadow-xs"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary-50 text-primary-500">
                    <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                  </span>
                  <span className="rounded-full bg-accent-50 px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em] text-accent-900 ring-1 ring-accent-200">
                    {badge}
                  </span>
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-primary-950">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  {description}
                </p>
                <p className="mt-auto border-t border-gray-200 pt-4 text-xs font-medium text-primary-700">
                  {note}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Interactive Map + Rates Table */}
      <section className="py-14 md:py-20">
        <div className="site-container grid items-start gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-800">
              Live Dispatch Network
            </p>
            <h2 className="display-heading mt-2 text-[clamp(1.8rem,3.4vw,2.75rem)] text-primary-500">
              LAGOS TO ALL{" "}
              <span className="display-italic text-secondary-500">
                36 STATES.
              </span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              Tap or hover a city to see typical transit time and dispatch mode
              from Abulegba.
            </p>
            <NigeriaDeliveryMap variant="light" className="mt-6" />
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="border-b border-gray-200 bg-gray-50 px-5 py-4 sm:px-6">
              <h3 className="font-display text-base font-bold text-primary-950">
                Estimated Delivery Zones &amp; Guides
              </h3>
              <p className="mt-1 text-xs text-gray-600">
                Guide rates only—exact rider or park waybill fees are confirmed
                with you before dispatch based on carton weight and destination.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-xs tabular-nums sm:text-sm">
                <thead className="border-b border-gray-200 bg-white text-[11px] uppercase tracking-[0.06em] text-gray-500">
                  <tr>
                    <th className="px-5 py-3.5">Zone</th>
                    <th className="px-5 py-3.5">Mode</th>
                    <th className="px-5 py-3.5">Estimate</th>
                    <th className="px-5 py-3.5">ETA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {shippingZones.map((zone) => (
                    <tr key={zone.id} className="align-top">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-primary-950">{zone.name}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-gray-500">
                          {zone.states.join(", ")}
                        </p>
                      </td>
                      <td className="px-5 py-4 text-gray-700">{zone.deliveryMode}</td>
                      <td className="px-5 py-4 font-semibold text-primary-500">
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

      {/* 4. Four-Step Dispatch Flow */}
      <section className="bg-primary-900 py-14 text-white md:py-20">
        <div className="site-container">
          <div className="max-w-2xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-300">
              How Dispatch Works
            </p>
            <h2 className="display-heading mt-2 text-[clamp(1.85rem,3.6vw,3rem)] text-white">
              FROM CHECKOUT TO{" "}
              <span className="display-italic text-accent-300">COLLECTION.</span>
            </h2>
          </div>

          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {DISPATCH_STEPS.map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-white/12 bg-white/[0.05] p-6"
              >
                <span className="font-display text-2xl font-extrabold text-accent-300 tabular-nums">
                  {step.num}
                </span>
                <h3 className="mt-3 font-display text-base font-bold text-white">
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

      {/* 5. Packing & Final Sale Callout */}
      <section className="bg-gray-50 py-14 md:py-16">
        <div className="site-container grid gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-gray-200 bg-white p-6">
            <div className="flex items-center gap-2.5 text-primary-500">
              <ClipboardCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
              <h3 className="font-display text-base font-bold">
                Final Sale &amp; Inspection Note
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-gray-600">
              Goods sold in good condition are final sale. Please confirm your
              bundle counts, styles, and sizes before payment. Genuine shortages
              or transit damage must be reported within 48 hours of receipt with
              clear unboxing proof.
            </p>
            <Link
              href="/policies/returns"
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.1em] text-primary-500 underline underline-offset-4 hover:text-secondary-500"
            >
              <span>Read Final Sale Policy</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-primary-100 bg-primary-50/60 p-6">
            <div className="flex items-center gap-2.5 text-primary-500">
              <PackageCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
              <h3 className="font-display text-base font-bold">
                Need a Bulk or Custom Quote?
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-gray-700">
              Ordering multiple cartons or shipping to a specific park in your
              state? Chat directly with our Lagos logistics team for exact
              waybill rates and dispatch timing.
            </p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary-500 px-4 text-xs font-bold uppercase tracking-[0.1em] text-white transition-colors hover:bg-primary-700"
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
