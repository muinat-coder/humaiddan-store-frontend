import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { wholesaleTiers } from "@/mocks/wholesale";
import { catalogService } from "@/services";
import { formatNaira } from "@/lib/format";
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
          className="object-cover object-right opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950 via-primary-900/85 to-primary-950/30" />
        <div className="site-container relative z-10 max-w-3xl">
          <h1 className="display-heading text-[clamp(2.6rem,5.4vw,4.8rem)]">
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
            <Button asChild variant="accent" size="lg">
              <Link href="/wholesale/apply">
                <span>Apply for Wholesale</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outlineLight" size="lg">
              <Link href="/account/wholesale">Open Trade Dashboard</Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="bg-gray-100 py-20">
        <div className="site-container">
          <h2 className="display-heading text-3xl text-primary-500 sm:text-4xl">
            TRADE <span className="display-italic text-accent-800">TIERS.</span>
          </h2>
          <p className="mt-3 text-sm text-gray-600">
            Illustrative sample tiers. Final pricing is controlled after account approval.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {wholesaleTiers.map((tier) => (
              <div key={tier.id} className="border border-gray-300 bg-white p-8">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-accent-800">
                  {tier.discount}
                </p>
                <h3 className="mt-2 font-display text-2xl font-extrabold text-primary-500">
                  {tier.name}
                </h3>
                <p className="mt-2 text-sm text-gray-600">
                  Minimum monthly target: <strong className="text-gray-900">{tier.minMonthly}</strong> · MOQ: <strong className="text-gray-900">{tier.moqRule}</strong>
                </p>
                <ul className="mt-6 space-y-3 border-t border-gray-300 pt-6 text-sm text-gray-900">
                  {tier.benefits.map((b) => (
                    <li key={b} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary-500" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-20">
        <div className="site-container">
          <h2 className="display-heading text-3xl text-primary-500 sm:text-4xl">
            SAMPLE BULK <span className="display-italic text-accent-800">CATALOG.</span>
          </h2>
          <div className="mt-8 overflow-x-auto border border-gray-300">
            <table className="w-full min-w-[680px] text-left text-sm tabular-nums">
              <thead className="border-b border-gray-300 bg-gray-100 text-[11px] uppercase tracking-[0.12em] text-gray-600">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">MOQ</th>
                  <th className="px-5 py-3.5">Retail Price</th>
                  <th className="px-5 py-3.5">Wholesale Unit</th>
                  <th className="px-5 py-3.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-300">
                {bulkProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-100/60">
                    <td className="px-5 py-4 font-semibold text-primary-500">{p.name}</td>
                    <td className="px-5 py-4 text-gray-600">{p.categoryName}</td>
                    <td className="px-5 py-4">{p.moq} pcs</td>
                    <td className="px-5 py-4 text-gray-600 line-through">{formatNaira(p.retailPrice)}</td>
                    <td className="px-5 py-4 font-bold text-primary-500">{formatNaira(p.wholesalePrice)}</td>
                    <td className="px-5 py-4 text-right">
                      <Link href={`/products/${p.slug}`} className="text-xs font-bold uppercase tracking-[0.1em] text-accent-800 hover:text-primary-500">
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
