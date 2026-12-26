"use client";

import { Toaster } from "sonner";
import {
  AlertTriangle,
  Check,
  Info,
  Loader2,
  X,
} from "lucide-react";

/**
 * Centered, contextually tinted Humaiddan Stores toast system.
 * Each variant carries its own semantic background, border, icon medallion,
 * action tint, and bottom countdown bar (pauses on hover).
 */
export function AppToaster() {
  return (
    <Toaster
      position="top-center"
      offset={22}
      mobileOffset={{ top: "max(16px, env(safe-area-inset-top))", left: "16px", right: "16px" }}
      gap={10}
      duration={4000}
      closeButton
      icons={{
        success: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white shadow-[0_4px_12px_-4px_rgba(5,150,105,0.55)]">
            <Check className="size-3.5" strokeWidth={2.75} aria-hidden="true" />
          </span>
        ),
        error: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white shadow-[0_4px_12px_-4px_rgba(225,29,72,0.55)]">
            <X className="size-3.5" strokeWidth={2.75} aria-hidden="true" />
          </span>
        ),
        warning: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-amber-500 text-white shadow-[0_4px_12px_-4px_rgba(217,119,6,0.55)]">
            <AlertTriangle className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
          </span>
        ),
        info: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-600 text-white shadow-[0_4px_12px_-4px_rgba(2,132,199,0.55)]">
            <Info className="size-3.5" strokeWidth={2.4} aria-hidden="true" />
          </span>
        ),
        loading: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-500/12 text-primary-600 ring-1 ring-inset ring-primary-500/20">
            <Loader2 className="size-3.5 animate-spin" strokeWidth={2.4} aria-hidden="true" />
          </span>
        ),
        close: <X className="size-3.5" strokeWidth={2.2} aria-hidden="true" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: "hmd-toast",
          success: "hmd-toast-success",
          error: "hmd-toast-error",
          warning: "hmd-toast-warning",
          info: "hmd-toast-info",
          loading: "hmd-toast-loading",
          content: "hmd-toast-content",
          title: "hmd-toast-title",
          description: "hmd-toast-description",
          icon: "hmd-toast-icon",
          closeButton: "hmd-toast-close",
          actionButton: "hmd-toast-action",
          cancelButton: "hmd-toast-cancel",
        },
      }}
    />
  );
}
