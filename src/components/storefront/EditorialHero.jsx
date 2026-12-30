"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Eyebrow } from "@/components/shared/Eyebrow";
import { ArrowRight, BadgeCheck, Layers, ShieldCheck, Truck } from "lucide-react";

const HERO_SLIDES = [
  {
    line1: "GREAT QUALITY.",
    line2: "BEST PRICES.",
    description:
      "Quality new clothes, shoes, and bags at fair wholesale prices you can trust.",
  },
  {
    line1: "BULK DEALS.",
    line2: "FOR RESELLERS.",
    description:
      "Stock your boutique or online store from Lagos with nationwide delivery.",
  },
  {
    line1: "NEW ARRIVALS.",
    line2: "REAL PROFIT.",
    description:
      "Fresh stock packed for resale so you keep strong profit on every sale.",
  },
];

const HERO_BENEFITS = [
  {
    icon: Truck,
    title: "Nationwide Delivery",
    detail: "Lagos pickup, rider & park delivery",
  },
  {
    icon: BadgeCheck,
    title: "Brand-New Stock",
    detail: "100% new wears, never thrift",
  },
  {
    icon: Layers,
    title: "Wholesale Packs",
    detail: "Ready-to-resell stock at fair rates",
  },
  {
    icon: ShieldCheck,
    title: "Trusted in Lagos",
    detail: "Humaiddan Stores Shop, Mon–Fri",
  },
];

export function EditorialHero({
  imageSrc = "/images/hero.webp",
  imageAlt = "Deep navy belted outfit on a brass-topped headless dress form with a burgundy handbag, burgundy heels, silk drape, and blossoms against a midnight navy backdrop",
  eyebrow,
  primaryCta = { label: "Order in Bulk Now", href: "/shop" },
  secondaryCta = { label: "Wholesale Enquiries", href: "/contact" },
  enableCarousel = true,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!enableCarousel || paused) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4600);

    return () => window.clearInterval(timer);
  }, [enableCarousel, paused]);

  const currentSlide = enableCarousel ? HERO_SLIDES[activeIndex] : HERO_SLIDES[0];
  const isPrimaryAnchor = primaryCta.href.startsWith("#");
  const isSecondaryAnchor = secondaryCta.href.startsWith("#");
  const PrimaryTag = isPrimaryAnchor ? "a" : Link;
  const SecondaryTag = isSecondaryAnchor ? "a" : Link;

  return (
    <section
      data-pos-hero
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="relative flex min-h-[calc(100vh-125px)] flex-col overflow-hidden bg-primary-950 text-white supports-[height:100svh]:min-h-[calc(100svh-125px)]"
    >
      {/* Single responsive hero canvas (avoids duplicate preload hints on mobile) */}
      <div className="relative h-[clamp(11rem,28svh,16rem)] w-full shrink-0 overflow-hidden sm:absolute sm:inset-0 sm:h-full">
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          fetchPriority="high"
          sizes="100vw"
          className="object-cover object-[74%_12%] sm:object-[68%_18%] lg:object-[74%_18%]"
        />
        {/* Mobile top & bottom fade */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-primary-950/35 to-transparent sm:hidden"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-primary-950 via-primary-950/55 to-transparent sm:hidden"
        />
      </div>

      {/* Velvet directional scrim keeping the burgundy arch, dress form, and silk luminous */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-primary-950/96 via-primary-900/80 via-55% to-primary-950/15 sm:block lg:via-primary-900/68 lg:via-44% lg:to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-primary-950/70 via-transparent to-primary-950/24 sm:block"
      />

      {/* Main Content Stage */}
      <div data-pos-hero-body className="site-container relative z-10 flex flex-1 flex-col justify-center pb-5 pt-2 sm:py-14 lg:py-16">
        <div className="hero-rise w-full max-w-[780px] 2xl:max-w-[920px]">
          {eyebrow && (
            <Eyebrow tone="dark" className="mb-3 sm:mb-5">
              {eyebrow}
            </Eyebrow>
          )}

          <div
            key={enableCarousel ? activeIndex : "static"}
            data-pos-hero-copy
            className="hero-text-in min-h-[7.2rem] sm:min-h-[12.6rem] lg:min-h-[14.2rem]"
          >
            <h1 className="display-heading text-[clamp(1.75rem,8.4vw,2.75rem)] leading-[1.15] text-white sm:text-[clamp(2.85rem,5.2vw,4.55rem)] sm:leading-[1.12] 2xl:text-[clamp(4.4rem,4.6vw,5.4rem)]">
              <span className="block whitespace-nowrap">{currentSlide.line1}</span>
              <span className="display-italic mt-1 block whitespace-nowrap text-secondary-300 sm:mt-1.5">
                {currentSlide.line2}
              </span>
            </h1>

            <p className="mt-4 max-w-[42ch] text-sm leading-relaxed text-white/86 sm:mt-5 sm:text-base lg:text-[17px] lg:leading-[1.7] 2xl:max-w-[46ch] 2xl:text-lg">
              {currentSlide.description}
            </p>
          </div>

          {enableCarousel && (
            <div
              className="mt-3 flex items-center gap-0.5 sm:mt-4"
              role="tablist"
              aria-label="Hero headlines"
            >
              {HERO_SLIDES.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.line1}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show headline ${idx + 1}: ${slide.line1} ${slide.line2}`}
                    onClick={() => setActiveIndex(idx)}
                    className="flex min-h-6 min-w-6 cursor-pointer items-center justify-center rounded-full px-0.5"
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-1.5 rounded-full transition-all duration-300 ${
                        isActive
                          ? "w-7 bg-accent-400"
                          : "w-2 bg-white/40 hover:bg-white/65"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-2.5 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
            <PrimaryTag
              href={primaryCta.href}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 bg-accent-500 px-7 text-[11px] font-bold uppercase tracking-[0.15em] text-primary-950 transition-colors hover:bg-accent-400 active:bg-accent-600 sm:min-h-[52px] sm:w-auto sm:px-8"
            >
              <span>{primaryCta.label}</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </PrimaryTag>
            <SecondaryTag
              href={secondaryCta.href}
              className="inline-flex min-h-[48px] w-full items-center justify-center border border-white/55 bg-white/[0.04] px-7 text-[11px] font-bold uppercase tracking-[0.15em] text-white backdrop-blur-[2px] transition-colors hover:border-white hover:bg-white hover:text-primary-950 active:bg-white/90 sm:min-h-[52px] sm:w-auto sm:px-8"
            >
              {secondaryCta.label}
            </SecondaryTag>
          </div>
        </div>
      </div>

      {/* Bottom Benefit Strip anchored flush to the bottom of the 100vh fold */}
      <div data-pos-hero-strip className="relative z-10 shrink-0 border-t border-accent-500/20 bg-primary-900/82 backdrop-blur-md">
        <div className="site-container grid grid-cols-2 gap-x-4 gap-y-3 py-3.5 sm:gap-x-6 sm:gap-y-4 sm:py-5 lg:grid-cols-4 lg:gap-8">
          {HERO_BENEFITS.map(({ icon: Icon, title, detail }) => (
            <div key={title} className="flex items-start gap-2.5 sm:gap-3">
              <Icon
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-300 sm:h-4 sm:w-4"
                strokeWidth={1.75}
              />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.09em] text-white sm:text-[11px] sm:tracking-[0.11em]">
                  {title}
                </p>
                <p className="mt-0.5 text-[11px] leading-[1.3] text-white/68 sm:text-xs sm:leading-[1.35]">
                  {detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
