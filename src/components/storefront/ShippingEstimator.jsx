"use client";

import { useMemo, useState } from "react";
import {
  Bike,
  CalendarClock,
  ChevronDown,
  Clock,
  MapPin,
  Minus,
  Package,
  Plus,
  Truck,
} from "lucide-react";
import {
  NIGERIA_STATE_SHIPPING,
  QUICK_STATES,
  REGION_ORDER,
  estimateShippingCost,
  getStateShippingByName,
} from "@/data/nigeriaShipping";
import { STORE_INFO } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { NigeriaDeliveryMap } from "@/components/storefront/NigeriaDeliveryMap";
import { cn } from "@/lib/utils";

export function ShippingEstimator() {
  const [selectedStateName, setSelectedStateName] = useState("Abuja (FCT)");
  const [bundleCount, setBundleCount] = useState(2);

  const groupedStates = useMemo(() => {
    return REGION_ORDER.map((region) => ({
      region,
      states: NIGERIA_STATE_SHIPPING.filter((item) => item.region === region).sort((a, b) =>
        a.state.localeCompare(b.state)
      ),
    })).filter((g) => g.states.length > 0);
  }, []);

  const selectedEntry = useMemo(
    () => getStateShippingByName(selectedStateName),
    [selectedStateName]
  );

  const estimate = useMemo(
    () => estimateShippingCost(selectedEntry, bundleCount),
    [selectedEntry, bundleCount]
  );

  const whatsappHref = useMemo(() => {
    const msg = `Hello Humaiddan Stores Logistics Desk, I'd like an exact delivery quote.\n\nDestination: ${selectedEntry.state} (${selectedEntry.capital})\nOrder size: ${estimate.bundles} bundle(s)\nMap guide estimate: ${formatNaira(estimate.min)} – ${formatNaira(estimate.max)}\nPreferred mode: ${selectedEntry.mode}`;
    return `${STORE_INFO.whatsapp}?text=${encodeURIComponent(msg)}`;
  }, [selectedEntry, estimate]);

  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-8">
      {/* Left: Interactive Estimator Controls + Live Quote Card */}
      <div className="flex flex-col justify-between gap-6 rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-7">
        <div className="space-y-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9A7A2E]">
              Estimate Your Delivery
            </p>
            <h3 className="mt-1.5 font-display text-xl font-semibold tracking-[-0.02em] text-[#0D1A3D] sm:text-2xl">
              Select your state &amp; order size
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-gray-500">
              Choose any of the 36 states or Abuja (FCT) - or tap directly on the map - to
              preview the animated route, schedule, and guide shipping cost from Abule Egba, Lagos.
            </p>
          </div>

          {/* State Dropdown */}
          <div>
            <label
              htmlFor="shipping-state-select"
              className="block text-[11px] font-bold uppercase tracking-[0.1em] text-gray-500"
            >
              Destination State (36 States + FCT)
            </label>
            <div className="relative mt-2">
              <MapPin
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#0D1A3D]"
                aria-hidden="true"
              />
              <select
                id="shipping-state-select"
                value={selectedEntry.state}
                onChange={(e) => setSelectedStateName(e.target.value)}
                className="h-12 w-full appearance-none rounded-xl border border-gray-300 bg-[#FAFBFD] pl-10 pr-9 text-sm font-semibold text-[#0D1A3D] transition-colors focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
              >
                {groupedStates.map((group) => (
                  <optgroup key={group.region} label={group.region}>
                    {group.states.map((st) => (
                      <option key={st.state} value={st.state}>
                        {st.state} ({st.capital})
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-500"
              >
                ▾
              </span>
            </div>

            {/* Quick Select Pills */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_STATES.map((stateName) => {
                const isActive = selectedEntry.state === stateName;
                return (
                  <button
                    key={stateName}
                    type="button"
                    onClick={() => setSelectedStateName(stateName)}
                    className={cn(
                      "min-h-8 cursor-pointer rounded-full px-3 py-1 text-[11px] font-semibold transition-colors active:scale-[0.97]",
                      isActive
                        ? "bg-[#0D1A3D] text-white"
                        : "bg-[#F5F6F8] text-gray-600 hover:bg-[#EEF1F7] hover:text-[#0D1A3D]"
                    )}
                  >
                    {stateName === "Abuja (FCT)" ? "Abuja" : stateName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bundle Count Stepper */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-[#FAFBFD] px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-[#EEF1F7] text-[#0D1A3D]">
                <Package className="size-4" aria-hidden="true" />
              </span>
              <div>
                <p className="text-xs font-semibold text-[#0D1A3D]">Bundle quantity</p>
                <p className="text-[11px] text-gray-500">Adjust to scale weight estimate</p>
              </div>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-gray-200 bg-white p-1">
              <button
                type="button"
                aria-label="Decrease bundles"
                onClick={() => setBundleCount((c) => Math.max(1, c - 1))}
                disabled={bundleCount <= 1}
                className="flex size-8 cursor-pointer items-center justify-center rounded-md text-[#0D1A3D] transition-colors hover:bg-gray-100 disabled:opacity-35 sm:size-7"
              >
                <Minus className="size-3.5" />
              </button>
              <span className="min-w-8 text-center text-sm font-bold tabular-nums text-[#0D1A3D]">
                {bundleCount}
              </span>
              <button
                type="button"
                aria-label="Increase bundles"
                onClick={() => setBundleCount((c) => Math.min(30, c + 1))}
                disabled={bundleCount >= 30}
                className="flex size-8 cursor-pointer items-center justify-center rounded-md text-[#0D1A3D] transition-colors hover:bg-gray-100 disabled:opacity-35 sm:size-7"
              >
                <Plus className="size-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Live Quote Readout Card */}
        <div className="rounded-2xl bg-[#0D1A3D] p-5 text-white sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#EAD08B]">
                {selectedEntry.region} · {selectedEntry.capital}
              </p>
              <h4 className="mt-1 font-display text-lg font-semibold text-white">
                {selectedEntry.isLagos
                  ? "Lagos Metro (Abule Egba)"
                  : `Lagos → ${selectedEntry.state}`}
              </h4>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-white/90">
              {selectedEntry.isLagos ? (
                <Bike className="size-3.5 text-[#EAD08B]" aria-hidden="true" />
              ) : (
                <Truck className="size-3.5 text-[#EAD08B]" aria-hidden="true" />
              )}
              <span>{selectedEntry.isLagos ? "Rider / Pickup" : "Park Waybill"}</span>
            </span>
          </div>

          <div className="mt-4 border-t border-white/12 pt-4">
            <p className="text-[11px] text-white/65">
              Estimated delivery cost ({estimate.bundles}{" "}
              {estimate.bundles === 1 ? "bundle" : "bundles"})
            </p>
            <p className="mt-1 font-display text-2xl font-bold tracking-[-0.02em] text-[#EAD08B] tabular-nums sm:text-[1.7rem]">
              {formatNaira(estimate.min)} – {formatNaira(estimate.max)}
            </p>
            {selectedEntry.isLagos ? (
              <p className="mt-1 text-[11.5px] text-white/75">
                Or <strong className="text-white">₦0 (Free)</strong> for pickup at our Abule Egba
                warehouse.
              </p>
            ) : (
              <p className="mt-1 text-[11.5px] text-white/75">
                Guide estimate only - paid directly to the park driver. Exact fee confirmed
                before dispatch.
              </p>
            )}
          </div>

          <div className="mt-4 grid gap-2 text-xs text-white/85 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-lg bg-white/[0.06] px-3 py-2">
              <Clock className="size-3.5 shrink-0 text-[#EAD08B]" aria-hidden="true" />
              <span>{selectedEntry.eta}</span>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-white/[0.06] px-3 py-2">
              <CalendarClock className="size-3.5 shrink-0 text-[#EAD08B]" aria-hidden="true" />
              <span>{selectedEntry.isLagos ? "Mon–Fri dispatch" : "Tue & Fri only"}</span>
            </div>
          </div>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#EBFBF1] px-4 text-xs font-bold text-[#15803D] transition-colors hover:bg-[#DCFCE7]"
          >
            <WhatsAppIcon className="size-4" />
            <span>Confirm exact fee on WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Right: Shared Animated Home Page Delivery Bus Map */}
      <NigeriaDeliveryMap
        variant="light"
        selectedState={selectedEntry.state}
        onSelectState={setSelectedStateName}
        initialAutoPlay={false}
        cardClassName="flex h-full flex-col justify-between border-[#E5E7EB] shadow-[0_14px_40px_-28px_rgba(13,26,61,0.16)]"
        className="flex flex-col"
        footer={
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-gray-200 pt-3.5 text-xs text-gray-600">
            <div className="flex flex-wrap items-center gap-1.5">
              <span>Origin:</span>
              <strong className="font-semibold text-[#0D1A3D]">Abule Egba, Lagos</strong>
              <span aria-hidden="true" className="mx-0.5 text-gray-300">
                →
              </span>
              <div className="relative inline-flex items-center">
                <label htmlFor="map-origin-state-select" className="sr-only">
                  Change destination state
                </label>
                <select
                  id="map-origin-state-select"
                  value={selectedEntry.state}
                  onChange={(e) => setSelectedStateName(e.target.value)}
                  title="Click to change destination state"
                  className="cursor-pointer appearance-none rounded-full border border-[#DCE2EE] bg-[#F5F6F8] py-1 pl-3 pr-7 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#EEF1F7] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/15"
                >
                  {groupedStates.map((group) => (
                    <optgroup key={group.region} label={group.region}>
                      {group.states.map((st) => (
                        <option key={st.state} value={st.state}>
                          {st.state}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2 size-3.5 text-[#0D1A3D]/70"
                />
              </div>
            </div>
            <p className="tabular-nums">
              <span>{selectedEntry.eta}</span>
              <span aria-hidden="true" className="mx-2 text-gray-300">
                ·
              </span>
              <strong className="text-[#0D1A3D]">
                {formatNaira(estimate.min)}–{formatNaira(estimate.max)}
              </strong>
            </p>
          </div>
        }
      />
    </div>
  );
}
