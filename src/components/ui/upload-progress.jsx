import { X } from "lucide-react";

export function UploadProgress({ label, value = 0, onCancel, cancelLabel = "Cancel" }) {
  const safeVal = Math.max(0, Math.min(100, Number(value) || 0));
  const processing = safeVal >= 100;

  return (
    <div className="space-y-2 rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="truncate font-semibold text-[#0D1A3D]">{label}</span>
        <div className="flex items-center gap-2">
          <span className="text-[#5B6C84] tabular-nums" role="status">
            {processing ? "Processing on server..." : `${safeVal}%`}
          </span>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-rose-600 transition-colors hover:border-rose-200 hover:bg-rose-50"
            >
              <X className="size-3" aria-hidden="true" />
              <span>{cancelLabel}</span>
            </button>
          )}
        </div>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E3EAF4]">
        <div
          role="progressbar"
          aria-label={processing ? `${label}: processing file` : `${label}: upload progress`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={processing ? undefined : safeVal}
          className={`h-full rounded-full bg-[#0D1A3D] transition-all duration-150 ${
            processing ? "w-full animate-pulse opacity-80" : ""
          }`}
          style={processing ? undefined : { width: `${safeVal}%` }}
        />
      </div>
    </div>
  );
}
