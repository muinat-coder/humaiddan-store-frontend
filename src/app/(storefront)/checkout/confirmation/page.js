import Link from "next/link";
import {
  ArrowRight,
  Check,
  ClipboardCheck,
  Landmark,
  PackageCheck,
} from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { formatNaira } from "@/lib/format";
import { CopyButton } from "@/components/shared/CopyButton";
import { PurchaseTracker } from "@/components/shared/PurchaseTracker";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";

export const metadata = {
  title: "Order Confirmed | Humaiddan Stores",
  description: "Your Humaiddan Stores order confirmation and next steps.",
};

const NEXT_STEPS = [
  {
    num: "01",
    icon: ClipboardCheck,
    title: "Order review",
    desc: "We verify your selected products, quantities, and delivery details.",
  },
  {
    num: "02",
    icon: Landmark,
    title: "Payment verification",
    desc: "Once your transfer is confirmed, we mark your order ready to pack.",
  },
  {
    num: "03",
    icon: PackageCheck,
    title: "Pickup or dispatch",
    desc: "We confirm rider or park fees upfront and send your waybill details.",
  },
];

export default async function OrderConfirmationPage({ searchParams }) {
  const params = await searchParams;
  const orderId = params?.order || "HMD-2026-0001";
  const total = Number(params?.total) || 0;

  const whatsappText = encodeURIComponent(
    `Hello ${STORE_INFO.name}, I just placed an order.\n- Order Reference: ${orderId}${total > 0 ? `\n- Order Total: ${formatNaira(total)}` : ""}\nPlease confirm receipt and next steps for delivery.`,
  );
  const whatsappHref = `${STORE_INFO.whatsapp}?text=${whatsappText}`;

  return (
    <div className="bg-[#F7F6F3] py-10 sm:py-16 lg:py-24">
      <PurchaseTracker orderId={orderId} total={total} />
      <div className="site-container">
        <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-[0_24px_60px_-32px_rgba(18,42,107,0.22)]">
          {/* Deep Royal Navy Header Band */}
          <div className="relative overflow-hidden bg-primary-950 px-6 py-10 text-center text-white sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.06]"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, #e3b956 1px, transparent 0)",
                backgroundSize: "28px 28px",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-0 size-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-500/[0.12] blur-3xl"
            />

            <div className="relative z-10">
              <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-success-500/20 text-success-300 ring-1 ring-success-400/35">
                <Check aria-hidden="true" className="size-7" strokeWidth={2.25} />
              </span>

              <p className="mt-5 inline-flex items-center gap-2.5 text-[10.5px] font-bold uppercase tracking-[0.22em] text-accent-300">
                <span aria-hidden="true" className="h-px w-5 bg-accent-400/70" />
                <span>Order Confirmed</span>
                <span aria-hidden="true" className="h-px w-5 bg-accent-400/70" />
              </p>

              <h1 className="display-heading mt-3 text-[clamp(1.65rem,4.5vw,2.45rem)] leading-[1.14] text-white">
                THANK YOU FOR{" "}
                <span className="display-italic text-accent-300">
                  YOUR ORDER.
                </span>
              </h1>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/76">
                We have received your order details and our Lagos team will
                confirm payment and dispatch shortly.
              </p>
            </div>
          </div>

          {/* Receipt Body */}
          <div className="p-6 sm:p-10">
            {/* Reference & Summary Ticket */}
            <div className="rounded-xl border border-gray-200/90 bg-[#FAF9F7] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-gray-500">
                    Order Reference
                  </p>
                  <p className="mt-1 wrap-anywhere font-display text-xl font-extrabold tracking-[0.02em] text-primary-950 tabular-nums sm:text-2xl">
                    {orderId}
                  </p>
                </div>
                <CopyButton
                  value={orderId}
                  label="Copy"
                  variant="light"
                  className="min-h-10 shrink-0 px-4"
                />
              </div>

              <dl className="mt-5 space-y-2.5 border-t border-gray-200 pt-4 text-sm tabular-nums">
                {total > 0 && (
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="text-gray-600">Order total</dt>
                    <dd className="font-display text-lg font-extrabold text-primary-500">
                      {formatNaira(total)}
                    </dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-gray-600">Status</dt>
                  <dd className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-2.5 py-0.5 text-xs font-semibold text-accent-900 ring-1 ring-accent-200">
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-accent-500"
                    />
                    <span>Awaiting confirmation</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-gray-600">Delivery</dt>
                  <dd className="font-medium text-primary-950">
                    Confirmed before dispatch
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-gray-600">Fulfilled by</dt>
                  <dd className="font-medium text-primary-950">
                    {STORE_INFO.name}, Lagos
                  </dd>
                </div>
              </dl>
            </div>

            {/* What Happens Next */}
            <div className="mt-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-800">
                What Happens Next
              </p>
              <ol className="mt-4 grid gap-3 sm:grid-cols-3 sm:gap-4">
                {NEXT_STEPS.map(({ num, icon: Icon, title, desc }) => (
                  <li
                    key={title}
                    className="rounded-xl border border-gray-200/80 bg-white p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex size-8 items-center justify-center rounded-lg bg-primary-50 text-primary-500">
                        <Icon
                          aria-hidden="true"
                          className="size-4"
                          strokeWidth={1.65}
                        />
                      </span>
                      <span className="font-display text-[11px] font-bold text-gray-400 tabular-nums">
                        {num}
                      </span>
                    </div>
                    <p className="mt-3 font-display text-sm font-bold text-primary-950">
                      {title}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-gray-600">
                      {desc}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Customer Actions */}
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noreferrer"
                className="press-scale inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-primary-500 px-6 text-xs font-bold uppercase tracking-[0.12em] text-white transition-colors hover:bg-primary-900"
              >
                <WhatsAppIcon className="size-4 shrink-0" />
                <span>Confirm on WhatsApp</span>
              </a>
              <Link
                href="/shop"
                className="press-scale inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-6 text-xs font-bold uppercase tracking-[0.12em] text-primary-950 transition-colors hover:border-primary-500"
              >
                <span>Continue Shopping</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-gray-500">
              <Link
                href="/contact"
                className="font-medium underline underline-offset-4 transition-colors hover:text-primary-500"
              >
                Need Help?
              </Link>
              <span aria-hidden="true" className="text-gray-300">
                ·
              </span>
              <Link
                href="/shipping"
                className="font-medium underline underline-offset-4 transition-colors hover:text-primary-500"
              >
                Shipping Guide
              </Link>
            </div>
          </div>

          {/* Quiet Official Payment Footer Strip */}
          <div className="border-t border-gray-200/80 bg-[#FAF9F7] px-6 py-4 text-center text-xs text-gray-600 sm:px-10">
            Official account:{" "}
            <strong className="font-semibold text-primary-950">
              {STORE_INFO.bankAccount.bankName} ·{" "}
              {STORE_INFO.bankAccount.accountName} ·{" "}
              <span className="tabular-nums">
                {STORE_INFO.bankAccount.accountNumber}
              </span>
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
}
