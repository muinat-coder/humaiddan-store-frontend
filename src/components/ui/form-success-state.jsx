"use client";

import { CheckCircle2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function FormSuccessState({
  eyebrow = "Submission Confirmed",
  title = "Thank You!",
  message,
  reference,
  summary,
  actionLabel = "Submit Another Response",
  onAction,
  secondaryAction,
  className,
  children,
}) {
  return (
    <div
      role="region"
      aria-label="Submission confirmation"
      className={cn(
        "fade-up-soft space-y-5 px-4 py-8 text-center sm:px-8 sm:py-12",
        className,
      )}
    >
      <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-success-100 text-success-600 ring-8 ring-success-50">
        <CheckCircle2 className="size-8" strokeWidth={2.2} aria-hidden="true" />
      </div>

      <div className="mx-auto max-w-lg space-y-2">
        {eyebrow && (
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent-800">
            {eyebrow}
          </p>
        )}
        <h3 className="font-display text-2xl font-extrabold tracking-[-0.02em] text-primary-500 sm:text-3xl">
          {title}
        </h3>
        {message && (
          <p className="text-sm leading-relaxed text-gray-600">{message}</p>
        )}
      </div>

      {reference && (
        <div className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-4 py-1.5 text-xs text-primary-500 tabular-nums">
          <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-gray-600">
            Ref ID:
          </span>
          <strong className="font-bold">{reference}</strong>
        </div>
      )}

      {summary && (
        <div className="mx-auto max-w-md space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-4 text-left text-xs sm:p-5 sm:text-sm">
          {summary}
        </div>
      )}

      {children}

      {(onAction || secondaryAction) && (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {onAction && (
            <Button
              type="button"
              variant="outline"
              shape="rounded"
              size="sm"
              onClick={onAction}
              className="press-scale"
            >
              <RotateCcw className="size-3.5" />
              <span>{actionLabel}</span>
            </Button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
