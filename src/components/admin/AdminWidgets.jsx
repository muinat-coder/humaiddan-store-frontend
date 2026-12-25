import { cn } from "@/lib/utils";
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

export function KpiCard({ label, value, hint, icon: Icon, iconBox = "bg-[#EEF1F7] text-[#0D1A3D]", className = "" }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-6",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-medium tracking-[0.02em] text-gray-500">
          {label}
        </p>
        {Icon && (
          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", iconBox)}>
            <Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="mt-3 font-display text-[1.65rem] font-semibold leading-none tracking-[-0.03em] text-[#0D1A3D] tabular-nums sm:text-[1.8rem]">
        {value}
      </p>
      {hint && <p className="mt-2 text-xs text-gray-500">{hint}</p>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || "").toLowerCase();
  const variant =
    ["active", "paid", "verified", "delivered", "approved", "confirmed", "published", "in stock"].includes(s)
      ? "success"
      : ["order placed", "pending", "packing", "processing", "shipped", "dispatched", "scheduled", "low stock", "pending review", "awaiting verification"].includes(s)
        ? "warning"
        : ["cancelled", "rejected", "refunded", "out of stock", "expired", "archived"].includes(s)
          ? "error"
          : "neutral";
  return <Badge variant={variant}>{status}</Badge>;
}
