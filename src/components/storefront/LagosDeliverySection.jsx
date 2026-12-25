import Link from "next/link";
import { ArrowRight, Bike, MapPin, Truck } from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { NigeriaDeliveryMap } from "@/components/storefront/NigeriaDeliveryMap";

const DELIVERY_METHODS = [
  {
    icon: MapPin,
    title: "Warehouse Pickup",
    meta: "Free",
    detail: "No 89, Ekoro Rd, Abulegba, Lagos. Mon to Fri, 9 AM to 5 PM.",
  },
  {
    icon: Bike,
    title: "Dispatch Rider",
    meta: "Lagos",
    detail: "Same or next business day across Mainland and Island.",
  },
  {
    icon: Truck,
    title: "Park Delivery",
    meta: "Tue & Fri only",
    detail: "All 36 states and FCT. Sent Tuesdays and Fridays only; fee confirmed before dispatch.",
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
      className="border-y border-gray-200 bg-[#F4F3EF] py-12 sm:py-20 lg:py-28"
    >
      <div className="site-container grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 xl:gap-20">
        <div>
          <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.2em] text-accent-700">
            <span aria-hidden="true" className="h-px w-6 bg-accent-500" />
            <span>Dispatch &amp; Delivery</span>
          </p>
          <h2
            id="delivery-heading"
            className="display-heading mt-3 text-[clamp(1.7rem,7vw,3.15rem)] leading-[1.15] text-primary-500 sm:leading-[1.12]"
          >
            LAGOS TO ANYWHERE
            <br />
            <span className="display-italic text-secondary-500">
              IN NIGERIA.
            </span>
          </h2>
          <p className="mt-4 max-w-md text-sm leading-[1.75] text-gray-600 sm:text-base">
            We confirm your delivery method and exact cost before dispatch. No
            surprise fees at the park.
          </p>

          <ul className="mt-8 divide-y divide-gray-300/80 border-y border-gray-300/80">
            {DELIVERY_METHODS.map(({ icon: Icon, title, meta, detail }) => (
              <li key={title} className="flex items-start gap-4 py-4 sm:py-5">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-primary-500">
                  <Icon aria-hidden="true" className="size-4" strokeWidth={1.6} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <h3 className="font-display text-sm font-bold text-primary-950 sm:text-[15px]">
                      {title}
                    </h3>
                    <span className="text-[11px] font-medium text-accent-800">
                      {meta}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600 sm:text-[13px]">
                    {detail}
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link
              href="/shipping"
              className="press-scale inline-flex min-h-11 items-center gap-2 bg-primary-500 px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-primary-900"
            >
              <span>Shipping &amp; Rates</span>
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-gray-700 underline decoration-gray-400 underline-offset-4 transition-colors hover:text-primary-500 hover:decoration-primary-500"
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
