import Link from "next/link";
import { Car, Eye, MapPin, Navigation, Clock } from "lucide-react";
import { CopyButton } from "@/components/shared/CopyButton";
import { Eyebrow } from "@/components/shared/Eyebrow";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { STORE_INFO } from "@/lib/constants";

export function WarehouseVisitPanel({
  eyebrow = "Visit Our Shop",
  headingLead = "FIND US IN",
  headingAccent = "LAGOS.",
  description = "Walk in to inspect fabrics, confirm item counts, and pick up your order directly with zero delivery fee.",
  leftPanel,
  showDetailsInRight = true,
}) {
  return (
    <div className="grid overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-[0_24px_60px_-34px_rgba(18,42,107,0.22)] lg:grid-cols-[0.84fr_1.16fr]">
      {leftPanel}

      <div className="flex flex-col justify-between p-6 sm:p-12 lg:p-16">
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 className="display-heading mt-3.5 text-[clamp(2rem,3.6vw,3.15rem)] leading-[1.15] text-primary-500 sm:leading-[1.12]">
            {headingLead}{" "}
            <span className="display-italic text-secondary-500">
              {headingAccent}
            </span>
          </h2>
          <p className="mt-4 max-w-lg text-sm leading-[1.8] text-gray-600 sm:text-base">
            {description}
          </p>

          {showDetailsInRight && (
            <dl className="mt-8 divide-y divide-gray-200 border-y border-gray-200">
              <div className="flex items-start justify-between gap-4 py-5">
                <div className="flex items-start gap-3.5">
                  <MapPin
                    aria-hidden="true"
                    className="mt-1 size-4 shrink-0 text-primary-500"
                    strokeWidth={1.75}
                  />
                  <div>
                    <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-500">
                      Address
                    </dt>
                    <dd className="mt-1 text-[15px] font-medium leading-relaxed text-primary-950 sm:text-base">
                      {STORE_INFO.address}
                    </dd>
                  </div>
                </div>
                <CopyButton
                  value={STORE_INFO.address}
                  label="Copy"
                  variant="light"
                  className="min-h-8 shrink-0 px-3 text-[10px]"
                />
              </div>

              <div className="flex items-start gap-3.5 py-5">
                <Clock
                  aria-hidden="true"
                  className="mt-1 size-4 shrink-0 text-accent-700"
                  strokeWidth={1.75}
                />
                <div className="flex-1">
                  <dt className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-500">
                    Opening Hours
                  </dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-primary-950 sm:text-base">
                    <span className="font-medium">
                      Mon to Fri, 9:00 AM to 6:00 PM WAT
                    </span>
                    <span className="text-sm text-gray-500">
                      Closed weekends
                    </span>
                  </dd>
                </div>
              </div>
            </dl>
          )}

          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#E5DEC8] bg-[#FCF9F0] px-4 py-3 text-xs leading-relaxed text-[#334155]">
            <Car className="mt-0.5 size-4 shrink-0 text-[#0D1A3D]" aria-hidden="true" />
            <p>
              <strong className="font-semibold text-[#0D1A3D]">Bolt, inDrive or any ride app?</strong>{" "}
              Search for <strong className="font-bold text-[#0D1A3D]">{STORE_INFO.rideSearchAddress}</strong> for easy drop-off.
            </p>
          </div>
        </div>

          <div className="mt-7 flex flex-col gap-2.5 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
          <a
            href={STORE_INFO.directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="press-scale inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-primary-500 px-7 text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-primary-900 sm:w-auto"
          >
            <Navigation className="size-3.5" aria-hidden="true" />
            <span>Get Directions</span>
          </a>
          <a
            href={STORE_INFO.streetViewUrl}
            target="_blank"
            rel="noreferrer"
            className="press-scale inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-5 text-xs font-bold uppercase tracking-[0.12em] text-primary-950 transition-colors hover:border-primary-500 sm:w-auto"
          >
            <Eye className="size-3.5 text-[#8E6514]" aria-hidden="true" />
            <span>Street View</span>
          </a>
          <a
            href={STORE_INFO.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="press-scale inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-6 text-xs font-bold uppercase tracking-[0.12em] text-primary-950 transition-colors hover:border-primary-500 sm:w-auto"
          >
            <WhatsAppIcon className="size-4 text-whatsapp" />
            <span>Message First</span>
          </a>
          <Link
            href="/shipping"
            className="inline-flex min-h-11 items-center justify-center px-2 text-xs font-bold uppercase tracking-[0.12em] text-primary-500 underline underline-offset-4 hover:text-secondary-500 sm:min-h-12 sm:justify-start"
          >
            Shipping Guide
          </Link>
        </div>
      </div>
    </div>
  );
}
