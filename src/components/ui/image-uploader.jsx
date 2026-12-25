"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatFileSize } from "@/components/ui/file-uploader";
import { compressImageFile } from "@/lib/compress-image";

export function ImageUploader({
  id,
  label,
  hint,
  required = false,
  maxSizeMB = 5,
  value,
  onChange,
  onDelete,
  onCancel,
  onRetry,
  uploadState,
  error,
  disabled = false,
  compress = true,
  aspectClass = "aspect-[4/3]",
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

  async function processImage(file) {
    if (!file) return;
    setLocalError("");

    if (!file.type.startsWith("image/")) {
      setLocalError("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      setLocalError(`Image exceeds the ${maxSizeMB} MB limit.`);
      return;
    }

    const processed = compress ? await compressImageFile(file) : file;

    if (value?.previewUrl && value.previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(value.previewUrl);
    }
    onChange?.({
      file: processed,
      name: processed.name,
      size: processed.size,
      previewUrl: URL.createObjectURL(processed),
    });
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
        accept="image/png,image/jpeg,image/webp"
        disabled={disabled}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          processImage(picked);
        }}
        className="sr-only"
      />

      {value?.previewUrl ? (
        <div
          className={cn(
            "group relative overflow-hidden rounded-2xl border bg-gray-100",
            isUploaded
              ? "border-emerald-300"
              : isFailed
                ? "border-rose-300"
                : "border-gray-200",
            aspectClass
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value.previewUrl}
            alt={value.name || "Uploaded preview"}
            className="h-full w-full object-cover"
          />

          {/* Top status badge */}
          {isUploaded && (
            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2.5 py-1 text-[10.5px] font-semibold text-white shadow-xs">
              <CheckCircle2 className="size-3" aria-hidden="true" />
              <span>Uploaded</span>
            </span>
          )}
          {isFailed && (
            <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-rose-600/95 px-2.5 py-1 text-[10.5px] font-semibold text-white shadow-xs">
              <AlertCircle className="size-3" aria-hidden="true" />
              <span>{status === "cancelled" ? "Cancelled" : "Failed"}</span>
            </span>
          )}

          {/* Upload progress overlay */}
          {isUploading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#0D1A3D]/65 px-4 text-white backdrop-blur-[2px]">
              <p className="text-xs font-semibold tabular-nums">
                {progress >= 100 ? "Processing..." : `Uploading ${progress}%`}
              </p>
              <div className="h-1.5 w-full max-w-[180px] overflow-hidden rounded-full bg-white/25">
                <div
                  role="progressbar"
                  aria-label="Image upload progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress >= 100 ? undefined : progress}
                  className={cn(
                    "h-full rounded-full bg-[#EAD08B] transition-all duration-150",
                    progress >= 100 && "w-full animate-pulse"
                  )}
                  style={progress >= 100 ? undefined : { width: `${progress}%` }}
                />
              </div>
              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-rose-600 shadow-sm hover:bg-white"
                >
                  <X className="size-3" aria-hidden="true" />
                  <span>Stop upload</span>
                </button>
              )}
            </div>
          )}

          {!isUploading && (
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-primary-950/85 via-primary-950/45 to-transparent p-3 text-white">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold">{value.name}</p>
                <p className="text-[10.5px] text-white/75 tabular-nums">
                  {formatFileSize(value.uploadedBytes || value.size)}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {isFailed && onRetry && (
                  <button
                    type="button"
                    onClick={onRetry}
                    aria-label="Retry upload"
                    className="press-scale flex size-8 cursor-pointer items-center justify-center rounded-lg bg-white/95 text-[#0D1A3D] shadow-sm"
                  >
                    <RotateCcw className="size-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  aria-label="Replace image"
                  className="press-scale flex size-8 cursor-pointer items-center justify-center rounded-lg bg-white/95 text-primary-500 shadow-sm"
                >
                  <RefreshCw className="size-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  aria-label="Remove image"
                  className="press-scale flex size-8 cursor-pointer items-center justify-center rounded-lg bg-white/95 text-secondary-500 shadow-sm"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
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
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!disabled) processImage(event.dataTransfer.files?.[0]);
          }}
          className={cn(
            "group flex w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-all",
            aspectClass,
            dragging
              ? "border-primary-500 bg-primary-50/70"
              : "border-gray-300 bg-gray-50/60 hover:border-primary-400 hover:bg-primary-50/30",
            displayError && "border-error-400 bg-error-50/30",
            disabled && "cursor-not-allowed opacity-55"
          )}
        >
          <span className="flex size-11 items-center justify-center rounded-2xl bg-white text-primary-500 shadow-xs ring-1 ring-gray-200 transition-transform duration-200 group-hover:-translate-y-0.5">
            <ImagePlus className="size-5" strokeWidth={1.8} />
          </span>
          <p className="mt-2.5 text-xs font-semibold text-gray-900 sm:text-sm">
            Upload photo
          </p>
          <p className="mt-0.5 text-[11px] text-gray-500">
            JPG, PNG, or WebP up to {maxSizeMB} MB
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
