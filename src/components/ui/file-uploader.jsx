"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  RefreshCw,
  RotateCcw,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function formatFileSize(bytes = 0) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${(bytes / k ** i).toFixed(i === 0 ? 0 : 1)} ${sizes[i]}`;
}

export function FileUploader({
  id,
  label,
  hint,
  required = false,
  accept = ".pdf,.png,.jpg,.jpeg,.webp",
  maxSizeMB = 5,
  helperText,
  value,
  onChange,
  onDelete,
  onCancel,
  onRetry,
  uploadState,
  error,
  disabled = false,
  className,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState("");
  const displayError = error || localError || uploadState?.error || "";

  const status = uploadState?.status || (value ? "ready" : "idle");
  const progress = Math.max(0, Math.min(100, Number(uploadState?.progress) || 0));
  const isUploading = status === "uploading";
  const isUploaded = status === "uploaded";
  const isFailed = status === "error" || status === "cancelled";

  function processFile(file) {
    if (!file) return;
    setLocalError("");

    const maxBytes = maxSizeMB * 1024 * 1024;
    if (file.size > maxBytes) {
      setLocalError(`File exceeds the ${maxSizeMB} MB limit.`);
      return;
    }

    const previewUrl = file.type.startsWith("image/")
      ? URL.createObjectURL(file)
      : null;

    if (value?.previewUrl && value.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(value.previewUrl);
    }

    onChange?.({
      file,
      name: file.name,
      size: file.size,
      type: file.type,
      previewUrl,
    });
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    processFile(file);
  }

  function handleClear() {
    if (isUploading) {
      onCancel?.();
    }
    if (value?.previewUrl && value.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(value.previewUrl);
    }
    if (inputRef.current) inputRef.current.value = "";
    setLocalError("");
    if (onDelete) {
      onDelete(value);
    } else {
      onChange?.(null);
    }
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      {(label || hint) && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {label && (
            <label htmlFor={id} className="text-xs font-semibold text-gray-700">
              {label}
              {required && (
                <span aria-hidden="true" className="ml-1 font-bold text-secondary-500">
                  *
                </span>
              )}
            </label>
          )}
          {hint && <span className="text-[11px] text-gray-500">{hint}</span>}
        </div>
      )}

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        disabled={disabled}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          processFile(picked);
        }}
        className="sr-only"
      />

      {value ? (
        <div
          className={cn(
            "fade-up-soft space-y-2.5 rounded-xl border p-3.5 transition-colors",
            isUploaded
              ? "border-emerald-200 bg-emerald-50/40"
              : isFailed
                ? "border-rose-200 bg-rose-50/35"
                : "border-gray-200 bg-gray-50"
          )}
        >
          <div className="flex items-center gap-3.5">
            {value.previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={value.previewUrl}
                alt={value.name}
                className="size-12 shrink-0 rounded-lg object-cover ring-1 ring-gray-200"
              />
            ) : (
              <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-primary-500">
                <FileText className="size-5" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-900">
                {value.name}
              </p>
              {isUploading ? (
                <p className="mt-0.5 text-xs font-medium text-[#0D1A3D] tabular-nums">
                  {progress >= 100
                    ? "Processing on server..."
                    : `Uploading... ${progress}%`}
                </p>
              ) : isUploaded ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-emerald-700 tabular-nums">
                  <CheckCircle2 className="size-3.5 shrink-0" />
                  <span>
                    Uploaded · {formatFileSize(value.uploadedBytes || value.size)}
                  </span>
                </p>
              ) : isFailed ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-rose-600">
                  <AlertCircle className="size-3.5 shrink-0" />
                  <span>
                    {status === "cancelled" ? "Upload cancelled" : "Upload failed"}
                  </span>
                </p>
              ) : (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-success-700 tabular-nums">
                  <CheckCircle2 className="size-3.5 shrink-0" />
                  <span>Ready · {formatFileSize(value.size)}</span>
                </p>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {isUploading && onCancel ? (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                >
                  <X className="size-3.5" aria-hidden="true" />
                  <span>Stop</span>
                </button>
              ) : (
                <>
                  {isFailed && onRetry && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={onRetry}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#0D1A3D]/25 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
                    >
                      <RotateCcw className="size-3" aria-hidden="true" />
                      <span>Retry</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => inputRef.current?.click()}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-gray-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-primary-500 transition-colors hover:border-primary-500 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw className="size-3" aria-hidden="true" />
                    <span>Replace</span>
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={disabled}
                onClick={handleClear}
                aria-label="Delete file"
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>

          {isUploading && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#DCE3EE]">
              <div
                role="progressbar"
                aria-label={`${value.name} upload progress`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress >= 100 ? undefined : progress}
                className={cn(
                  "h-full rounded-full bg-[#0D1A3D] transition-all duration-150",
                  progress >= 100 && "w-full animate-pulse opacity-80"
                )}
                style={progress >= 100 ? undefined : { width: `${progress}%` }}
              />
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "group flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-all",
            dragging
              ? "border-primary-500 bg-primary-50/70"
              : "border-gray-300 bg-gray-50/60 hover:border-primary-400 hover:bg-primary-50/30",
            displayError && "border-error-400 bg-error-50/30",
            disabled && "cursor-not-allowed opacity-55"
          )}
        >
          <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-primary-500 shadow-xs ring-1 ring-gray-200 transition-transform duration-200 group-hover:-translate-y-0.5">
            <UploadCloud className="size-5" strokeWidth={1.8} />
          </span>
          <p className="mt-3 text-sm font-semibold text-gray-900">
            Click to upload{" "}
            <span className="font-normal text-gray-600">or drag and drop</span>
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {helperText || `PDF, JPG, PNG, or WebP up to ${maxSizeMB} MB`}
          </p>
        </button>
      )}

      {displayError && (
        <p
          role="alert"
          className="fade-up-soft flex items-center gap-1.5 text-xs font-medium text-error-600"
        >
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{displayError}</span>
        </p>
      )}
    </div>
  );
}
