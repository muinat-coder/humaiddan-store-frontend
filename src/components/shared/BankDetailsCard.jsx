import { BadgeCheck, Landmark, ShieldAlert } from "lucide-react";
import { CopyButton } from "@/components/shared/CopyButton";
import { STORE_INFO } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function BankDetailsCard({ id = "bank", className }) {
  const { bankName, accountName, accountNumber } = STORE_INFO.bankAccount;

  return (
    <div
      id={id}
      className={cn(
        "flex scroll-mt-24 flex-col justify-between rounded-2xl border border-white/14 bg-primary-900 p-5 text-white shadow-sm sm:p-8 lg:p-10",
        className,
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="inline-flex size-9 items-center justify-center rounded-full border border-white/14 bg-white/[0.06] text-accent-300">
            <Landmark aria-hidden="true" className="size-4" strokeWidth={1.65} />
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-500/15 px-3 py-1 text-[10.5px] font-semibold tracking-[0.04em] text-success-200 ring-1 ring-success-400/25">
            <BadgeCheck aria-hidden="true" className="size-3.5" strokeWidth={2} />
            <span>Official Account</span>
          </span>
        </div>

        <h3 className="mt-5 font-display text-xl font-bold tracking-[-0.015em] text-white sm:text-2xl">
          Bank Account Details
        </h3>

        <dl className="mt-6 divide-y divide-white/10 border-y border-white/10">
          <div className="py-4">
            <dt className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/48">
              Bank Name
            </dt>
            <dd className="mt-1 text-base font-medium text-white/90">
              {bankName}
            </dd>
          </div>

          <div className="py-4">
            <dt className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/48">
              Account Name
            </dt>
            <dd className="mt-1 text-base font-medium text-white/90">
              {accountName}
            </dd>
          </div>

          <div className="py-5">
            <dt className="text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/48">
              Account Number
            </dt>
            <dd className="mt-2 flex flex-wrap items-center justify-between gap-3">
              <span className="font-display text-[clamp(1.45rem,6.5vw,2.15rem)] font-extrabold leading-none tracking-[0.04em] text-accent-200 tabular-nums">
                {accountNumber}
              </span>
              <CopyButton
                value={accountNumber}
                label="Copy"
                className="min-h-10 shrink-0 px-4"
              />
            </dd>
          </div>
        </dl>
      </div>

      <p className="mt-6 flex items-start gap-2.5 text-xs leading-relaxed text-white/70 sm:text-[13px]">
        <ShieldAlert
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-accent-300"
          strokeWidth={1.75}
        />
        <span>
          Only payments made to this account number are verified. Any other
          account number is invalid.
        </span>
      </p>
    </div>
  );
}
