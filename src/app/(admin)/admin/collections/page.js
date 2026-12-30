"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { matchesSmartSearch } from "@/lib/smart-search";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  CheckCircle2,
  ExternalLink,
  EyeOff,
  Layers,
  Pencil,
  Plus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { slugify, toProperCase } from "@/lib/format";
import { AdminPageHeader, KpiCard, StatusBadge } from "@/components/admin/AdminWidgets";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

export default function AdminCollectionsPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(liveApi);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [status, setStatus] = useState("Active");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!liveApi) {
      setLoading(false);
      return;
    }
    let active = true;
    (async () => {
      try {
        const res = await adminApi.getCollections();
        if (active) setCollections(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load collections.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi]);

  function openCreate() {
    setEditing(null);
    setName("");
    setSlug("");
    setTagline("");
    setStatus("Active");
    setModalOpen(true);
  }

  function openEdit(col) {
    setEditing(col);
    setName(col.name || "");
    setSlug(col.slug || "");
    setTagline(col.tagline || "");
    setStatus(col.status || "Active");
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const cleanName = toProperCase(name);
    const cleanSlug = slugify(slug.trim() || cleanName);
    if (cleanName.length < 2 || !cleanSlug) {
      toast.error("Enter a valid collection name.");
      return;
    }
    if (!liveApi) {
      toast.info("Connect the live backend API to save collections.");
      return;
    }
    setSaving(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in first.");
      const payload = {
        name: cleanName,
        slug: cleanSlug,
        tagline: tagline.trim(),
        status,
      };
      if (editing) {
        const id = editing._id || editing.id || editing.slug;
        const res = await adminApi.updateCollection(id, payload, token);
        const updated = res?.data || { ...editing, ...payload };
        setCollections((prev) =>
          prev.map((c) => ((c._id || c.id || c.slug) === id ? updated : c))
        );
        toast.success("Collection updated");
      } else {
        const res = await adminApi.createCollection(payload, token);
        if (res?.data) setCollections((prev) => [res.data, ...prev]);
        toast.success("Collection created");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message || "Could not save collection.");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleStatus(col) {
    if (!liveApi) return;
    const nextStatus = col.status === "Hidden" ? "Active" : "Hidden";
    const id = col._id || col.id || col.slug;
    try {
      const token = await getValidAccessToken();
      if (!token) return;
      await adminApi.updateCollection(id, { status: nextStatus }, token);
      setCollections((prev) =>
        prev.map((c) => ((c._id || c.id || c.slug) === id ? { ...c, status: nextStatus } : c))
      );
      toast.success(`${col.name} set to ${nextStatus}`);
    } catch (err) {
      toast.error(err.message || "Could not update collection status.");
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return collections.filter((c) => {
      if (statusFilter !== "all" && (c.status || "Active") !== statusFilter) return false;
      if (q) {
        const hay = `${c.name || ""} ${c.slug || ""} ${c.tagline || ""}`.toLowerCase();
        if (!matchesSmartSearch(hay, q)) return false;
      }
      return true;
    });
  }, [collections, statusFilter, query]);

  const activeCount = collections.filter((c) => (c.status || "Active") === "Active").length;
  const hiddenCount = collections.length - activeCount;

  return (
    <div className="min-w-0 max-w-full space-y-5 overflow-x-clip">
      <AdminPageHeader
        title="Collections"
        description="Manage curated storefront collections like New Arrivals, Best Sellers, and Kids' Edit."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors active:scale-[0.98] hover:bg-[#162857]"
          >
            <Plus className="size-4" />
            <span>New Collection</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <button
          type="button"
          aria-pressed={statusFilter === "all"}
          onClick={() => setStatusFilter("all")}
          className="cursor-pointer rounded-2xl text-left transition-transform active:scale-[0.99]"
        >
          <KpiCard
            label="Total"
            value={collections.length}
            hint="All collections"
            icon={Layers}
            tone="navy"
            loading={loading}
            className={
              statusFilter === "all"
                ? "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15"
                : "hover:border-[#0D1A3D]/40"
            }
          />
        </button>
        <button
          type="button"
          aria-pressed={statusFilter === "Active"}
          onClick={() => setStatusFilter(statusFilter === "Active" ? "all" : "Active")}
          className="cursor-pointer rounded-2xl text-left transition-transform active:scale-[0.99]"
        >
          <KpiCard
            label="Active"
            value={activeCount}
            hint="Live on storefront"
            icon={CheckCircle2}
            tone="emerald"
            loading={loading}
            className={
              statusFilter === "Active"
                ? "border-emerald-600 ring-2 ring-emerald-500/20"
                : "hover:border-emerald-400"
            }
          />
        </button>
        <button
          type="button"
          aria-pressed={statusFilter === "Hidden"}
          onClick={() => setStatusFilter(statusFilter === "Hidden" ? "all" : "Hidden")}
          className="col-span-2 cursor-pointer rounded-2xl text-left transition-transform active:scale-[0.99] sm:col-span-1"
        >
          <KpiCard
            label="Hidden"
            value={hiddenCount}
            hint="Draft or paused"
            icon={EyeOff}
            tone="amber"
            loading={loading}
            className={
              statusFilter === "Hidden"
                ? "border-amber-500 ring-2 ring-amber-500/20"
                : "hover:border-amber-400"
            }
          />
        </button>
      </div>

      <AdminFilterPanel
        ariaLabel="Filter collections"
        tabAriaLabel="Collection status"
        loading={loading}
        activeTab={statusFilter}
        onTabChange={setStatusFilter}
        tabs={[
          { id: "all", label: "All", count: collections.length, dot: null },
          { id: "Active", label: "Active", count: activeCount, dot: "bg-emerald-500" },
          { id: "Hidden", label: "Hidden", count: hiddenCount, dot: "bg-slate-400" },
        ]}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search collections"
        searchAriaLabel="Search collections"
        summary={
          loading ? (
            "Loading collections…"
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "collection" : "collections"}
            </>
          )
        }
        chips={[
          statusFilter !== "all" && {
            key: "status",
            label: statusFilter,
            clear: () => setStatusFilter("all"),
          },
          query.trim() && {
            key: "query",
            label: `“${query.trim()}”`,
            clear: () => setQuery(""),
          },
        ]}
        onClearAll={() => {
          setStatusFilter("all");
          setQuery("");
        }}
      />

      <div className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
        {loading ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-[#F4F6FA]" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Layers className="mx-auto size-8 text-[#94A3B8]" />
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">No collections found</p>
            <p className="mt-1 text-xs text-[#64748B]">Create your first curated collection to group products on the storefront.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[#EDF1F7]">
            {filtered.map((col) => {
              const id = col._id || col.id || col.slug;
              return (
                <li
                  key={id}
                  className="flex flex-col gap-3 p-4 transition-colors hover:bg-[#F8FAFD] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-sm font-semibold text-[#0D1A3D]">{col.name}</p>
                      <StatusBadge status={col.status || "Active"} />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-[#64748B]">
                      <span className="font-mono">/collections/{col.slug}</span>
                      {col.tagline ? ` · ${col.tagline}` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/collections/${col.slug}`}
                      target="_blank"
                      className="inline-flex h-9 items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                    >
                      <span>View</span>
                      <ExternalLink className="size-3" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEdit(col)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-xs font-semibold text-[#0D1A3D] active:scale-[0.98] hover:border-[#0D1A3D]"
                    >
                      <Pencil className="size-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleStatus(col)}
                      className="inline-flex h-9 cursor-pointer items-center rounded-full border border-[#EADCC0] bg-[#FEFBF3] px-3 text-xs font-semibold text-[#8E6514] active:scale-[0.98] hover:bg-[#FAF1DA]"
                    >
                      {col.status === "Hidden" ? "Activate" : "Hide"}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <DialogPrimitive.Root open={modalOpen} onOpenChange={setModalOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55" />
          <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-2xl focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,480px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0">
            <form onSubmit={handleSave}>
              <div className="relative bg-[#0D1A3D] px-5 pb-4 pt-2.5 text-white sm:px-6 sm:py-5">
                <span aria-hidden="true" className="mx-auto mb-2.5 block h-1 w-10 rounded-full bg-white/25 sm:hidden" />
                <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                  {editing ? `Edit ${editing.name}` : "New Collection"}
                </DialogPrimitive.Title>
                <DialogPrimitive.Close
                  aria-label="Close modal"
                  className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/20"
                >
                  <X className="size-4" />
                </DialogPrimitive.Close>
              </div>
              <div className="space-y-4 p-5 sm:p-6">
                <div>
                  <label htmlFor="col-name" className="block text-xs font-semibold text-[#0D1A3D]">Name</label>
                  <input
                    id="col-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editing) setSlug(slugify(e.target.value));
                    }}
                    placeholder="e.g. Holiday Edit"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm text-[#0D1A3D]"
                  />
                </div>
                <div>
                  <label htmlFor="col-slug" className="block text-xs font-semibold text-[#0D1A3D]">URL Slug</label>
                  <input
                    id="col-slug"
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(slugify(e.target.value))}
                    placeholder="holiday-edit"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 font-mono text-base sm:text-sm text-[#0D1A3D]"
                  />
                </div>
                <div>
                  <label htmlFor="col-tag" className="block text-xs font-semibold text-[#0D1A3D]">Tagline</label>
                  <input
                    id="col-tag"
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Short line shown on the collection page"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm text-[#0D1A3D]"
                  />
                </div>
                <div>
                  <label htmlFor="col-status" className="block text-xs font-semibold text-[#0D1A3D]">Status</label>
                  <Select
                    id="col-status"
                    value={status}
                    onValueChange={setStatus}
                    className="mt-1.5"
                    options={[
                      { value: "Active", label: "Active", dot: "bg-emerald-500" },
                      { value: "Hidden", label: "Hidden", dot: "bg-amber-500" },
                    ]}
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-[#E5EBF3] bg-[#F6F8FB] px-5 py-3.5 sm:px-6">
                <Button type="button" variant="outlineWhite" shape="pill" onClick={() => setModalOpen(false)} className="h-10 px-4 text-xs normal-case tracking-normal">
                  Cancel
                </Button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-10 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-6 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-60"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Collection"}
                </button>
              </div>
            </form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
