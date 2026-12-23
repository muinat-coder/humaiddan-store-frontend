import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { formatNaira } from "@/lib/format";
import { Button } from "@/components/ui/button";

export default async function OrderConfirmationPage({ searchParams }) {
  const params = await searchParams;
  const orderId = params?.order || "HMD-2026-DEMO";
  const total = Number(params?.total) || 0;

  return (
    <div className="site-container py-20">
      <div className="mx-auto max-w-xl border border-gray-300 bg-gray-100 p-10 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-500 text-accent-300">
          <CheckCircle2 className="h-7 w-7" />
        </span>
        <h1 className="display-heading mt-6 text-3xl text-primary-500">
          ORDER <span className="display-italic text-accent-800">CONFIRMED.</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          Thank you for testing the Humaiddan Stores simulated checkout. No real payment was processed.
        </p>
        <div className="mt-6 border border-gray-300 bg-white p-5 text-sm tabular-nums">
          <p className="text-gray-600">Order Reference</p>
          <p className="mt-1 font-display text-xl font-extrabold text-primary-500">{orderId}</p>
          {total > 0 && (
            <p className="mt-2 font-semibold text-gray-900">Total: {formatNaira(total)}</p>
          )}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/home">Back to Home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/admin/orders">View in Admin</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
