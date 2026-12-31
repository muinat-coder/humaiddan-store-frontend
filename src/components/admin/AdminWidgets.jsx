import { cn } from "@/lib/utils";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export function AdminPageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-[1.75rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-1 text-[13.5px] leading-relaxed text-gray-500">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const KPI_TONES = {
  navy: "bg-[#EEF2FB] text-[#22417E] ring-1 ring-inset ring-[#D8E2F5]",
  gold: "bg-[#FEF8EA] text-[#9A7218] ring-1 ring-inset ring-[#E9D5A1]",
  emerald: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/15",
  sky: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/15",
  rose: "bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-500/15",
  amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-500/20",
  indigo: "bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-500/15",
  slate: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-300/60",
};

export function KpiValueSkeleton({ className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block h-6 w-16 animate-pulse rounded-lg bg-[#E6ECF4] align-middle sm:h-7 sm:w-20",
        className
      )}
    />
  );
}

export function KpiHintSkeleton({ className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-block h-3.5 w-24 animate-pulse rounded bg-[#EFF3F8] align-middle",
        className
      )}
    />
  );
}

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "navy",
  iconBox,
  loading = false,
  className = "",
}) {
  const resolvedIconBox = iconBox || KPI_TONES[tone] || KPI_TONES.navy;
  return (
    <div
      data-kpi-card
      className={cn(
        "min-w-0 rounded-2xl border border-[#E3EAF4] bg-white p-3.5 shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-colors sm:p-5",
        className
      )}
    >
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <span className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
          {label}
        </span>
        {Icon && (
          <span
            className={cn(
              "flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-9",
              resolvedIconBox
            )}
          >
            <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="mt-2.5 truncate font-display text-[1.3rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem] sm:tracking-[-0.028em]">
        {loading ? <KpiValueSkeleton className="w-20 sm:w-24" /> : value}
      </div>
      {hint !== undefined && hint !== null && hint !== "" && (
        <div className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:whitespace-normal sm:text-xs">
          {loading ? <KpiHintSkeleton className="sm:w-28" /> : hint}
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || "").toLowerCase();
  const variant =
    ["active", "paid", "verified", "delivered", "approved", "confirmed", "published", "in stock", "replied"].includes(s)
      ? "success"
      : ["order placed", "pending", "packing", "processing", "in progress", "shipped", "dispatched", "scheduled", "low stock", "limited stock", "pending review", "awaiting verification", "new"].includes(s)
        ? "warning"
        : ["cancelled", "rejected", "refunded", "out of stock", "expired", "archived"].includes(s)
          ? "error"
          : "neutral";
  return <Badge variant={variant}>{status}</Badge>;
}

const MOQ_BADGE_STYLES = {
  standard: "bg-rose-50 text-rose-700 ring-rose-200",
  distributor: "bg-amber-50 text-amber-800 ring-amber-200",
  premium: "bg-sky-50 text-sky-800 ring-sky-200",
};

export function MoqMismatchBadge({ mismatch }) {
  if (!mismatch?.hasMismatch) return null;
  const tone = MOQ_BADGE_STYLES[mismatch.severity] || MOQ_BADGE_STYLES.distributor;
  return (
    <span
      title={mismatch.message}
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-1.5 py-[2px] text-[9px] font-semibold leading-none ring-1 ring-inset ${tone}`}
    >
      <AlertTriangle className="size-2.5 shrink-0" aria-hidden="true" />
      <span>{mismatch.shortLabel || "Below minimum"}</span>
    </span>
  );
}
