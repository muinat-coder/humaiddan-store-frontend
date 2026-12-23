import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function AdminPageHeader({ title, description, actions }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-primary-500">
          {title}
        </h1>
        {description && <p className="mt-1 text-sm text-gray-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function KpiCard({ label, value, hint, className = "" }) {
  return (
    <div className={cn("rounded-xl border border-gray-300 bg-white p-5", className)}>
      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-gray-600">
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-extrabold text-primary-500 tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-gray-600">{hint}</p>}
    </div>
  );
}

export function StatusBadge({ status }) {
  const s = String(status || "").toLowerCase();
  const variant =
    ["active", "paid", "delivered", "approved", "confirmed", "published", "in stock"].includes(s)
      ? "success"
      : ["pending", "processing", "shipped", "scheduled", "low stock", "pending review"].includes(s)
        ? "warning"
        : ["cancelled", "rejected", "refunded", "out of stock", "expired", "archived"].includes(s)
          ? "error"
          : "neutral";
  return <Badge variant={variant}>{status}</Badge>;
}
