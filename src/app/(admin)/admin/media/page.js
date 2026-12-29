"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  HardDrive,
  Images,
  Loader2,
  Lock,
  Receipt,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { formatShortDate } from "@/lib/format";
import { AdminPageHeader, KpiHintSkeleton, KpiValueSkeleton } from "@/components/admin/AdminWidgets";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

function formatBytes(bytes = 0) {
  const num = Math.max(0, Number(bytes) || 0);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(num < 10 * 1024 ? 1 : 0)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

const FOLDER_OPTIONS = [
  { value: "all", label: "All folders" },
  { value: "products", label: "Products" },
  { value: "categories", label: "Categories" },
  { value: "collections", label: "Collections" },
  { value: "receipts", label: "Receipts" },
  { value: "avatars", label: "Avatars" },
  { value: "distributors", label: "Distributors" },
  { value: "other", label: "Other" },
];

const RECEIPT_CONFIRM_PHRASE = "delete this receipt";
const COVER_CONFIRM_PHRASE = "delete this cover image";

function getRequiredPhrase(targets = []) {
  if (targets.some((a) => a.isReceipt)) return RECEIPT_CONFIRM_PHRASE;
  if (targets.some((a) => a.isCover)) return COVER_CONFIRM_PHRASE;
  return "";
}

function AssetCardBadge({ asset }) {
  if (asset.isReceipt) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-600/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
        <Receipt className="size-2.5" />
        <span>Receipt</span>
      </span>
    );
  }
  if (!asset.isUsed) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
        <span>Unused</span>
      </span>
    );
  }
  if (asset.isCover) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#0D1A3D]/95 px-2 py-0.5 text-[10px] font-bold text-[#EAD08B] shadow-xs">
        <Sparkles className="size-2.5" />
        <span>Cover</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/95 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
      <CheckCircle2 className="size-2.5" />
      <span>Used</span>
    </span>
  );
}

