import { Globe, Phone, ShieldCheck, Sparkles, Store } from "lucide-react";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";

export function getOrderSourceMeta(source) {
  const key = String(source || "web").trim().toLowerCase() || "web";
  switch (key) {
    case "whatsapp":
      return {
        key: "whatsapp",
        label: "WhatsApp",
        icon: WhatsAppIcon,
        railClass: "bg-emerald-500",
        borderLeftClass: "border-l-emerald-500",
        accentText: "text-emerald-700",
        iconClass: "text-emerald-600",
        dotClass: "bg-emerald-500",
        pillClass: "bg-emerald-50/90 text-emerald-800 ring-emerald-200/80",
      };
    case "walkin":
      return {
        key: "walkin",
        label: "Walk-in",
        icon: Store,
        railClass: "bg-amber-500",
        borderLeftClass: "border-l-amber-500",
        accentText: "text-amber-800",
        iconClass: "text-amber-600",
        dotClass: "bg-amber-500",
        pillClass: "bg-amber-50/90 text-amber-800 ring-amber-200/80",
      };
    case "phone":
      return {
        key: "phone",
        label: "Phone",
        icon: Phone,
        railClass: "bg-sky-500",
        borderLeftClass: "border-l-sky-500",
        accentText: "text-sky-800",
        iconClass: "text-sky-600",
        dotClass: "bg-sky-500",
        pillClass: "bg-sky-50/90 text-sky-800 ring-sky-200/80",
      };
    case "custom":
      return {
        key: "custom",
        label: "Custom",
        icon: Sparkles,
        railClass: "bg-indigo-500",
        borderLeftClass: "border-l-indigo-500",
        accentText: "text-indigo-700",
        iconClass: "text-indigo-600",
        dotClass: "bg-indigo-500",
        pillClass: "bg-indigo-50/90 text-indigo-800 ring-indigo-200/80",
      };
    case "admin":
      return {
        key: "admin",
        label: "Manual",
        icon: ShieldCheck,
        railClass: "bg-slate-400",
        borderLeftClass: "border-l-slate-400",
        accentText: "text-slate-700",
        iconClass: "text-slate-500",
        dotClass: "bg-slate-500",
        pillClass: "bg-slate-100 text-slate-700 ring-slate-200",
      };
    default:
      return {
        key: "web",
        label: "Website",
        icon: Globe,
        railClass: "bg-transparent",
        borderLeftClass: "border-l-transparent",
        accentText: "text-[#64748B]",
        iconClass: "text-[#94A3B8]",
        dotClass: "bg-[#CBD5E1]",
        pillClass: "bg-[#F4F6FA] text-[#5B6C84] ring-[#E3EAF4]",
      };
  }
}

export function OrderSourceBadge({
  source,
  variant = "pill",
  showWeb = false,
  className = "",
}) {
  const meta = getOrderSourceMeta(source);
  if (meta.key === "web" && !showWeb) return null;
  const Icon = meta.icon;

  if (variant === "inline") {
    return (
      <span
        className={`inline-flex shrink-0 items-center gap-1 text-[11px] font-medium leading-none ${meta.accentText} ${className}`}
        title={`Order channel: ${meta.label}`}
      >
        <Icon className={`size-3 shrink-0 ${meta.iconClass}`} aria-hidden="true" />
        <span>{meta.label}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-none ring-1 ring-inset ${meta.pillClass} ${className}`}
      title={`Order channel: ${meta.label}`}
    >
      <Icon className={`size-2.5 shrink-0 ${meta.iconClass}`} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}
