import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { wholesaleTiers } from "@/mocks/wholesale";
import { catalogService } from "@/services";
import { WholesaleBulkOrder } from "@/components/storefront/WholesaleBulkOrder";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Wholesale & Distributors | Humaiddan Stores" };

export default function WholesalePage() {
  const bulkProducts = catalogService.getProductsByCollection("wholesale-collections");

  return (
    <div>
      <section className="relative overflow-hidden bg-primary-900 py-20 text-white md:py-28">
        <Image
          src="/images/hero-campaign.jpg"
          alt="Curated garments on a minimalist studio rail"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_35%] opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950/95 via-primary-900/78 to-primary-950/20" />
        <div className="site-container relative z-10 max-w-3xl">
          <h1 className="display-heading text-[clamp(2.4rem,5.4vw,4.8rem)]">
            WHOLESALE &amp;{" "}
            <span className="display-italic text-accent-300">
              DISTRIBUTORS.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-white/85">
            Partner with Humaiddan Stores for dependable kids&apos;, women&apos;s,
            and men&apos;s fashion supply across Nigeria. Clear tier pricing,
            mixed sizes, and fast dispatch.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="accent" shape="rounded" size="lg">
              <Link href="/wholesale/apply">
                <span>Apply for Wholesale</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outlineLight" shape="rounded" size="lg">
              <Link href="/account/wholesale">Open Trade Dashboard</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="bg-gray-100 py-16 md:py-20">
        <div className="site-container">
          <h2 className="display-heading text-3xl text-primary-500 sm:text-4xl">
            TRADE <span className="display-italic text-accent-800">TIERS.</span>
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            Illustrative sample tiers. Final pricing is controlled after account approval.
          </p>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {wholesaleTiers.map((tier) => (
              <div
                key={tier.id}
                className="flex flex-col rounded-xl border border-gray-300 bg-white p-7 sm:p-8"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-800">
                  {tier.discount}
                </p>
                <h3 className="mt-2 font-display text-2xl font-extrabold text-primary-500">
                  {tier.name}
                </h3>
                <p className="mt-2 text-sm text-gray-600">
                  Minimum monthly target:{" "}
                  <strong className="text-gray-900">{tier.minMonthly}</strong> ·
                  MOQ: <strong className="text-gray-900">{tier.moqRule}</strong>
                </p>
                <ul className="mt-6 flex-1 space-y-3 border-t border-gray-200 pt-6 text-sm text-gray-900">
                  {tier.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 size-4 shrink-0 text-primary-500" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild variant="outline" shape="rounded" className="mt-7 w-fit">
                  <Link href="/wholesale/apply">
                    <span>Apply for {tier.name}</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-16 md:py-20">
        <div className="site-container">
          <div className="flex flex-col justify-between gap-3 border-b border-gray-200 pb-6 sm:flex-row sm:items-end">
            <div>
              <h2 className="display-heading text-3xl text-primary-500 sm:text-4xl">
                ORDER BULK{" "}
                <span className="display-italic text-accent-800">GOODS.</span>
              </h2>
              <p className="mt-2 text-sm text-gray-600">
                Choose pack quantities starting at MOQ and add directly to your bag.
              </p>
            </div>
            <Link
              href="/shop"
              className="text-xs font-bold uppercase tracking-[0.12em] text-primary-500 underline underline-offset-4 hover:text-accent-800"
            >
              Browse full catalog
            </Link>
          </div>
          <div className="mt-8">
            <WholesaleBulkOrder products={bulkProducts} />
          </div>
        </div>
      </section>
    </div>
  );
}
