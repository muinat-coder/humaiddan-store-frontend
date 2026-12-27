import { cn } from "@/lib/utils";

const BADGE_STYLE_MAP = {
  "new arrival": "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
  "best seller": "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]",
  "top pick": "bg-[#0D1A3D] text-[#EAD08B] ring-1 ring-inset ring-[#0D1A3D]",
  "fast moving": "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200",
  "top quality": "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200",
  "back in stock": "bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-200",
  "limited stock": "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  "low stock": "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  "coming soon": "bg-[#0D1A3D] text-[#EAD08B] ring-1 ring-inset ring-[#0D1A3D]",
  "on sale": "bg-secondary-50 text-secondary-700 ring-1 ring-inset ring-secondary-200",
  sale: "bg-secondary-50 text-secondary-700 ring-1 ring-inset ring-secondary-200",
  "kids' pick": "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
  clearance: "bg-slate-900 text-white ring-1 ring-inset ring-slate-900",
  "fast seller": "bg-[#0D1A3D] text-[#EAD08B] ring-1 ring-inset ring-[#0D1A3D]",
};

export function getProductBadgeClass(label) {
  const key = String(label || "").trim().toLowerCase();
  return (
    BADGE_STYLE_MAP[key] ||
    "bg-white/95 text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE]"
  );
}

export function ProductBadge({ label, className }) {
  if (!label) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.09em] shadow-[0_1px_3px_rgba(13,26,61,0.12)]",
        getProductBadgeClass(label),
        className
      )}
    >
      {label}
    </span>
  );
}
