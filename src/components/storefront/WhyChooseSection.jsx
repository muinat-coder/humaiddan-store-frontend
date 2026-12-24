import {
  BadgeCheck,
  HeartHandshake,
  PackageCheck,
  ShieldCheck,
  Shirt,
  Warehouse,
} from "lucide-react";

const REASONS = [
  {
    icon: PackageCheck,
    title: "Brand-new, never thrift",
    description:
      "Every piece is fresh stock. Nothing we sell is okrika, second-hand, or pre-loved.",
    cardClass: "bg-[#F8F9FC] border-[#E4E9F2] hover:border-primary-200",
    iconClass: "bg-primary-500/90 text-white",
    numClass: "text-primary-300",
  },
  {
    icon: Shirt,
    title: "Quality your buyers keep",
    description:
      "Durable fabrics and neat finishing, chosen for how well they wear and how fast they sell.",
    cardClass: "bg-[#FCF9F9] border-[#F0E3E3] hover:border-secondary-200",
    iconClass: "bg-secondary-500/90 text-white",
    numClass: "text-secondary-300",
  },
  {
    icon: BadgeCheck,
    title: "Clear bundle prices",
    description:
      "Bundle totals and per-piece prices are shown upfront, so you know your profit before you buy.",
    cardClass: "bg-[#FDFBF5] border-[#EFE6CE] hover:border-accent-300",
    iconClass: "bg-accent-400 text-primary-950",
    numClass: "text-accent-600/70",
  },
  {
    icon: Warehouse,
    title: "A warehouse you can visit",
    description:
      "Walk into our Abulegba warehouse on weekdays and inspect the stock before you order.",
    cardClass: "bg-[#F8F7F4] border-[#E8E5DF] hover:border-gray-300",
    iconClass: "bg-primary-800/90 text-accent-200",
    numClass: "text-gray-400",
  },
  {
    icon: HeartHandshake,
    title: "Trusted for repeat restocks",
    description:
      "Boutique owners and online vendors across Nigeria come back to us to restock their shelves.",
    cardClass: "bg-[#F6FAF8] border-[#DFECE6] hover:border-success-200",
    iconClass: "bg-success-700/90 text-white",
    numClass: "text-success-500/70",
  },
  {
    icon: ShieldCheck,
    title: "Final sale stated upfront",
    description:
      "Goods leave us in good condition and sales are final, so confirm counts and details before ordering.",
    cardClass: "bg-[#FAF8F5] border-[#ECE4DA] hover:border-[#D6C8B8]",
    iconClass: "bg-secondary-700/90 text-accent-200",
    numClass: "text-[#B49A80]",
  },
];

export function WhyChooseSection() {
  return (
    <section
      aria-labelledby="why-choose-heading"
      className="bg-white py-12 sm:py-24 lg:py-32"
    >
      <div className="site-container">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-800">
            <span aria-hidden="true" className="h-px w-8 bg-accent-600" />
            <span>Why resellers stay</span>
          </p>
          <h2
            id="why-choose-heading"
            className="display-heading mt-4 text-[clamp(2rem,3.8vw,3.25rem)] leading-[1.15] text-primary-500 sm:leading-[1.12]"
          >
            WHY BUY{" "}
            <span className="display-italic text-secondary-500">FROM US.</span>
          </h2>
          <p className="mt-4 max-w-xl text-base leading-[1.75] text-gray-600">
            Six things you can count on every time you buy from Humaiddan Stores,
            whether you take one bundle or restock every week.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-14 sm:gap-5 lg:grid-cols-3 lg:gap-6">
          {REASONS.map(
            (
              { icon: Icon, title, description, cardClass, iconClass, numClass },
              idx,
            ) => (
              <article
                key={title}
                className={`card-lift flex flex-col rounded-2xl border p-4 transition-colors sm:p-8 ${cardClass}`}
              >
                <div className="flex items-center justify-between gap-2 sm:gap-4">
                  <span
                    className={`inline-flex size-9 items-center justify-center rounded-lg sm:size-10 sm:rounded-xl ${iconClass}`}
                  >
                    <Icon
                      aria-hidden="true"
                      className="size-4 sm:size-[18px]"
                      strokeWidth={1.65}
                    />
                  </span>
                  <span
                    className={`font-display text-[10px] font-bold tracking-[0.14em] tabular-nums sm:text-xs ${numClass}`}
                  >
                    0{idx + 1}
                  </span>
                </div>

                <h3 className="mt-4 font-display text-[14px] font-bold leading-snug tracking-[-0.015em] text-primary-950 sm:mt-7 sm:text-[1.2rem]">
                  {title}
                </h3>
                <p className="mt-1.5 text-xs leading-[1.6] text-gray-600 sm:mt-2.5 sm:text-[15px] sm:leading-[1.75]">
                  {description}
                </p>
              </article>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
