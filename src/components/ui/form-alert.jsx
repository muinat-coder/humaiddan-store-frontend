"use client";

import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

const VARIANT_CONFIGS = {
  error: {
    container: "border-error-200 bg-error-50 text-error-900",
    icon: AlertCircle,
    iconColor: "text-error-600",
    closeColor: "text-error-600 hover:text-error-900",
  },
  success: {
    container: "border-success-200 bg-success-50 text-success-900",
    icon: CheckCircle2,
    iconColor: "text-success-600",
    closeColor: "text-success-600 hover:text-success-900",
  },
  warning: {
    container: "border-warning-200 bg-warning-50 text-warning-900",
    icon: AlertTriangle,
    iconColor: "text-warning-600",
    closeColor: "text-warning-600 hover:text-warning-900",
  },
  info: {
    container: "border-primary-200 bg-primary-50 text-primary-900",
    icon: Info,
    iconColor: "text-primary-500",
    closeColor: "text-primary-500 hover:text-primary-900",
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
        "fade-up-soft relative flex items-start gap-3 rounded-xl border p-4",
        config.container,
        className,
      )}
    >
      <Icon className={cn("mt-0.5 size-5 shrink-0", config.iconColor)} aria-hidden="true" />
      <div className="min-w-0 flex-1 pr-2">
        {title && (
          <p className="font-display text-xs font-bold tracking-tight sm:text-sm">
            {title}
          </p>
        )}
        <div className="mt-0.5 text-xs leading-relaxed sm:text-[13px]">
          {content}
        </div>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss alert"
          className={cn(
            "-mr-1 -mt-1 shrink-0 rounded-lg p-1 transition-colors cursor-pointer",
            config.closeColor,
          )}
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
