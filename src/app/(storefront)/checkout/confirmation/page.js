import Link from "next/link";
import { CheckCircle2, ClipboardList, Landmark, PackageCheck } from "lucide-react";
import { formatNaira } from "@/lib/format";
import { CopyButton } from "@/components/shared/CopyButton";
import { Button } from "@/components/ui/button";

const NEXT_STEPS = [
  {
    icon: ClipboardList,
    title: "Order review",
    desc: "We check the items and contact details you provided.",
  },
  {
    icon: Landmark,
    title: "Payment check",
    desc: "For live orders, we confirm your bank transfer before fulfilment.",
  },
  {
    icon: PackageCheck,
    title: "Pickup or delivery",
    desc: "We prepare your order for the option you selected.",
  },
];

export default async function OrderConfirmationPage({ searchParams }) {
  const params = await searchParams;
  const orderId = params?.order || "HMD-2026-DEMO";
  const total = Number(params?.total) || 0;

  return (
    <div className="bg-gray-100 py-8 md:py-16">
      <div className="site-container">
        <div className="mx-auto max-w-2xl rounded-xl border border-gray-300 bg-white p-5 text-center sm:p-10">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-success-50 text-success-700">
            <CheckCircle2 aria-hidden="true" className="size-6" strokeWidth={1.5} />
          </span>
          <h1 className="mt-4 font-display text-[clamp(1.75rem,4vw,2.5rem)] leading-tight font-semibold tracking-[-0.025em] text-primary-950">
            Demo order received
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-gray-600">
            Your order has been recorded for testing. No payment was processed.
          </p>

          <div className="mt-6 rounded-lg border border-gray-300 bg-gray-50 p-4 text-sm tabular-nums">
            <p className="text-xs font-medium text-gray-600">
              Order reference
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
              <p className="font-display text-lg font-semibold text-primary-900 wrap-anywhere sm:text-xl">
                {orderId}
              </p>
              <CopyButton value={orderId} label="Copy reference" variant="light" className="min-h-11 tracking-normal normal-case" />
            </div>
            {total > 0 && (
              <p className="mt-2 text-sm font-semibold text-gray-900">
                Order total: {formatNaira(total)}
              </p>
            )}
          </div>

          <h2 className="mt-6 border-t border-gray-300 pt-5 text-left text-sm font-semibold text-primary-950">
            What happens after a live order
          </h2>
          <div className="mt-3 grid gap-3 text-left sm:grid-cols-3">
            {NEXT_STEPS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1 rounded-lg bg-gray-50 p-3 sm:block">
                <Icon aria-hidden="true" className="size-4 text-primary-500 sm:mb-2" strokeWidth={1.5} />
                <p className="text-sm font-semibold text-primary-900">
                  {title}
                </p>
                <p className="col-start-2 text-xs leading-relaxed text-gray-600 sm:mt-1">{desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid justify-center gap-2 sm:flex">
            <Button asChild shape="rounded" className="text-sm tracking-normal normal-case">
              <Link href="/shop">Continue shopping</Link>
            </Button>
            <Button asChild variant="outline" shape="rounded" className="text-sm tracking-normal normal-case">
              <Link href="/admin/orders">View in admin</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
