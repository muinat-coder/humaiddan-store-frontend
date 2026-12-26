"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Lock,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { formatFileSize } from "@/components/ui/file-uploader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

const PURPOSE_META = {
  receipt: {
    label: "Payment receipt",
    shortLabel: "Receipt",
    pill: "bg-amber-50 text-amber-800 ring-amber-200",
    icon: Receipt,
  },
  avatar: {
    label: "Profile photo",
    shortLabel: "Avatar",
    pill: "bg-sky-50 text-sky-800 ring-sky-200",
    icon: User,
  },
  distributor_logo: {
    label: "Business logo",
    shortLabel: "Logo",
    pill: "bg-violet-50 text-violet-800 ring-violet-200",
    icon: Building2,
  },
  product: {
    label: "Product photo",
    shortLabel: "Product",
    pill: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    icon: ImageIcon,
  },
  category: {
    label: "Category cover",
    shortLabel: "Category",
    pill: "bg-slate-100 text-slate-700 ring-slate-200",
    icon: FolderOpen,
  },
  collection: {
    label: "Collection cover",
    shortLabel: "Collection",
    pill: "bg-slate-100 text-slate-700 ring-slate-200",
    icon: FolderOpen,
  },
};

const FILTER_OPTIONS = [
  { id: "all", label: "All files" },
  { id: "receipt", label: "Receipts" },
  { id: "avatar", label: "Profile photos" },
  { id: "distributor_logo", label: "Logos" },
  { id: "catalog", label: "Catalog" },
];

function formatUploadDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function UserUploadsTab({ onAvatarDeleted }) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const user = useSessionStore((state) => state.user);
  const liveApi = isApiConfigured();

  const [uploads, setUploads] = useState([]);
  const [loading, setLoading] = useState(liveApi);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [openingId, setOpeningId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);

  const loadUploads = useCallback(async () => {
    if (!liveApi) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again to view your uploads.");
      const res = await commerceApi.getMyUploads(token);
      setUploads(Array.isArray(res?.data) ? res.data : []);
    } catch (err) {
      setError(err?.message || "Could not load your uploaded files.");
    } finally {
      setLoading(false);
    }
  }, [liveApi, getValidAccessToken]);

  useEffect(() => {
    void loadUploads();
  }, [loadUploads]);

  const metrics = useMemo(() => {
    const total = uploads.length;
    const receipts = uploads.filter((u) => u.purpose === "receipt").length;
    const images = uploads.filter((u) => u.purpose !== "receipt").length;
    const bytes = uploads.reduce((sum, u) => sum + (Number(u.bytes) || 0), 0);
    return { total, receipts, images, bytes };
  }, [uploads]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return uploads.filter((u) => {
      if (filter === "receipt" && u.purpose !== "receipt") return false;
      if (filter === "avatar" && u.purpose !== "avatar") return false;
      if (filter === "distributor_logo" && u.purpose !== "distributor_logo") return false;
      if (
        filter === "catalog" &&
        !["product", "category", "collection"].includes(u.purpose)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        String(u.originalName || "").toLowerCase().includes(q) ||
        String(u.linkedOrderRef || "").toLowerCase().includes(q) ||
        String(PURPOSE_META[u.purpose]?.label || u.purpose)
          .toLowerCase()
          .includes(q)
      );
    });
  }, [uploads, filter, query]);

  async function handleOpen(item) {
    if (!item) return;
    if (!item.isPrivate && item.secureUrl) {
      window.open(item.secureUrl, "_blank", "noopener,noreferrer");
      return;
    }
    setOpeningId(item.id);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await commerceApi.getMyUploadUrl(item.id, token);
      if (!res?.url) throw new Error("Could not generate a secure view link.");
      window.open(res.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err?.message || "Could not open this file.");
    } finally {
      setOpeningId("");
    }
  }

  async function confirmDelete() {
    const item = pendingDelete;
    if (!item) return;

    setDeletingId(item.id);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again.");
      await commerceApi.deleteMyUpload(item.id, token);
      setUploads((prev) => prev.filter((u) => u.id !== item.id));
      if (item.purpose === "avatar" && item.secureUrl && user?.avatarUrl === item.secureUrl) {
        onAvatarDeleted?.();
      }
      setPendingDelete(null);
      toast.success("File deleted");
    } catch (err) {
      toast.error(err?.message || "Could not delete this file.");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D]">
            My uploads
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            All payment receipts, profile photos, and business media tied to your account.
          </p>
        </div>
        <Button
          type="button"
          variant="outlineWhite"
          size="sm"
          shape="pill"
          disabled={loading}
          onClick={() => void loadUploads()}
          className="px-4 text-xs font-semibold normal-case tracking-normal"
        >
          <RefreshCw
            className={`size-3.5 ${loading ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </Button>
      </div>

      {/* KPI Strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500">Total files</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <FolderOpen className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold text-[#0D1A3D] tabular-nums">
            {metrics.total}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500">Receipts</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Receipt className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold text-[#0D1A3D] tabular-nums">
            {metrics.receipts}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500">Photos &amp; logos</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <ImageIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold text-[#0D1A3D] tabular-nums">
            {metrics.images}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-gray-500">Storage used</span>
            <span className="flex size-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <HardDrive className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-2xl font-semibold text-[#0D1A3D] tabular-nums">
            {formatFileSize(metrics.bytes)}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`h-8 cursor-pointer rounded-full px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#0D1A3D] text-white"
                    : "bg-[#F4F6FA] text-[#5B6C84] hover:bg-[#E7EDF6] hover:text-[#0D1A3D]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#94A3B8]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search filename or order ref..."
            className="h-9 w-full rounded-full border border-[#DCE3EE] bg-[#F8FAFC] pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* List / Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        {error ? (
          <div className="p-8 text-center">
            <p className="text-sm font-medium text-rose-600">{error}</p>
            <button
              type="button"
              onClick={() => void loadUploads()}
              className="mt-3 inline-flex h-9 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white"
            >
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="divide-y divide-[#EEF2F7]">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="size-12 animate-pulse rounded-xl bg-gray-100" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-48 animate-pulse rounded bg-gray-100" />
                  <div className="h-3 w-32 animate-pulse rounded bg-gray-100" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#5B6C84]">
              <FolderOpen className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              {uploads.length === 0 ? "No uploads yet" : "No files match your filter"}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {uploads.length === 0
                ? "Payment receipts, profile images, and logos you upload will appear here."
                : "Try switching filters or clearing your search query."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#EEF2F7] bg-[#F8FAFC] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                  <th className="px-5 py-3">File</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Order / Link</th>
                  <th className="px-4 py-3">Size</th>
                  <th className="px-4 py-3">Uploaded</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F7]">
                {filtered.map((item) => {
                  const meta = PURPOSE_META[item.purpose] || {
                    label: item.purpose,
                    shortLabel: item.purpose,
                    pill: "bg-slate-100 text-slate-700 ring-slate-200",
                    icon: FileText,
                  };
                  const TypeIcon = meta.icon;
                  const savedPct =
                    item.originalBytes > item.bytes && item.originalBytes > 0
                      ? Math.round(((item.originalBytes - item.bytes) / item.originalBytes) * 100)
                      : 0;

                  return (
                    <tr key={item.id} className="transition-colors hover:bg-[#FAFBFD]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {!item.isPrivate && item.secureUrl ? (
                            <img
                              src={item.secureUrl}
                              alt={item.originalName}
                              className="size-11 shrink-0 rounded-xl object-cover ring-1 ring-[#E3EAF4]"
                            />
                          ) : (
                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] ring-1 ring-[#DCE3EE]">
                              {item.format === "pdf" ? (
                                <FileText className="size-5" strokeWidth={1.6} aria-hidden="true" />
                              ) : (
                                <Lock className="size-4" strokeWidth={1.75} aria-hidden="true" />
                              )}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="max-w-[240px] truncate font-medium text-[#0D1A3D]">
                              {item.originalName}
                            </p>
                            <p className="mt-0.5 text-[11px] uppercase text-[#64748B]">
                              {item.format || item.resourceType}
                              {item.isPrivate ? " · Private" : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${meta.pill}`}
                        >
                          <TypeIcon className="size-3" aria-hidden="true" />
                          <span>{meta.shortLabel}</span>
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-[#475569]">
                        {item.linkedOrderRef ? (
                          <span className="font-mono font-semibold text-[#0D1A3D]">
                            {item.linkedOrderRef}
                          </span>
                        ) : (
                          <span className="text-[#94A3B8]">-</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs tabular-nums">
                        <p className="font-medium text-[#0D1A3D]">
                          {formatFileSize(item.bytes)}
                        </p>
                        {savedPct > 0 && (
                          <p className="text-[10.5px] text-emerald-700">
                            -{savedPct}% compressed
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-xs text-[#64748B] tabular-nums">
                        {formatUploadDate(item.createdAt)}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={openingId === item.id}
                            onClick={() => void handleOpen(item)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-[#DCE3EE] bg-white px-2.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] disabled:opacity-50"
                          >
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                            <span>{openingId === item.id ? "Opening..." : "View"}</span>
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === item.id}
                            onClick={() => setPendingDelete(item)}
                            aria-label={`Delete ${item.originalName}`}
                            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[#DCE3EE] bg-white text-[#64748B] transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(pendingDelete)}
        onOpenChange={(open) => {
          if (!open && !deletingId) setPendingDelete(null);
        }}
      >
        <DialogContent className="max-w-md rounded-2xl border-[#E3EAF4] p-6 sm:p-7">
          <div className="flex items-start gap-3.5 pr-6">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-inset ring-rose-200/80">
              <Trash2 className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-semibold text-[#0D1A3D]">
                Delete file?
              </DialogTitle>
              <DialogDescription className="mt-1.5 text-sm leading-relaxed text-[#5B6C84]">
                {pendingDelete?.linkedOrderRef ? (
                  <>
                    Delete <strong className="text-[#0D1A3D]">{pendingDelete.originalName}</strong>?
                    It is linked to order{" "}
                    <strong className="text-[#0D1A3D]">{pendingDelete.linkedOrderRef}</strong>.
                  </>
                ) : (
                  <>
                    Delete <strong className="text-[#0D1A3D]">{pendingDelete?.originalName}</strong>{" "}
                    permanently from your account and cloud storage?
                  </>
                )}
              </DialogDescription>
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={Boolean(deletingId)}
              onClick={() => setPendingDelete(null)}
              className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white px-5 text-xs font-semibold text-[#475569] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D] disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={Boolean(deletingId)}
              onClick={() => void confirmDelete()}
              className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-rose-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>{deletingId ? "Deleting..." : "Delete file"}</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
