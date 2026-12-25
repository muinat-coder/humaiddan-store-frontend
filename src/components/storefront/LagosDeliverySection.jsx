import Link from "next/link";
import { ArrowRight, Bike, Globe, MapPin, Truck } from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { NigeriaDeliveryMap } from "@/components/storefront/NigeriaDeliveryMap";

const DELIVERY_METHODS = [
  {
    icon: MapPin,
    title: "Warehouse Pickup",
    meta: "Free",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/80",
    detail: "No 89, Ekoro Rd, Abulegba, Lagos. Mon to Fri, 9 AM to 6 PM.",
  },
  {
    icon: Bike,
    title: "Dispatch Rider",
    meta: "Lagos",
    badgeClass: "bg-sky-50 text-sky-700 ring-sky-200/80",
    detail: "Same or next business day across Mainland and Island.",
  },
  {
    icon: Truck,
    title: "Park Delivery",
    meta: "Tue & Fri only",
    badgeClass: "bg-amber-50 text-[#8F6D1F] ring-amber-200/80",
    detail: "All 36 states and FCT. Sent Tuesdays and Fridays only; fee confirmed before dispatch.",
  },
  {
    icon: Globe,
    title: "International Delivery",
    meta: "By Quote",
    badgeClass: "bg-white text-[#0D1A3D] ring-[#CFD8E6]",
    detail: "We also supply wholesale orders outside Nigeria. Contact us on WhatsApp or email for shipping options, rates, and timelines.",
  },
];

export function LagosDeliverySection() {
  const deliveryDesk =
    STORE_INFO.whatsappContacts.find((c) => c.id === "delivery") ||
    STORE_INFO.whatsappContacts[0];
  const whatsappHref = `${deliveryDesk.whatsappUrl}?text=${encodeURIComponent(deliveryDesk.prefill)}`;

  return (
    <section
      aria-labelledby="delivery-heading"
      className="border-y border-[#D9E2DF] bg-[#EEF3F1] py-12 sm:py-20 lg:py-28"
    >
      <div className="site-container grid items-center gap-9 sm:gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 xl:gap-20">
        <div>
          <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-700">
            <span aria-hidden="true" className="h-px w-6 bg-accent-500" />
            <span>Dispatch &amp; Delivery</span>
          </p>
          <h2
            id="delivery-heading"
            className="display-heading mt-3 text-[clamp(1.8rem,7.2vw,3.15rem)] leading-[1.12] text-primary-500"
          >
            LAGOS TO ANYWHERE
            <br />
            <span className="display-italic text-secondary-500">
              IN NIGERIA.
            </span>
          </h2>
          <p className="mt-3.5 max-w-md text-[14.5px] leading-[1.7] text-gray-600 sm:mt-4 sm:text-base sm:leading-[1.75]">
            We confirm your delivery method and exact cost before dispatch. No
            surprise fees at the park.
          </p>

          <ul className="mt-6 divide-y divide-[#D3DDD9] overflow-hidden rounded-2xl border border-[#D3DDD9] bg-white/55 px-4 sm:mt-8 sm:rounded-none sm:border-x-0 sm:border-y sm:bg-transparent sm:px-0">
            {DELIVERY_METHODS.map(({ icon: Icon, title, meta, badgeClass, detail }) => (
              <li key={title} className="flex items-start gap-3.5 py-4 sm:gap-4 sm:py-5">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-[#D3DDD9] bg-white text-primary-500 shadow-[0_1px_2px_rgba(13,26,61,0.04)]">
                  <Icon aria-hidden="true" className="size-4" strokeWidth={1.6} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-[14px] font-bold text-primary-950 sm:text-[15px]">
                      {title}
                    </h3>
                    <span
                      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-semibold leading-snug ring-1 sm:text-[10.5px] ${badgeClass}`}
                    >
                      {meta}
                    </span>
                  </div>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-gray-600 sm:text-[13px]">
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-6">
            <Link
              href="/shipping"
              className="press-scale inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0D1A3D] px-6 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-primary-900 sm:min-h-11 sm:w-auto sm:text-[11px] sm:font-bold sm:uppercase sm:tracking-[0.14em]"
            >
              <span>Shipping &amp; Rates</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-10 items-center justify-center text-xs font-semibold text-gray-700 underline decoration-gray-400 underline-offset-4 transition-colors hover:text-primary-500 hover:decoration-primary-500 sm:justify-start"
            >
              Ask about delivery
            </a>
          </div>
        </div>

        <NigeriaDeliveryMap variant="light" />
      </div>
    </section>
  );
}
