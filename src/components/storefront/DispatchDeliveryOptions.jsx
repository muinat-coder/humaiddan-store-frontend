import Link from "next/link";
import {
  ArrowRight,
  Bike,
  Globe,
  MapPin,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";

export const DELIVERY_FULFILLMENT_OPTIONS = [
  {
    icon: MapPin,
    badge: "Free",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    title: "Humaiddan Stores Shop Pickup",
    description:
      "Walk into Humaiddan Stores Shop to inspect your items and collect directly during business hours (Monday to Friday, 9:00 AM - 6:00 PM WAT).",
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

/**
 * Shared fulfillment options grid, zero-markup policy strip, and international
 * supply callout rendered identically on both /home and /shipping.
 */
export function DispatchDeliveryOptions({ showInternational = true }) {
  return (
    <div className="min-w-0">
      <div className="grid gap-4 sm:gap-5 md:grid-cols-3">
        {DELIVERY_FULFILLMENT_OPTIONS.map(
          ({ icon: Icon, badge, badgeClass, title, description, note }) => (
            <article
              key={title}
              className="flex min-w-0 flex-col rounded-2xl border border-[#E5E7EB] bg-[#FAFBFD] p-5 transition-shadow hover:shadow-[0_6px_18px_rgba(13,26,61,0.05)] sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
                  <Icon aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
                </span>
                <span
                  className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.06em] ring-1 ${badgeClass}`}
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

      <div className="mt-5 flex items-start gap-3 rounded-xl border border-emerald-200/70 bg-emerald-50/70 px-4 py-3 text-[13px] text-emerald-950 sm:mt-6 sm:items-center">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-700 sm:mt-0" aria-hidden="true" />
        <p>
          All delivery and waybill charges are handled directly between you and the
          dispatch rider or park driver -{" "}
          <strong>{STORE_INFO.name} does not add any profit or markup to shipping.</strong>
        </p>
      </div>

      {showInternational && (
        <div className="mt-5 flex flex-col justify-between gap-5 rounded-2xl border border-[#DCE2EE] bg-[#0D1A3D] p-5 text-white sm:mt-6 sm:gap-6 sm:p-8 lg:flex-row lg:items-center">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#EAD08B] ring-1 ring-white/15">
              <Globe className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="min-w-0 max-w-xl">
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
      )}
    </div>
  );
}
