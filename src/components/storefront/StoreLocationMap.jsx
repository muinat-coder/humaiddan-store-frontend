"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Car,
  Clock,
  Crosshair,
  Eye,
  MapPin,
  MousePointerClick,
  Navigation,
} from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { CopyButton } from "@/components/shared/CopyButton";
import { Eyebrow } from "@/components/shared/Eyebrow";

/**
 * The branded marker gives way to the interactive map on activation, so it
 * does not stay fixed over the wrong location when the map is moved.
 */
export function StoreLocationMap() {
  const [interactive, setInteractive] = useState(false);
  const [frameKey, setFrameKey] = useState(0);

  function handleRecenter() {
    setInteractive(false);
    setFrameKey((k) => k + 1);
  }

  return (
    <section
      id="map"
      aria-labelledby="store-map-heading"
      className="scroll-mt-24 border-t border-gray-200 bg-white py-12 sm:py-16 lg:py-20"
    >
      <div className="site-container">
        <div className="max-w-lg">
          <Eyebrow>Store Location</Eyebrow>
          <h2
            id="store-map-heading"
            className="mt-2 font-display text-3xl font-semibold text-primary-950 sm:text-4xl"
          >
            Visit our Lagos shop
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-[15px]">
            Find us on Ekoro Road in Abule Egba
          </p>
        </div>

        <div className="mt-7 grid overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-[0_18px_42px_-28px_rgba(13,26,61,0.24)] lg:grid-cols-[minmax(0,1fr)_348px]">
          <div className="relative h-[340px] w-full overflow-hidden bg-[#EEF2F6] sm:h-[440px] lg:h-auto lg:min-h-[600px]">
            <iframe
              key={frameKey}
              title="Humaiddan Stores Shop location on Google Maps"
              src={STORE_INFO.mapEmbedUrl}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
              className={`absolute inset-0 h-full w-full border-0 transition-[filter] duration-500 ${
                interactive
                  ? "saturate-100 contrast-100 brightness-100"
                  : "saturate-[0.78] contrast-[0.97] brightness-[1.03]"
              }`}
            />

            {!interactive && (
              <button
                type="button"
                onClick={() => setInteractive(true)}
                aria-label="Explore the Humaiddan Stores map"
                className="group absolute inset-0 z-10 cursor-pointer touch-manipulation bg-primary-950/[0.025] ring-1 ring-inset ring-primary-950/[0.06] transition-colors hover:bg-transparent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-500"
              >
                {/* Soft bottom vignette so the bottom explore pill stays crisp and calm */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-white/55 via-white/15 to-transparent"
                />

                {/* Pulsing coordinate beacon anchored directly under the pin tip */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500/35 animate-[hubPulse_2.8s_ease-out_infinite] motion-reduce:animate-none"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-6 -translate-x-1/2 -translate-y-1/2 rounded-[50%] bg-primary-950/30 blur-[2px]"
                />

                {/* Compact, well-labeled Humaiddan Stores pin */}
                <span className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-full flex-col items-center pb-0.5 transition-transform duration-300 group-hover:-translate-y-[calc(100%+3px)]">
                  <span className="relative mb-2 flex items-center gap-2 rounded-xl border border-primary-950/10 bg-white/95 px-3 py-1.5 shadow-[0_10px_28px_-10px_rgba(13,26,61,0.35)] backdrop-blur-xs">
                    <span
                      aria-hidden="true"
                      className="size-1.5 shrink-0 rounded-full bg-accent-500 ring-[3px] ring-accent-500/20"
                    />
                    <span className="text-left">
                      <span className="block whitespace-nowrap font-display text-[12.5px] font-semibold leading-tight tracking-[-0.01em] text-primary-950 sm:text-[13px]">
                        Humaiddan Stores
                      </span>
                      <span className="mt-0.5 block whitespace-nowrap text-[10.5px] leading-tight text-gray-500">
                        {STORE_INFO.rideSearchAddress}, Abule Egba
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 border-b border-r border-primary-950/10 bg-white/95"
                    />
                  </span>

                  <span className="mb-1.5 flex size-10 -rotate-45 items-center justify-center rounded-[50%_50%_50%_0] bg-primary-950 shadow-[0_8px_18px_-6px_rgba(13,26,61,0.55)] ring-2 ring-accent-400 sm:size-11">
                    <span className="flex size-8 rotate-45 items-center justify-center overflow-hidden rounded-full bg-white p-1 sm:size-[34px]">
                      <img src="/logo.png" alt="Humaiddan Stores logo" className="h-full w-full object-contain" />
                    </span>
                  </span>
                </span>

                <span className="pointer-events-none absolute bottom-3.5 left-1/2 -translate-x-1/2 sm:bottom-4">
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-gray-200/90 bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-primary-950 shadow-sm backdrop-blur-xs sm:text-xs">
                    <MousePointerClick className="size-3.5 text-[#8E6514]" aria-hidden="true" />
                    <span className="sm:hidden">Tap to explore map</span>
                    <span className="hidden sm:inline">Click to explore map</span>
                  </span>
                </span>
              </button>
            )}

            {interactive && (
              <button
                type="button"
                onClick={handleRecenter}
                className="absolute left-3.5 top-3.5 z-10 inline-flex h-9 cursor-pointer touch-manipulation items-center gap-1.5 rounded-full border border-gray-200 bg-white/95 px-3.5 text-xs font-semibold text-primary-950 shadow-sm backdrop-blur-xs transition-colors hover:bg-white"
              >
                <Crosshair className="size-3.5" aria-hidden="true" />
                <span>Center on shop</span>
              </button>
            )}
          </div>

          <div className="flex min-w-0 flex-col border-t border-gray-200/90 lg:border-l lg:border-t-0">
            <div className="flex flex-1 flex-col divide-y divide-gray-100 px-5 sm:px-7">
              <div className="py-6 sm:py-7">
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                    <MapPin className="size-3.5 text-[#8E6514]" strokeWidth={1.75} aria-hidden="true" />
                    Address
                  </p>
                  <CopyButton
                    value={STORE_INFO.address}
                    label="Copy"
                    variant="light"
                    className="min-h-7 rounded-md border-gray-200 px-2.5 py-1 text-[11px] font-medium normal-case tracking-normal text-gray-700 hover:border-primary-950 hover:text-primary-950"
                  />
                </div>
                <p className="mt-3.5 font-display text-[17px] font-semibold leading-snug text-primary-950">
                  Humaiddan Stores Shop
                </p>
                <address className="mt-2 not-italic text-[13.5px] leading-[1.7] text-gray-600">
                  No 89, Transformer Agbelekale,
                  <br />
                  Ekoro Road, Abule Egba,
                  <br />
                  Lagos, Nigeria
                </address>
              </div>

              <div className="py-6 sm:py-7">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                  <Clock className="size-3.5 text-[#8E6514]" strokeWidth={1.75} aria-hidden="true" />
                  Opening hours
                </p>
                <dl className="mt-3.5 space-y-2.5 text-[13.5px]">
                  {STORE_INFO.hoursSchedule.map((row) => (
                    <div key={row.day} className="flex items-baseline justify-between gap-4">
                      <dt className="text-gray-600">{row.day}</dt>
                      <dd
                        className={
                          row.time === "Closed"
                            ? "text-gray-400"
                            : "font-medium tabular-nums text-primary-950"
                        }
                      >
                        {row.time}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>

              <div className="py-6 sm:py-7">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-gray-500">
                  <Car className="size-3.5 text-[#8E6514]" strokeWidth={1.75} aria-hidden="true" />
                  Coming by Bolt or inDrive
                </p>
                <div className="mt-3.5 flex items-center justify-between gap-3 rounded-xl border border-[#E8E1CC] bg-[#FCF9F0]/90 py-2.5 pl-3.5 pr-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] text-gray-500">Search for</p>
                    <p className="mt-0.5 font-display text-[13.5px] font-semibold text-primary-950">
                      {STORE_INFO.rideSearchAddress}
                    </p>
                  </div>
                  <CopyButton
                    value={STORE_INFO.rideSearchAddress}
                    label="Copy"
                    variant="light"
                    className="min-h-8 shrink-0 rounded-lg border-[#DDD3B4] bg-white px-2.5 py-1 text-[11px] font-semibold normal-case tracking-normal text-primary-950 hover:border-primary-950"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200/80 bg-[#FAF9F7] px-5 pb-5 pt-5 sm:px-7 sm:pb-6 sm:pt-6">
              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={STORE_INFO.directionsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 touch-manipulation items-center justify-center gap-1.5 rounded-lg bg-accent-500 px-3 text-[13px] font-semibold text-primary-950 transition-colors hover:bg-accent-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                >
                  <Navigation className="size-3.5" aria-hidden="true" />
                  <span>Directions</span>
                </a>
                <a
                  href={STORE_INFO.streetViewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 touch-manipulation items-center justify-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 text-[13px] font-semibold text-primary-950 transition-colors hover:border-primary-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                >
                  <Eye className="size-3.5" aria-hidden="true" />
                  <span>Street view</span>
                </a>
              </div>

              <div className="mt-6 border-t border-gray-200/70 pt-4 text-center">
                <a
                  href={STORE_INFO.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-center gap-1 text-xs font-medium text-primary-900/85 underline decoration-primary-900/20 underline-offset-4 transition-colors hover:text-primary-950 hover:decoration-primary-950"
                >
                  <span>Open in Google Maps</span>
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
                <p className="mt-2 select-all font-mono text-[10.5px] tabular-nums tracking-wide text-gray-400/65">
                  {STORE_INFO.coordinates.lat.toFixed(5)}° N, {STORE_INFO.coordinates.lng.toFixed(5)}° E
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
