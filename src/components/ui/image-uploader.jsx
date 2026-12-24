"use client";

import { useRef, useState } from "react";
import { AlertCircle, ImagePlus, RefreshCw, Trash2 } from "lucide-react";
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
  error,
  disabled = false,
  compress = true,
  aspectClass = "aspect-[4/3]",
  className,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState("");
  const displayError = error || localError;

  async function processImage(file) {
    if (!file) return;
    setLocalError("");

    if (!file.type.startsWith("image/")) {
      setLocalError("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      setLocalError(`Image exceeds ${maxSizeMB} MB limit.`);
      return;
    }

    const processed = compress ? await compressImageFile(file) : file;

    if (value?.previewUrl) URL.revokeObjectURL(value.previewUrl);
    onChange?.({
      file: processed,
      name: processed.name,
      size: processed.size,
      previewUrl: URL.createObjectURL(processed),
    });
  }

  function handleClear() {
    if (value?.previewUrl) URL.revokeObjectURL(value.previewUrl);
    if (inputRef.current) inputRef.current.value = "";
    setLocalError("");
    onChange?.(null);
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
        onChange={(event) => processImage(event.target.files?.[0])}
        className="sr-only"
      />

      {value?.previewUrl ? (
        <div
          className={cn(
            "group relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-100",
            aspectClass,
          )}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={value.previewUrl}
            alt={value.name || "Uploaded preview"}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-primary-950/85 via-primary-950/45 to-transparent p-3 text-white">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{value.name}</p>
              <p className="text-[10.5px] text-white/75 tabular-nums">
                {formatFileSize(value.size)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                aria-label="Replace image"
                className="press-scale flex size-8 items-center justify-center rounded-lg bg-white/95 text-primary-500 shadow-sm cursor-pointer"
              >
                <RefreshCw className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={handleClear}
                aria-label="Remove image"
                className="press-scale flex size-8 items-center justify-center rounded-lg bg-white/95 text-secondary-500 shadow-sm cursor-pointer"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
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
            "group flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-all cursor-pointer",
            aspectClass,
            dragging
              ? "border-primary-500 bg-primary-50/70"
              : "border-gray-300 bg-gray-50/60 hover:border-primary-400 hover:bg-primary-50/30",
            displayError && "border-error-400 bg-error-50/30",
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
