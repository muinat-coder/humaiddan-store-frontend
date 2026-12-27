"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANT_CONFIGS = {
  error: {
    container: "border-error-200 bg-error-50 text-error-900",
    iconWrap: "bg-error-100 text-error-700",
    icon: AlertCircle,
    closeColor: "text-error-700 hover:bg-error-100 hover:text-error-900",
  },
  success: {
    container: "border-success-200 bg-success-50 text-success-900",
    iconWrap: "bg-success-100 text-success-700",
    icon: CheckCircle2,
    closeColor: "text-success-700 hover:bg-success-100 hover:text-success-900",
  },
  warning: {
    container: "border-warning-200 bg-warning-50 text-warning-900",
    iconWrap: "bg-warning-100 text-warning-700",
    icon: AlertTriangle,
    closeColor: "text-warning-700 hover:bg-warning-100 hover:text-warning-900",
  },
  info: {
    container: "border-sky-200 bg-sky-50 text-sky-950",
    iconWrap: "bg-sky-100 text-sky-700",
    icon: Info,
    closeColor: "text-sky-700 hover:bg-sky-100 hover:text-sky-950",
  },
  brand: {
    container: "border-[#D5E0F0] bg-[#F3F6FB] text-[#0D1A3D]",
    iconWrap: "bg-[#0D1A3D]/10 text-[#0D1A3D]",
    icon: Info,
    closeColor: "text-[#0D1A3D]/70 hover:bg-[#0D1A3D]/10 hover:text-[#0D1A3D]",
  },
};

export function FormAlert({
  variant = "error",
  title,
  message,
  children,
  onClose,
  className,
}) {
  const config = VARIANT_CONFIGS[variant] || VARIANT_CONFIGS.error;
  const Icon = config.icon;
  const content = message || children;

  if (!content && !title) return null;

  return (
    <div
      role="alert"
      className={cn(
        "fade-up-soft relative flex items-start gap-3 rounded-xl border px-3.5 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] sm:px-4 sm:py-3.5",
        config.container,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full",
          config.iconWrap,
        )}
      >
        <Icon className="size-3.5" strokeWidth={2.25} />
      </span>
      <div className="min-w-0 flex-1 pr-1">
        {title && (
          <p className="font-display text-xs font-semibold leading-snug tracking-[-0.01em] sm:text-[13px]">
            {title}
          </p>
        )}
        <div
          className={cn(
            "text-xs leading-relaxed sm:text-[13px]",
            title ? "mt-0.5 opacity-90" : "pt-0.5 font-medium",
          )}
        >
          {content}
        </div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss alert"
          className={cn(
            "-mr-1 -mt-0.5 shrink-0 rounded-lg p-1 transition-colors cursor-pointer",
            config.closeColor,
          )}
        >
          <X className="size-3.5" />
        </button>
      )}
    </div>
  );
}