export default function AdminMediaLibraryPage() {
  const liveApi = isApiConfigured();
  const getValidAccessToken = useSessionStore((s) => s.getValidAccessToken);

  const [loading, setLoading] = useState(liveApi);
  const [refreshing, setRefreshing] = useState(false);
  const [assets, setAssets] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    used: 0,
    unused: 0,
    covers: 0,
    receipts: 0,
    totalBytes: 0,
    unusedBytes: 0,
  });

  const [tab, setTab] = useState("unused"); // "unused" | "used" | "receipts" | "all"
  const [folderFilter, setFolderFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [deleteModal, setDeleteModal] = useState({ open: false, targets: [] });
  const [confirmInput, setConfirmInput] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadMedia = useCallback(
    async (refresh = false) => {
      if (!liveApi) {
        setLoading(false);
        return;
      }
      if (refresh) setRefreshing(true);
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getMediaLibrary(token, { refresh });
        const data = res?.data || res;
        setAssets(Array.isArray(data?.assets) ? data.assets : []);
        setStats(
          data?.stats || {
            total: 0,
            used: 0,
            unused: 0,
            covers: 0,
            receipts: 0,
            totalBytes: 0,
            unusedBytes: 0,
          }
        );
        setSelectedIds(new Set());
      } catch (err) {
        toast.error(err?.message || "Could not load Cloudinary media library.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [liveApi, getValidAccessToken]
  );

  useEffect(() => {
    void loadMedia(false);
  }, [loadMedia]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((asset) => {
      if (tab === "unused" && (asset.isUsed || asset.isReceipt)) return false;
      if (tab === "used" && (!asset.isUsed || asset.isReceipt)) return false;
      if (tab === "receipts" && !asset.isReceipt) return false;
      if (tab === "covers" && !asset.isCover) return false;
      if (folderFilter !== "all" && asset.folder !== folderFilter) return false;
      if (q) {
        const usedText = (asset.usedBy || []).map((u) => `${u.name} ${u.type}`).join(" ");
        const hay = `${asset.publicId} ${asset.originalName} ${asset.folder} ${usedText}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [assets, tab, folderFilter, query]);

  const selectableVisible = useMemo(
    () => filtered.filter((a) => !a.isUsed && !a.isReceipt && !a.isCover),
    [filtered]
  );

  const allVisibleSelected =
    selectableVisible.length > 0 &&
    selectableVisible.every((a) => selectedIds.has(a.publicId));

  const selectedAssets = useMemo(
    () => assets.filter((a) => selectedIds.has(a.publicId)),
    [assets, selectedIds]
  );

  const selectedBytes = useMemo(
    () => selectedAssets.reduce((sum, a) => sum + (Number(a.bytes) || 0), 0),
    [selectedAssets]
  );

  function toggleOne(publicId) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(publicId)) next.delete(publicId);
      else next.add(publicId);
      return next;
    });
  }

  function toggleAllSelectable() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const a of selectableVisible) next.delete(a.publicId);
      } else {
        for (const a of selectableVisible) next.add(a.publicId);
      }
      return next;
    });
  }

  function openDeleteModal(targets) {
    setConfirmInput("");
    setDeleteModal({ open: true, targets });
  }

  const requiredPhrase = getRequiredPhrase(deleteModal.targets);
  const phraseMatches =
    !requiredPhrase ||
    confirmInput.trim().toLowerCase() === requiredPhrase;
  const modalBytes = deleteModal.targets.reduce(
    (sum, a) => sum + (Number(a.bytes) || 0),
    0
  );

  async function confirmDelete() {
    if (deleteModal.targets.length === 0 || !phraseMatches || deleting) return;
    setDeleting(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.deleteMediaAssets(
        {
          publicIds: deleteModal.targets.map((a) => a.publicId),
          confirmText: confirmInput.trim(),
        },
        token
      );
      const result = res?.data || res;
      const deletedCount = result?.deleted?.length || 0;
      const skippedCount = result?.skipped?.length || 0;
      const failedCount = result?.failed?.length || 0;

      if (deletedCount > 0) {
        toast.success(
          `Deleted ${deletedCount} ${deletedCount === 1 ? "file" : "files"} from Cloudinary${
            skippedCount ? ` (${skippedCount} protected & skipped)` : ""
          }${failedCount ? ` (${failedCount} failed)` : ""}.`
        );
      } else if (skippedCount > 0) {
        toast.info(result.skipped[0]?.reason || "Selected image is still in use.");
      } else {
        toast.error(result?.failed?.[0]?.reason || "Could not delete selected files.");
      }

      setDeleteModal({ open: false, targets: [] });
      setConfirmInput("");
      await loadMedia(true);
    } catch (err) {
      toast.error(err?.message || "Could not delete media asset(s).");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className={selectedAssets.length > 0 ? "pb-28" : "pb-10"}>
      <AdminPageHeader
        title="Media Library"
        description="View every image in Cloudinary, find unused uploads, and safely free up storage."
        actions={
          <Button
            type="button"
            variant="outlineWhite"
            size="sm"
            shape="pill"
            disabled={refreshing || loading}
            onClick={() => void loadMedia(true)}
            className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
          >
            <RefreshCw className={`size-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>{refreshing ? "Scanning..." : "Refresh"}</span>
          </Button>
        }
      />

      {/* 5 Clickable KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] ${
            tab === "all" ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/12" : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-[#5B6C84]">Total Files</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <HardDrive className="size-4" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0D1A3D]">
            {loading ? <KpiValueSkeleton className="h-6 w-14" /> : stats.total}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">
            {loading ? <KpiHintSkeleton className="h-3 w-16" /> : formatBytes(stats.totalBytes)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab("unused")}
          className={`cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] ${
            tab === "unused" ? "border-amber-500 ring-2 ring-amber-500/20" : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-[#5B6C84]">Unused</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Trash2 className="size-4" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-amber-700">
            {loading ? <KpiValueSkeleton className="h-6 w-14" /> : stats.unused}
          </p>
          <p className="mt-0.5 text-[11px] text-amber-700/80">
            {loading ? <KpiHintSkeleton className="h-3 w-20" /> : `${formatBytes(stats.unusedBytes)} reclaimable`}
          </p>
        </button>

        <button
          type="button"
          onClick={() => setTab("used")}
          className={`cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] ${
            tab === "used" ? "border-emerald-600 ring-2 ring-emerald-500/20" : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-[#5B6C84]">Used</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0D1A3D]">
            {loading ? <KpiValueSkeleton className="h-6 w-14" /> : stats.used}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Incl. archived &amp; orders</p>
        </button>

        <button
          type="button"
          onClick={() => setTab("covers")}
          className={`cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] ${
            tab === "covers" ? "border-[#0D1A3D] ring-2 ring-[#C9A24B]/35" : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-[#5B6C84]">Cover Images</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
              <Sparkles className="size-4" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0D1A3D]">
            {loading ? <KpiValueSkeleton className="h-6 w-14" /> : stats.covers}
          </p>
          <p className="mt-0.5 text-[11px] text-[#8E6514]">Protected delete</p>
        </button>

        <button
          type="button"
          onClick={() => setTab("receipts")}
          className={`col-span-2 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] sm:col-span-1 ${
            tab === "receipts" ? "border-sky-500 ring-2 ring-sky-500/20" : "border-[#E3EAF4]"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-xs font-medium text-[#5B6C84]">Receipts</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Receipt className="size-4" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#0D1A3D]">
            {loading ? <KpiValueSkeleton className="h-6 w-14" /> : stats.receipts}
          </p>
          <p className="mt-0.5 text-[11px] text-[#64748B]">Protected delete</p>
        </button>
      </div>

      {/* Unified Admin Filter Panel */}
      <AdminFilterPanel
        className="mt-5"
        ariaLabel="Filter media library"
        tabAriaLabel="Media category"
        loading={loading}
        activeTab={tab}
        onTabChange={setTab}
        tabs={[
          { id: "unused", label: "Unused", count: stats.unused, dot: "bg-amber-500", alwaysShow: true },
          { id: "used", label: "Used", count: stats.used, dot: "bg-emerald-500" },
          { id: "covers", label: "Covers", count: stats.covers, dot: "bg-[#0D1A3D]" },
          { id: "receipts", label: "Receipts", count: stats.receipts, dot: "bg-sky-500" },
          { id: "all", label: "All", count: assets.length, dot: null },
        ]}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search filename, product, or order"
        searchAriaLabel="Search media files"
        controls={
          <Select
            value={folderFilter}
            onValueChange={setFolderFilter}
            options={FOLDER_OPTIONS}
            size="sm"
            popoverWidth="auto"
            active={folderFilter !== "all"}
            className="w-full sm:w-44"
          />
        }
        summary={
          loading ? (
            "Scanning library…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "file" : "files"}
            </>
          )
        }
        chips={[
          folderFilter !== "all" && {
            key: "folder",
            label: FOLDER_OPTIONS.find((f) => f.value === folderFilter)?.label || folderFilter,
            clear: () => setFolderFilter("all"),
          },
          query.trim() && {
            key: "query",
            label: `“${query.trim()}”`,
            clear: () => setQuery(""),
          },
        ]}
        onClearAll={() => {
          setFolderFilter("all");
          setQuery("");
        }}
        rightSlot={
          selectableVisible.length > 0 ? (
            <button
              type="button"
              onClick={toggleAllSelectable}
              className={`inline-flex h-7 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-semibold transition-colors ${
                allVisibleSelected
                  ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                  : "border-[#DCE3EE] bg-white text-[#0D1A3D] hover:border-[#0D1A3D]"
              }`}
            >
              <Check className="size-3" />
              <span>
                {allVisibleSelected
                  ? "Unselect all"
                  : `Select unused (${selectableVisible.length})`}
              </span>
            </button>
          ) : null
        }
      />

      {/* Media Grid */}
      <div className="mt-4">
        {!liveApi ? (
          <div className="rounded-2xl border border-[#E3EAF4] bg-white p-10 text-center text-sm text-[#64748B]">
            Connect NEXT_PUBLIC_API_URL to inspect your Cloudinary library.
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#E3EAF4] bg-white p-14 text-sm text-[#64748B]">
            <Loader2 className="size-4 animate-spin text-[#0D1A3D]" />
            <span>Scanning Cloudinary library and database references...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-[#E3EAF4] bg-white p-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-[#EEF2FA] text-[#0D1A3D]">
              <Images className="size-5" />
            </span>
            <p className="font-display text-base font-semibold text-[#0D1A3D]">
              {tab === "unused" ? "No unused images found" : "No matching files"}
            </p>
            <p className="max-w-sm text-xs text-[#64748B]">
              {tab === "unused"
                ? "Every image in this view is currently referenced in your store."
                : "Try changing the filter tab, folder, or search query."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {filtered.map((asset) => {
              const isSelectable = !asset.isUsed && !asset.isReceipt && !asset.isCover;
              const isSelected = selectedIds.has(asset.publicId);
              const isPdf = asset.resourceType === "raw" || asset.format === "pdf";
              const canSingleDelete = isSelectable || asset.isReceipt || asset.isCover;

              return (
                <div
                  key={asset.publicId}
                  className={`group flex flex-col overflow-hidden rounded-2xl border bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] ${
                    isSelected
                      ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/20"
                      : "border-[#E3EAF4] hover:border-[#CBD5E1]"
                  }`}
                >
                  {/* Thumbnail Stage */}
                  <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F4F6FA]">
                    {isPdf || !asset.url ? (
                      <a
                        href={asset.url || "#"}
                        target={asset.url ? "_blank" : undefined}
                        rel="noreferrer"
                        className="flex h-full w-full flex-col items-center justify-center gap-2 text-[#64748B]"
                      >
                        <FileText className="size-10 text-[#94A3B8]" />
                        <span className="rounded bg-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold uppercase text-[#334155]">
                          {asset.format || "file"}
                        </span>
                      </a>
                    ) : (
                      <a href={asset.url} target="_blank" rel="noreferrer" className="block h-full w-full">
                        <img
                          src={getCloudinaryUrl(asset.url, "thumb")}
                          alt={asset.originalName}
                          loading="lazy"
                          className="h-full w-full object-cover object-[50%_20%] transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      </a>
                    )}

                    {/* Top-left Status Badge */}
                    <div className="absolute left-2 top-2">
                      <AssetCardBadge asset={asset} />
                    </div>

                    {/* Top-right Checkbox (only for safe unused non-receipt/non-cover images) */}
                    {isSelectable && (
                      <button
                        type="button"
                        aria-label={`Select ${asset.originalName}`}
                        onClick={() => toggleOne(asset.publicId)}
                        className={`absolute right-2 top-2 flex size-6 cursor-pointer items-center justify-center rounded-lg border shadow-xs transition-colors ${
                          isSelected
                            ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                            : "border-white/80 bg-white/90 text-transparent hover:border-[#0D1A3D]"
                        }`}
                      >
                        <Check className="size-3.5" strokeWidth={2.75} />
                      </button>
                    )}

                    {/* Bottom-right Open Link */}
                    {asset.url && (
                      <a
                        href={asset.url}
                        target="_blank"
                        rel="noreferrer"
                        title="Open full size"
                        className="absolute bottom-2 right-2 flex size-8 touch-manipulation items-center justify-center rounded-full bg-black/70 text-white opacity-100 transition-opacity [@media(hover:hover)]:size-7 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                      >
                        <ExternalLink className="size-3.5" />
                      </a>
                    )}
                  </div>

                  {/* Metadata & Action */}
                  <div className="flex flex-1 flex-col justify-between gap-2.5 p-3">
                    <div className="min-w-0">
                      <p
                        title={asset.publicId}
                        className="truncate text-xs font-semibold text-[#0D1A3D]"
                      >
                        {asset.originalName}
                      </p>
                      <p className="mt-0.5 text-[10.5px] text-[#64748B] tabular-nums">
                        <span className="capitalize">{asset.folder}</span> · {formatBytes(asset.bytes)}
                        {asset.width && asset.height ? ` · ${asset.width}×${asset.height}` : ""}
                      </p>
                      {asset.createdAt && (
                        <p className="mt-0.5 text-[10px] text-[#94A3B8]">
                          {formatShortDate(asset.createdAt)}
                        </p>
                      )}

                      {asset.usedBy?.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {asset.usedBy.slice(0, 2).map((ref, idx) => (
                            <Link
                              key={`${asset.publicId}-ref-${idx}`}
                              href={ref.href || "#"}
                              className="inline-flex max-w-full items-center gap-1 truncate rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-medium text-[#334155] hover:bg-[#E2E8F0] hover:text-[#0D1A3D]"
                            >
                              <span className="truncate">
                                {ref.isArchived ? `[Archived] ${ref.name}` : ref.name}
                              </span>
                            </Link>
                          ))}
                          {asset.usedBy.length > 2 && (
                            <span className="rounded-md bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#64748B]">
                              +{asset.usedBy.length - 2}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {canSingleDelete ? (
                      <button
                        type="button"
                        onClick={() => openDeleteModal([asset])}
                        className={`inline-flex h-8 w-full cursor-pointer touch-manipulation items-center justify-center gap-1.5 rounded-full border text-[11px] font-semibold transition-colors active:scale-[0.98] ${
                          asset.isReceipt || asset.isCover
                            ? "border-rose-200 bg-rose-50/70 text-rose-700 hover:bg-rose-600 hover:text-white"
                            : "border-[#DCE3EE] bg-white text-[#475569] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                        }`}
                      >
                        <Trash2 className="size-3" />
                        <span>Delete</span>
                      </button>
                    ) : (
                      <div className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-full bg-[#F8FAFC] text-[10.5px] font-semibold text-[#64748B]">
                        <Lock className="size-3" />
                        <span>In use</span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sticky Bulk Cleanup Bar */}
      {selectedAssets.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 border-t border-[#DCE3EE] bg-white/98 px-4 py-2.5 shadow-[0_-10px_30px_-10px_rgba(13,26,61,0.18)] lg:bottom-0 lg:left-[var(--admin-sidebar-w,13.75rem)] lg:pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:pt-3 xl:left-[var(--admin-sidebar-w,16rem)]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center rounded-full bg-[#0D1A3D] px-3 py-1 text-xs font-bold text-white tabular-nums">
                {selectedAssets.length} selected
              </span>
              <span className="text-xs font-medium text-[#475569] tabular-nums">
                {formatBytes(selectedBytes)} to free
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                shape="pill"
                onClick={() => setSelectedIds(new Set())}
                className="h-9 px-3.5 text-xs font-semibold normal-case tracking-normal"
              >
                Clear
              </Button>
              <Button
                type="button"
                size="sm"
                shape="pill"
                onClick={() => openDeleteModal(selectedAssets)}
                className="h-9 bg-rose-600 px-4 text-xs font-semibold normal-case tracking-normal text-white hover:bg-rose-700"
              >
                <Trash2 className="size-3.5" />
                <span>Delete Unused</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal (with typed phrase for receipts & cover images) */}
      <DialogPrimitive.Root
        open={deleteModal.open}
        onOpenChange={(open) => {
          if (!deleting && !open) {
            setDeleteModal({ open: false, targets: [] });
            setConfirmInput("");
          }
        }}
      >
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(92vw,460px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <AlertTriangle className="size-5" />
                </span>
                <div>
                  <DialogPrimitive.Title className="font-display text-base font-bold text-[#0D1A3D]">
                    {deleteModal.targets.length === 1
                      ? deleteModal.targets[0].isReceipt
                        ? "Delete payment receipt?"
                        : deleteModal.targets[0].isCover
                          ? "Delete cover image?"
                          : "Delete unused image?"
                      : `Delete ${deleteModal.targets.length} unused images?`}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="mt-1 text-xs leading-relaxed text-[#64748B]">
                    This permanently removes{" "}
                    <strong className="font-semibold text-[#0D1A3D]">
                      {deleteModal.targets.length}{" "}
                      {deleteModal.targets.length === 1 ? "file" : "files"} (
                      {formatBytes(modalBytes)})
                    </strong>{" "}
                    from Cloudinary. This cannot be undone.
                  </DialogPrimitive.Description>
                </div>
              </div>
              <DialogPrimitive.Close
                disabled={deleting}
                aria-label="Close delete dialog"
                className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="size-4" />
              </DialogPrimitive.Close>
            </div>

            {requiredPhrase && (
              <div className="mt-4 space-y-2.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5">
                <p className="text-xs leading-relaxed text-rose-900">
                  {deleteModal.targets[0]?.usedBy?.length > 0 ? (
                    <>
                      This file is currently linked to{" "}
                      <strong>
                        {deleteModal.targets[0].usedBy.map((u) => u.name).join(", ")}
                      </strong>
                      .{" "}
                    </>
                  ) : null}
                  Type <strong className="font-mono">{requiredPhrase}</strong> below to confirm:
                </p>
                <input
                  type="text"
                  autoComplete="off"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder={requiredPhrase}
                  className="h-10 w-full rounded-xl border border-rose-300 bg-white px-3 text-base text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500/20 sm:text-sm"
                />
              </div>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                shape="pill"
                disabled={deleting}
                onClick={() => {
                  setDeleteModal({ open: false, targets: [] });
                  setConfirmInput("");
                }}
                className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                shape="pill"
                disabled={!phraseMatches || deleting}
                onClick={() => void confirmDelete()}
                className="h-9 bg-rose-600 px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {deleting ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <span>Delete Permanently</span>
                )}
              </Button>
            </div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
