import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  MapPin,
  PackageCheck,
  Quote,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { STORE_INFO } from "@/lib/constants";

export const metadata = {
  title: "About Us | Humaiddan Stores",
  description:
    "Discover Humaiddan Stores: registered Nigerian fashion house supplying quality, affordable wholesale clothing, shoes, bags, and accessories for boutiques and distributors.",
};

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "Quality Checked",
    desc: "Carefully inspected fabrics, linings, and finishing before dispatch.",
  },
  {
    icon: PackageCheck,
    title: "Fair Pricing",
    desc: "Fair bundle prices with deeper savings for wholesale and distributor orders.",
  },
  {
    icon: Truck,
    title: "Nationwide Supply",
    desc: "Consistent stock delivered across Lagos, Abuja, and all states.",
  },
];

const HIGHLIGHTS = [
  { value: "6", label: "Categories", detail: "Kids, women, men, shoes, bags & accessories" },
  { value: "Bundle & MOQ", label: "Wholesale Ready", detail: "10-piece bundles and carton quantities" },
  { value: "Lagos Hub", label: "Abulegba Warehouse", detail: "Ekoro Omi Ata Road, Agbelekale" },
];

export default function AboutPage() {
  return (
    <div className="bg-white">
      {/* 1. Calm Editorial Hero */}
      <section className="bg-primary-900 py-16 text-white md:py-24">
        <div className="site-container grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-accent-300">
              <BadgeCheck className="size-4 shrink-0" strokeWidth={1.75} />
              <span>
                {STORE_INFO.category} · {STORE_INFO.registrationNote}
              </span>
            </p>
            <h1 className="display-heading mt-4 text-[clamp(2.5rem,5vw,4.6rem)] text-white">
              QUALITY &amp;{" "}
              <span className="display-italic text-accent-300">
                AFFORDABILITY.
              </span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-[1.78] text-white/82">
              {STORE_INFO.tagline}. We help shoppers, families, and fashion
              business owners across Nigeria access sharp, dependable clothing
              and accessories at prices built to last.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/shop"
                className="press-scale inline-flex min-h-12 items-center gap-2 rounded-xl bg-accent-500 px-7 text-xs font-bold uppercase tracking-[0.14em] text-primary-950 transition-colors hover:bg-accent-400"
              >
                <span>Shop Collection</span>
                <ArrowRight className="size-4" />
              </Link>
              <Link
                href="/wholesale"
                className="press-scale inline-flex min-h-12 items-center rounded-xl border border-white/35 px-7 text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-white hover:text-primary-900"
              >
                Wholesale Info
              </Link>
            </div>
          </div>

          <div className="grid gap-3 border-t border-white/15 pt-8 sm:grid-cols-3 lg:grid-cols-1 lg:gap-5 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0">
            {HIGHLIGHTS.map((item) => (
              <div key={item.label} className="border-b border-white/10 pb-4 last:border-b-0 last:pb-0">
                <p className="font-display text-2xl font-extrabold text-accent-200 sm:text-3xl">
                  {item.value}
                </p>
                <p className="mt-1 text-xs font-bold uppercase tracking-[0.1em] text-white">
                  {item.label}
                </p>
                <p className="mt-0.5 text-xs text-white/68">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Style That Respects Your Budget (Moved from /home) */}
      <section className="bg-gray-50 py-16 md:py-24 lg:py-28">
        <div className="site-container grid items-center gap-10 lg:grid-cols-2 lg:gap-16 xl:gap-24">
          <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-gray-200 shadow-sm">
            <Image
              src="/images/split-editorial.jpg"
              alt="Tailored navy suit beside crimson leather bag"
              fill
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover object-[50%_20%]"
            />
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-800">
              Our Promise
            </p>
            <h2 className="display-heading mt-3 text-[clamp(2.2rem,4vw,3.75rem)] text-primary-500">
              STYLE THAT{" "}
              <span className="display-italic text-secondary-500">
                RESPECTS YOUR BUDGET.
              </span>
            </h2>
            <p className="mt-6 max-w-lg text-base leading-[1.78] text-gray-700">
              Humaiddan Stores was built for shoppers, families, and business
              owners across Nigeria who want sharp finishing without paying
              luxury markups. Every piece in our catalog is selected with the
              same standard in mind: clean stitching, reliable fabrics, and
              prices that make sense for everyday wear and repeat restocks.
            </p>
            <p className="mt-4 max-w-lg text-base leading-[1.78] text-gray-600">
              From kids&apos; party dresses and boys&apos; sets to women&apos;s
              separates, men&apos;s staples, structured bags, shoes, and
              accessories, we serve boutiques, resellers, and distributors
              nationwide. Good style should be easy to stock, easy to reorder,
              and profitable for every business.
            </p>

            <div className="mt-9 grid gap-4 border-t border-gray-300 pt-7 sm:grid-cols-3">
              {PILLARS.map(({ icon: Icon, title, desc }) => (
                <div key={title}>
                  <span className="inline-flex size-9 items-center justify-center rounded-xl bg-white text-primary-500 shadow-xs ring-1 ring-gray-200">
                    <Icon className="size-4" strokeWidth={1.8} />
                  </span>
                  <p className="mt-3 font-display text-xs font-extrabold uppercase tracking-[0.06em] text-primary-500">
                    {title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-gray-600">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Word From Our CEO */}
      <section className="bg-white py-16 md:py-24">
        <div className="site-container">
          <div className="relative overflow-hidden rounded-3xl bg-primary-900 px-7 py-12 text-white sm:px-12 md:px-16 md:py-16">
            <Quote
              aria-hidden="true"
              className="pointer-events-none absolute right-8 top-8 size-20 text-accent-500/12"
              strokeWidth={1.25}
            />
            <div className="relative max-w-3xl">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-300">
                From Our CEO
              </p>
              <blockquote className="mt-5 font-display text-[clamp(1.5rem,3vw,2.45rem)] font-bold leading-[1.32] tracking-[-0.02em] text-white">
                &ldquo;{STORE_INFO.ceoIntro}&rdquo;
              </blockquote>
              <div className="mt-8 flex items-center gap-4 border-t border-white/15 pt-6">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-accent-500/50 bg-primary-800 font-display text-sm font-extrabold tracking-[0.06em] text-accent-200">
                  HM
                </span>
                <div>
                  <p className="font-display text-base font-bold text-white">
                    Founder &amp; CEO
                  </p>
                  <p className="text-xs text-white/72">
                    {STORE_INFO.name} · {STORE_INFO.category}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Visit Our Warehouse + Actions */}
      <section className="bg-gray-100 py-16 md:py-20">
        <div className="site-container grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-12">
          <div>
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-accent-800">
              <MapPin className="size-4 shrink-0" strokeWidth={1.8} />
              <span>Visit Our Warehouse</span>
            </p>
            <h2 className="display-heading mt-3 text-[clamp(1.9rem,3.6vw,3rem)] text-primary-500">
              {STORE_INFO.warehouseTagline}.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-gray-700 sm:text-base">
              {STORE_INFO.address}
            </p>
            <p className="mt-1.5 text-xs font-medium text-gray-600">
              Open {STORE_INFO.hours}
            </p>
          </div>

          <div className="flex flex-wrap gap-3 lg:justify-end">
            <a
              href={STORE_INFO.mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="press-scale inline-flex min-h-12 items-center gap-2 rounded-xl bg-primary-500 px-6 text-xs font-bold uppercase tracking-[0.14em] text-white transition-colors hover:bg-primary-900"
            >
              <span>Get Directions</span>
              <ArrowUpRight className="size-4" />
            </a>
            <Link
              href="/contact"
              className="press-scale inline-flex min-h-12 items-center gap-2 rounded-xl border border-primary-500 bg-white px-6 text-xs font-bold uppercase tracking-[0.14em] text-primary-500 transition-colors hover:bg-primary-500 hover:text-white"
            >
              <span>Contact Our Team</span>
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
