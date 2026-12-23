import Link from "next/link";
import { CheckCircle2, PackageCheck, ShieldCheck, Truck } from "lucide-react";
import { formatNaira } from "@/lib/format";
import { CopyButton } from "@/components/shared/CopyButton";
import { Button } from "@/components/ui/button";

const NEXT_STEPS = [
  {
    icon: ShieldCheck,
    title: "Order Received",
    desc: "Logged in Admin Orders for review.",
  },
  {
    icon: PackageCheck,
    title: "Quality Checked",
    desc: "Items inspected and neatly packed.",
  },
  {
    icon: Truck,
    title: "Nationwide Dispatch",
    desc: "Sent to your delivery address.",
  },
];

export default async function OrderConfirmationPage({ searchParams }) {
  const params = await searchParams;
  const orderId = params?.order || "HMD-2026-DEMO";
  const total = Number(params?.total) || 0;

  return (
    <div className="bg-gray-50 py-14 md:py-20">
      <div className="site-container">
        <div className="mx-auto max-w-2xl rounded-2xl border border-gray-300 bg-white p-7 text-center sm:p-12">
          <span className="mx-auto flex size-16 items-center justify-center rounded-full bg-success-50 text-success-600">
            <CheckCircle2 className="size-8" />
          </span>
          <h1 className="display-heading mt-6 text-[clamp(2rem,4vw,3rem)] text-primary-500">
            ORDER <span className="display-italic text-accent-800">CONFIRMED.</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-gray-600">
            Thank you for testing the Humaiddan Stores checkout flow. This is a
            Stage 1 simulation and no real payment was processed.
          </p>

          <div className="mt-7 rounded-xl border border-gray-200 bg-gray-50 p-5 text-sm tabular-nums">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-gray-600">
              Order Reference
            </p>
            <div className="mt-2 flex items-center justify-center gap-2">
              <p className="font-display text-xl font-extrabold text-primary-500 sm:text-2xl">
                {orderId}
              </p>
              <CopyButton value={orderId} label="Copy" variant="light" />
            </div>
            {total > 0 && (
              <p className="mt-2 text-sm font-semibold text-gray-900">
                Total: {formatNaira(total)}
              </p>
            )}
          </div>

          <div className="mt-8 grid gap-4 border-t border-gray-200 pt-7 text-left sm:grid-cols-3">
            {NEXT_STEPS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex flex-col items-start gap-2 rounded-lg bg-gray-50 p-4">
                <Icon className="size-4.5 text-primary-500" strokeWidth={1.75} />
                <p className="text-xs font-bold uppercase tracking-[0.08em] text-primary-500">
                  {title}
                </p>
                <p className="text-xs leading-relaxed text-gray-600">{desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild shape="rounded" size="lg">
              <Link href="/shop">Continue Shopping</Link>
            </Button>
            <Button asChild variant="outline" shape="rounded" size="lg">
              <Link href="/admin/orders">View in Admin</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
