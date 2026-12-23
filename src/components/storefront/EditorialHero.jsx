import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Layers, ShieldCheck, Truck } from "lucide-react";

const HERO_BENEFITS = [
  {
    icon: Truck,
    title: "Nationwide Delivery",
    detail: "Fast dispatch across Nigeria",
  },
  {
    icon: BadgeCheck,
    title: "Quality Checked",
    detail: "Curated finishing on every piece",
  },
  {
    icon: Layers,
    title: "Wholesale & Distributors",
    detail: "10-piece bundles & cartons",
  },
  {
    icon: ShieldCheck,
    title: "Exceptional Value",
    detail: "Fair prices on every order",
  },
];

export function EditorialHero({
  imageSrc = "/images/hero.png",
  imageAlt = "Deep navy belted outfit on a brass-topped headless dress form with a burgundy handbag, burgundy heels, silk drape, and blossoms against a midnight navy backdrop",
  eyebrow,
  primaryCta = { label: "Explore Our Collections", href: "/shop" },
  secondaryCta = { label: "Wholesale Enquiries", href: "/wholesale" },
}) {
  const isPrimaryAnchor = primaryCta.href.startsWith("#");
  const isSecondaryAnchor = secondaryCta.href.startsWith("#");
  const PrimaryTag = isPrimaryAnchor ? "a" : Link;
  const SecondaryTag = isSecondaryAnchor ? "a" : Link;
  return (
    <section className="relative flex min-h-[calc(100vh-125px)] flex-col overflow-hidden bg-primary-950 text-white supports-[height:100svh]:min-h-[calc(100svh-125px)]">
      {/* Desktop & Tablet: full-bleed 100vh campaign canvas */}
      <Image
        src={imageSrc}
        alt={imageAlt}
        fill
        priority
        sizes="100vw"
        className="hidden object-cover object-[68%_18%] sm:block lg:object-[74%_18%]"
      />

      {/* Velvet directional scrim keeping the burgundy arch, dress form, and silk luminous */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-primary-950/96 via-primary-900/80 via-55% to-primary-950/15 sm:block lg:via-primary-900/68 lg:via-44% lg:to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-primary-950/70 via-transparent to-primary-950/24 sm:block"
      />

      {/* Mobile: balanced top editorial showcase flowing seamlessly into copy */}
      <div className="relative h-[clamp(11rem,28svh,16rem)] w-full shrink-0 overflow-hidden sm:hidden">
        <Image
          src={imageSrc}
          alt={imageAlt}
          fill
          priority
          sizes="100vw"
          className="object-cover object-[74%_12%]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-primary-950/35 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-primary-950 via-primary-950/55 to-transparent"
        />
      </div>

      {/* Main Content Stage */}
      <div className="site-container relative z-10 flex flex-1 flex-col justify-center pb-5 pt-2 sm:py-14 lg:py-16">
        <div className="hero-rise w-full max-w-[780px]">
          {eyebrow && (
            <p className="mb-3 flex items-center gap-3 text-xs font-medium text-accent-200 sm:mb-5 sm:text-sm">
              <span aria-hidden="true" className="h-px w-6 bg-accent-400" />
              {eyebrow}
            </p>
          )}
          <h1 className="display-heading text-[clamp(1.75rem,8.4vw,2.75rem)] leading-[1.03] text-white sm:text-[clamp(2.85rem,5.2vw,4.55rem)]">
            <span className="block whitespace-nowrap">GREAT QUALITY.</span>
            <span className="display-italic mt-0.5 block whitespace-nowrap text-secondary-300 sm:mt-1">
              BEST PRICES.
            </span>
          </h1>

          <p className="mt-4 max-w-[44ch] text-sm leading-relaxed text-white/86 sm:mt-6 sm:max-w-[46ch] sm:text-base lg:text-[17px] lg:leading-[1.7]">
            Discover quality fashion for women, men and children. Order in
            10-piece bundles or wholesale cartons, with exceptional value
            delivered across Nigeria.
          </p>

          <div className="mt-5 flex flex-col gap-2.5 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3.5">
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
      <div className="relative z-10 shrink-0 border-t border-accent-500/20 bg-primary-900/82 backdrop-blur-md">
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
