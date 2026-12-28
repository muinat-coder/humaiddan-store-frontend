"use client";

import { useRef, useState } from "react";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GripVertical,
  ImagePlus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import {
  UPLOAD_LIMITS_MB,
  isAbortError,
  uploadCatalogImageToCloudinary,
} from "@/lib/upload-client";
import { useSessionStore } from "@/store/useSessionStore";

const MAX_PHOTOS = 12;
const MAX_PRODUCT_BYTES = UPLOAD_LIMITS_MB.product * 1024 * 1024; // 3 MB

export function createGalleryItemFromExisting(url, publicId = "", idx = 0) {
  return {
    id: `existing-${idx}-${url.slice(-16)}`,
    url,
    publicId: publicId || "",
    uploadId: "",
    file: null,
    isNew: false,
    uploadStatus: "uploaded",
    progress: 100,
    error: "",
  };
}

export function createGalleryItemFromFile(file, idx = 0) {
  return {
    id: `new-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
    url: URL.createObjectURL(file),
    publicId: "",
    uploadId: "",
    file,
    isNew: true,
    name: file.name,
    uploadStatus: "idle",
    progress: 0,
    error: "",
  };
}

/**
 * Multi-photo auto-uploader (max 3 MB per product photo) with live progress bars,
 * Cancel/Stop, Retry, Replace, Delete (with Cloudinary cleanup), drag-and-drop reorder,
 * Cover (#1) assignment, and a live storefront thumbnail order strip.
 */
export function ProductGalleryManager({ items = [], onChange, maxPhotos = MAX_PHOTOS }) {
  const inputRef = useRef(null);
  const replaceInputRef = useRef(null);
  const replaceTargetIdRef = useRef(null);
  const abortMapRef = useRef(new Map());
  const uploadQueueRef = useRef([]);
  const isProcessingQueueRef = useRef(false);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [draggedIdx, setDraggedIdx] = useState(null);
  const [dragOverIdx, setDragOverIdx] = useState(null);
  const [fileDropActive, setFileDropActive] = useState(false);

  function updateItemById(itemId, updater) {
    const current = itemsRef.current;
    const next = current.map((it) =>
      it.id === itemId ? (typeof updater === "function" ? updater(it) : { ...it, ...updater }) : it
    );
    itemsRef.current = next;
    onChange(next);
  }

  async function uploadSingleItem(item, { previousUploadId = "" } = {}) {
    if (!item?.file) return;
    if (!liveApi) {
      updateItemById(item.id, { uploadStatus: "uploaded", progress: 100, error: "" });
      return;
    }

    const existingAbort = abortMapRef.current.get(item.id);
    if (existingAbort) {
      existingAbort.abort();
      abortMapRef.current.delete(item.id);
    }

    const controller = new AbortController();
    abortMapRef.current.set(item.id, controller);
    updateItemById(item.id, { uploadStatus: "uploading", progress: 0, error: "" });

    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Sign in as an admin or staff member to upload photos.");

      const uploaded = await uploadCatalogImageToCloudinary(item.file, {
        purpose: "product",
        accessToken: token,
        signal: controller.signal,
        onProgress: (pct) => {
          if (abortMapRef.current.get(item.id) === controller) {
            updateItemById(item.id, { uploadStatus: "uploading", progress: pct });
          }
        },
      });

      if (abortMapRef.current.get(item.id) !== controller) return;
      abortMapRef.current.delete(item.id);

      updateItemById(item.id, (prev) => {
        if (prev.url?.startsWith("blob:")) URL.revokeObjectURL(prev.url);
        return {
          ...prev,
          url: uploaded.secureUrl,
          publicId: uploaded.publicId,
          uploadId: uploaded.id || "",
          file: null,
          isNew: false,
          uploadStatus: "uploaded",
          progress: 100,
          error: "",
        };
      });

      if (previousUploadId && previousUploadId !== uploaded.id) {
        commerceApi.deleteMyUpload(previousUploadId, token).catch(() => {});
      }
    } catch (err) {
      if (abortMapRef.current.get(item.id) !== controller) return;
      abortMapRef.current.delete(item.id);
      if (isAbortError(err)) {
        updateItemById(item.id, { uploadStatus: "cancelled", progress: 0, error: "" });
      } else {
        const message = err?.message || "Could not upload photo.";
        updateItemById(item.id, { uploadStatus: "error", progress: 0, error: message });
        toast.error(`${item.name || "Photo"}: ${message}`);
      }
    }
  }

  async function processUploadQueue() {
    if (isProcessingQueueRef.current) return;
    isProcessingQueueRef.current = true;
    try {
      while (uploadQueueRef.current.length > 0) {
        const job = uploadQueueRef.current.shift();
        if (!job) continue;
        // Skip if removed or cancelled while queued
        const current = itemsRef.current.find((it) => it.id === job.itemId);
        if (!current || !current.file || current.uploadStatus === "cancelled") {
          continue;
        }
        await uploadSingleItem(current, { previousUploadId: job.previousUploadId || "" });
      }
    } finally {
      isProcessingQueueRef.current = false;
    }
  }

  function enqueueUpload(item, { previousUploadId = "" } = {}) {
    if (!item?.id || !item?.file) return;
    uploadQueueRef.current = uploadQueueRef.current.filter((j) => j.itemId !== item.id);
    uploadQueueRef.current.push({ itemId: item.id, previousUploadId });
    updateItemById(item.id, { uploadStatus: "queued", progress: 0, error: "" });
    void processUploadQueue();
  }

  function addFiles(fileList) {
    const incoming = Array.from(fileList || []);
    const validFiles = [];
    let rejectedType = 0;
    let rejectedSize = 0;

    for (const f of incoming) {
      if (!String(f.type || "").startsWith("image/")) {
        rejectedType += 1;
        continue;
      }
      if (f.size > MAX_PRODUCT_BYTES) {
        rejectedSize += 1;
        continue;
      }
      validFiles.push(f);
    }

    if (rejectedType > 0) {
      toast.error(`${rejectedType} file(s) skipped. Only JPG, PNG, or WebP images are allowed.`);
    }
    if (rejectedSize > 0) {
      toast.error(
        `${rejectedSize} image(s) exceeded the ${UPLOAD_LIMITS_MB.product} MB product photo limit.`
      );
    }

    if (!validFiles.length) return;
    const remaining = Math.max(0, maxPhotos - itemsRef.current.length);
    if (remaining === 0) {
      toast.error(`Maximum of ${maxPhotos} product photos reached.`);
      return;
    }

    const slice = validFiles.slice(0, remaining);
    const created = slice.map((file, idx) => createGalleryItemFromFile(file, idx));
    // Queue newly added images sequentially to avoid server memory spikes & token races
    const prepared = created.map((item) => ({ ...item, uploadStatus: "queued", progress: 0, error: "" }));
    const next = [...itemsRef.current, ...prepared];
    itemsRef.current = next;
    onChange(next);

    prepared.forEach((item) => {
      uploadQueueRef.current.push({ itemId: item.id, previousUploadId: "" });
    });
    void processUploadQueue();
  }

  function cancelUpload(itemId) {
    uploadQueueRef.current = uploadQueueRef.current.filter((j) => j.itemId !== itemId);
    const controller = abortMapRef.current.get(itemId);
    if (controller) {
      controller.abort();
      abortMapRef.current.delete(itemId);
    }
    updateItemById(itemId, { uploadStatus: "cancelled", progress: 0, error: "" });
  }

  function handleReplaceClick(itemId) {
    replaceTargetIdRef.current = itemId;
    replaceInputRef.current?.click();
  }

  async function handleReplaceFile(file) {
    const targetId = replaceTargetIdRef.current;
    replaceTargetIdRef.current = null;
    if (!file || !targetId) return;

    if (!String(file.type || "").startsWith("image/")) {
      toast.error("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > MAX_PRODUCT_BYTES) {
      toast.error(`Product images must be ${UPLOAD_LIMITS_MB.product} MB or smaller.`);
      return;
    }

    const prevItem = itemsRef.current.find((it) => it.id === targetId);
    if (!prevItem) return;

    const existingAbort = abortMapRef.current.get(targetId);
    if (existingAbort) {
      existingAbort.abort();
      abortMapRef.current.delete(targetId);
    }

    if (prevItem.url?.startsWith("blob:")) {
      URL.revokeObjectURL(prevItem.url);
    }

    const previousUploadId = prevItem.uploadId || "";
    const replacement = {
      ...prevItem,
      url: URL.createObjectURL(file),
      publicId: "",
      uploadId: "",
      file,
      isNew: true,
      name: file.name,
      uploadStatus: "uploading",
      progress: 0,
      error: "",
    };

    updateItemById(targetId, replacement);
    enqueueUpload(replacement, { previousUploadId });
  }

  async function removeAt(idx) {
    const target = itemsRef.current[idx];
    if (!target) return;

    const isFailedTarget =
      target.uploadStatus === "error" || target.uploadStatus === "cancelled";
    if (itemsRef.current.length <= 1 && !isFailedTarget) {
      toast.error("At least 1 product photo is required. Use Replace to swap it instead.");
      return;
    }

    uploadQueueRef.current = uploadQueueRef.current.filter((j) => j.itemId !== target.id);
    const controller = abortMapRef.current.get(target.id);
    if (controller) {
      controller.abort();
      abortMapRef.current.delete(target.id);
    }

    if (target.url?.startsWith("blob:")) {
      URL.revokeObjectURL(target.url);
    }

    const next = itemsRef.current.filter((_, i) => i !== idx);
    itemsRef.current = next;
    onChange(next);

    // Best-effort cleanup in Cloudinary for freshly uploaded un-saved assets
    if (target.uploadId && liveApi) {
      try {
        const token = await getValidAccessToken();
        if (token) await commerceApi.deleteMyUpload(target.uploadId, token);
      } catch {
        // Non-blocking cleanup
      }
    }
  }

  function moveItem(fromIdx, toIdx) {
    const current = itemsRef.current;
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= current.length) return;
    const next = [...current];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    itemsRef.current = next;
    onChange(next);
  }

  function makeCover(idx) {
    moveItem(idx, 0);
  }

  function handleDropzoneDrop(e) {
    e.preventDefault();
    setFileDropActive(false);
    if (e.dataTransfer?.files?.length) {
      addFiles(e.dataTransfer.files);
    }
  }

  function handleTileDragStart(e, idx) {
    setDraggedIdx(idx);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(idx));
  }

  function handleTileDragOver(e, idx) {
    e.preventDefault();
    if (draggedIdx === null || draggedIdx === idx) return;
    e.dataTransfer.dropEffect = "move";
    if (dragOverIdx !== idx) setDragOverIdx(idx);
  }

  function handleTileDrop(e, idx) {
    e.preventDefault();
    if (draggedIdx !== null && draggedIdx !== idx) {
      moveItem(draggedIdx, idx);
    }
    setDraggedIdx(null);
    setDragOverIdx(null);
  }

  function handleTileDragEnd() {
    setDraggedIdx(null);
    setDragOverIdx(null);
  }

  const canAddMore = items.length < maxPhotos;

  return (
    <div className="space-y-4">
      {/* Hidden input for replacing a single photo */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void handleReplaceFile(file);
        }}
      />

      {/* Multi-file Dropzone */}
      <div
        onDragOver={(e) => {
          if (draggedIdx !== null) return;
          e.preventDefault();
          if (!fileDropActive) setFileDropActive(true);
        }}
        onDragLeave={() => setFileDropActive(false)}
        onDrop={handleDropzoneDrop}
        className={`relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors sm:px-6 sm:py-7 ${
          fileDropActive
            ? "border-[#22417E] bg-[#EEF2FA]"
            : "border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#22417E]/50 hover:bg-[#F1F5FA]"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <span className="flex size-11 items-center justify-center rounded-2xl bg-white text-[#0D1A3D] shadow-2xs ring-1 ring-inset ring-[#DCE3EE]">
          <UploadCloud className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
          <span className="sm:hidden">Add product photos</span>
          <span className="hidden sm:inline">Drop multiple photos here, or browse files</span>
        </p>
        <p className="mt-1 text-xs text-[#64748B]">
          <span className="sm:hidden">
            Camera or gallery · up to {maxPhotos} photos ({UPLOAD_LIMITS_MB.product} MB max each)
          </span>
          <span className="hidden sm:inline">
            Up to {maxPhotos} JPG, PNG, or WebP images ({UPLOAD_LIMITS_MB.product} MB max each). Uploads automatically to Cloudinary.
          </span>
        </p>
        <div className="mt-4 flex w-full flex-wrap items-center justify-center gap-2 sm:w-auto">
          <button
            type="button"
            disabled={!canAddMore}
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#B8CCE8] bg-[#EAF1FC] px-5 text-xs font-semibold text-[#1B407A] shadow-2xs transition-colors hover:border-[#1B407A] hover:bg-[#1B407A] hover:text-white active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 sm:w-auto sm:px-4"
          >
            <ImagePlus className="size-4 sm:size-3.5" aria-hidden="true" />
            <span>{items.length === 0 ? "Upload photos" : "Add more photos"}</span>
          </button>
          <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5B6C84] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
            {items.length} / {maxPhotos}
          </span>
        </div>
      </div>

      {/* Draggable Photo Grid */}
      {items.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5B6C84]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <GripVertical className="hidden size-3.5 text-[#94A3B8] sm:inline" aria-hidden="true" />
              <span className="sm:hidden">Use arrows to reorder photos.</span>
              <span className="hidden sm:inline">
                Drag photos to reorder how they appear on the product page.
              </span>
            </span>
            <span className="text-[11px] font-semibold text-[#8E6514]">
              #1 is the Cover photo
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item, idx) => {
              const isCover = idx === 0;
              const isDragged = draggedIdx === idx;
              const isOver = dragOverIdx === idx;
              const isUploading = item.uploadStatus === "uploading";
              const isQueued = item.uploadStatus === "queued";
              const isBusy = isUploading || isQueued;
              const isFailed =
                item.uploadStatus === "error" || item.uploadStatus === "cancelled";
              const isLastRequiredPhoto = items.length <= 1 && !isFailed;

              return (
                <div
                  key={item.id}
                  draggable={!isBusy}
                  onDragStart={(e) => handleTileDragStart(e, idx)}
                  onDragOver={(e) => handleTileDragOver(e, idx)}
                  onDrop={(e) => handleTileDrop(e, idx)}
                  onDragEnd={handleTileDragEnd}
                  className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white transition-all ${
                    isBusy ? "cursor-default" : "cursor-grab active:cursor-grabbing"
                  } ${
                    isDragged
                      ? "scale-[0.98] opacity-50 ring-2 ring-[#0D1A3D]"
                      : isOver
                        ? "border-[#8E6514] ring-2 ring-accent-400"
                        : isFailed
                          ? "border-rose-300 ring-1 ring-rose-200"
                          : isCover
                            ? "border-[#0D1A3D] ring-1 ring-[#0D1A3D]/20"
                            : "border-[#DCE3EE] hover:border-[#0D1A3D]/40"
                  }`}
                >
                  {/* Image Preview */}
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F4F6FA]">
                    <img
                      src={getCloudinaryUrl(item.url, "thumb")}
                      alt={`Product photo ${idx + 1}`}
                      draggable={false}
                      className="size-full select-none object-cover object-[50%_18%]"
                    />

                    {/* Position & Status Badges */}
                    <div className="absolute left-2 top-2 flex flex-wrap items-center gap-1">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-xs tabular-nums ${
                          isCover
                            ? "bg-[#0D1A3D] text-[#EAD08B]"
                            : "bg-white/95 text-[#0D1A3D] ring-1 ring-black/10"
                        }`}
                      >
                        {isCover ? (
                          <>
                            <Sparkles className="size-2.5" aria-hidden="true" />
                            <span>#1 Cover</span>
                          </>
                        ) : (
                          <span>#{idx + 1}</span>
                        )}
                      </span>
                      {item.uploadId && item.uploadStatus === "uploaded" && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9.5px] font-bold text-white shadow-xs">
                          <CheckCircle2 className="size-2.5" aria-hidden="true" />
                          <span>Uploaded</span>
                        </span>
                      )}
                    </div>

                    {/* Drag Handle Indicator */}
                    {!isBusy && (
                      <span
                        aria-hidden="true"
                        className="absolute right-2 top-2 hidden size-7 items-center justify-center rounded-lg bg-white/90 text-[#0D1A3D] shadow-xs backdrop-blur-xs transition-opacity group-hover:bg-[#0D1A3D] group-hover:text-white sm:flex"
                      >
                        <GripVertical className="size-3.5" />
                      </span>
                    )}

                    {/* Queued Overlay */}
                    {isQueued && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0D1A3D]/55 px-3 text-white backdrop-blur-[1px]">
                        <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-semibold">
                          Queued…
                        </span>
                        <button
                          type="button"
                          onClick={() => cancelUpload(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10.5px] font-semibold text-rose-600 shadow-sm hover:bg-white"
                        >
                          <X className="size-3" aria-hidden="true" />
                          <span>Cancel</span>
                        </button>
                      </div>
                    )}

                    {/* Per-Tile Progress Overlay */}
                    {isUploading && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#0D1A3D]/65 px-3 text-white backdrop-blur-[2px]">
                        <p className="text-[11px] font-semibold tabular-nums">
                          {item.progress >= 100
                            ? "Processing..."
                            : `Uploading ${item.progress}%`}
                        </p>
                        <div className="h-1.5 w-full max-w-[120px] overflow-hidden rounded-full bg-white/25">
                          <div
                            role="progressbar"
                            aria-label={`Photo ${idx + 1} upload progress`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={item.progress >= 100 ? undefined : item.progress}
                            className={`h-full rounded-full bg-[#EAD08B] transition-all duration-150 ${
                              item.progress >= 100 ? "w-full animate-pulse" : ""
                            }`}
                            style={
                              item.progress >= 100
                                ? undefined
                                : { width: `${item.progress}%` }
                            }
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => cancelUpload(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/95 px-2.5 py-0.5 text-[10.5px] font-semibold text-rose-600 shadow-sm hover:bg-white"
                        >
                          <X className="size-3" aria-hidden="true" />
                          <span>Stop</span>
                        </button>
                      </div>
                    )}

                    {/* Error / Cancelled Overlay */}
                    {isFailed && (
                      <div
                        title={item.error || undefined}
                        className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-rose-700/90 px-2 py-1.5 text-[10px] font-semibold text-white"
                      >
                        <span className="inline-flex items-center gap-1 truncate">
                          <AlertCircle className="size-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {item.uploadStatus === "cancelled" ? "Cancelled" : "Failed"}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => enqueueUpload(item)}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-0.5 rounded bg-white px-1.5 py-0.5 text-[10px] font-bold text-rose-700"
                        >
                          <RotateCcw className="size-2.5" aria-hidden="true" />
                          <span>Retry</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Quick Reorder, Replace & Delete Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-1 border-t border-[#EEF2F7] bg-[#F8FAFC] px-2 py-2 sm:flex-nowrap sm:py-1.5">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0 || isBusy}
                        onClick={() => moveItem(idx, idx - 1)}
                        aria-label={`Move photo ${idx + 1} left`}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[#DCE3EE] bg-white text-[#0D1A3D] hover:bg-[#EEF2FA] active:scale-[0.94] disabled:cursor-not-allowed disabled:opacity-35 sm:size-6 sm:rounded-md"
                      >
                        <ArrowLeft className="size-3.5 sm:size-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === items.length - 1 || isBusy}
                        onClick={() => moveItem(idx, idx + 1)}
                        aria-label={`Move photo ${idx + 1} right`}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[#DCE3EE] bg-white text-[#0D1A3D] hover:bg-[#EEF2FA] active:scale-[0.94] disabled:cursor-not-allowed disabled:opacity-35 sm:size-6 sm:rounded-md"
                      >
                        <ArrowRight className="size-3.5 sm:size-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {!isCover && !isBusy && (
                        <button
                          type="button"
                          onClick={() => makeCover(idx)}
                          className="inline-flex min-h-8 cursor-pointer items-center rounded-lg px-2 text-[10.5px] font-semibold text-[#8E6514] hover:bg-[#FEF8EA] active:scale-[0.95] sm:min-h-0 sm:rounded-md sm:px-1.5 sm:py-0.5 sm:text-[10px]"
                        >
                          Set #1
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleReplaceClick(item.id)}
                        aria-label={`Replace photo ${idx + 1}`}
                        title="Replace photo"
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#5B6C84] hover:bg-[#EEF2FA] hover:text-[#0D1A3D] active:scale-[0.94] disabled:opacity-35 sm:size-6 sm:rounded-md"
                      >
                        <RefreshCw className="size-3.5 sm:size-3" />
                      </button>
                      <button
                        type="button"
                        disabled={isLastRequiredPhoto}
                        onClick={() => void removeAt(idx)}
                        aria-label={
                          isLastRequiredPhoto
                            ? "Cannot delete the last product photo"
                            : `Remove photo ${idx + 1}`
                        }
                        title={
                          isLastRequiredPhoto
                            ? "At least 1 photo is required. Use Replace to swap it."
                            : "Delete photo"
                        }
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600 active:scale-[0.94] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#94A3B8] sm:size-6 sm:rounded-md"
                      >
                        <Trash2 className="size-4 sm:size-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Live Storefront Gallery Alignment Preview */}
          <div className="rounded-xl border border-[#E5EBF3] bg-[#F6F8FB] p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
              Storefront Gallery Sequence Preview
            </p>
            <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-1">
              {items.map((item, idx) => (
                <div
                  key={`preview-${item.id}`}
                  className={`relative shrink-0 overflow-hidden rounded-lg bg-white ring-2 ${
                    idx === 0 ? "h-16 w-14 ring-[#0D1A3D]" : "h-14 w-12 ring-[#DCE3EE]"
                  }`}
                >
                  <img
                    src={getCloudinaryUrl(item.url, "thumb")}
                    alt={`Sequence ${idx + 1}`}
                    className="size-full object-cover object-[50%_18%]"
                  />
                  <span className="absolute bottom-0.5 right-0.5 rounded bg-black/70 px-1 text-[9px] font-bold text-white tabular-nums">
                    {idx + 1}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
