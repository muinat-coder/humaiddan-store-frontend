"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  CheckCircle2,
  ExternalLink,
  FolderTree,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, commerceApi, isApiConfigured } from "@/lib/api-client";
import { isAbortError, uploadCatalogImageToCloudinary } from "@/lib/upload-client";
import { categories as DEFAULT_CATEGORIES } from "@/mocks/categories";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { slugify } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { ImageUploader } from "@/components/ui/image-uploader";
import { UploadProgress } from "@/components/ui/upload-progress";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

const STATUS_TABS = [
  { id: "all", label: "All", activeClass: "bg-[#0D1A3D] text-white" },
  { id: "Active", label: "Active", activeClass: "bg-emerald-700 text-white" },
  { id: "Hidden", label: "Hidden", activeClass: "bg-slate-700 text-white" },
  { id: "Featured", label: "Featured", activeClass: "bg-[#8E6514] text-white" },
];

export default function AdminCategoriesPage() {
  const { categories: mockCategories, addCategory } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [categories, setCategories] = useState(
    liveApi ? [] : mockCategories.length ? mockCategories : DEFAULT_CATEGORIES
  );
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(liveApi);
  const [syncing, setSyncing] = useState(false);
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");

  // Modal state (Create / Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formSubs, setFormSubs] = useState("");
  const [formStatus, setFormStatus] = useState("Active");
  const [formFeatured, setFormFeatured] = useState(true);
  const [formSortOrder, setFormSortOrder] = useState("0");
  const [imageUpload, setImageUpload] = useState(null);
  const [imageProgress, setImageProgress] = useState(null);
  const [imageUploadState, setImageUploadState] = useState({
    status: "idle",
    progress: 0,
    error: "",
  });
  const imageAbortRef = useRef(null);
  const [saving, setSaving] = useState(false);
  const [togglingFeaturedId, setTogglingFeaturedId] = useState("");

  const loadData = useCallback(async () => {
    if (!liveApi) return;
    setLoading(true);
    try {
      const token = await getValidAccessToken();
      const [catRes, prodRes] = await Promise.all([
        token
          ? adminApi.getCategoriesAdmin(token).catch(() => adminApi.getCategories())
          : adminApi.getCategories(),
        token
          ? adminApi.getProductsAdmin(token).catch(() => ({ data: [] }))
          : adminApi.getProducts().catch(() => ({ data: [] })),
      ]);
      setCategories(Array.isArray(catRes?.data) ? catRes.data : []);
      setProducts(Array.isArray(prodRes?.data) ? prodRes.data : []);
    } catch (err) {
      toast.error(err.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, [liveApi, getValidAccessToken]);

  async function handleToggleFeatured(cat) {
    const id = cat._id || cat.id || cat.slug;
    const nextFeatured = !cat.featured;
    if (!liveApi) {
      setCategories((prev) =>
        prev.map((c) =>
          (c._id || c.id || c.slug) === id ? { ...c, featured: nextFeatured } : c
        )
      );
      toast.success(
        nextFeatured ? `${cat.name} featured on homepage` : `${cat.name} removed from homepage`
      );
      return;
    }

    setTogglingFeaturedId(id);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in as an admin or staff member.");
      const res = await adminApi.updateCategory(id, { featured: nextFeatured }, token);
      const updated = res?.data || { ...cat, featured: nextFeatured };
      setCategories((prev) =>
        prev.map((c) => ((c._id || c.id || c.slug) === id ? updated : c))
      );
      toast.success(
        nextFeatured ? `${cat.name} featured on homepage` : `${cat.name} removed from homepage`
      );
    } catch (err) {
      toast.error(err.message || "Could not update featured status.");
    } finally {
      setTogglingFeaturedId("");
    }
  }

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Live product counts per category slug
  const productCountBySlug = useMemo(() => {
    const map = new Map();
    for (const p of products) {
      if (!p.categorySlug) continue;
      map.set(p.categorySlug, (map.get(p.categorySlug) || 0) + 1);
    }
    return map;
  }, [products]);

  // Compute missing default categories (out of the 10 built-in website categories)
  const missingDefaults = useMemo(() => {
    const existingSlugs = new Set(categories.map((c) => String(c.slug || "").toLowerCase()));
    return DEFAULT_CATEGORIES.filter((def) => !existingSlugs.has(def.slug.toLowerCase()));
  }, [categories]);

  const coveredDefaultCount = DEFAULT_CATEGORIES.length - missingDefaults.length;

  async function handleSyncDefaults() {
    if (missingDefaults.length === 0) {
      toast.success("All 10 default categories are already added.");
      return;
    }

    if (!liveApi) {
      const next = [...categories];
      for (const def of missingDefaults) {
        addCategory(def);
        next.push(def);
      }
      setCategories(next);
      toast.success(`Added ${missingDefaults.length} default categories`);
      return;
    }

    setSyncing(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in as an admin or staff member.");
      const created = [];
      for (let i = 0; i < missingDefaults.length; i += 1) {
        const def = missingDefaults[i];
        const idx = DEFAULT_CATEGORIES.findIndex((d) => d.slug === def.slug);
        const res = await adminApi.createCategory(
          {
            slug: def.slug,
            name: def.name,
            shortLabel: def.shortLabel || def.name,
            description: def.description || "",
            image: def.image || "",
            subcategories: def.subcategories || [],
            featured: Boolean(def.featured),
            status: def.status || "Active",
            sortOrder: idx >= 0 ? idx : categories.length + i,
          },
          token
        );
        if (res?.data) created.push(res.data);
      }
      setCategories((prev) => [...prev, ...created]);
      toast.success(`Synced ${created.length} default ${created.length === 1 ? "category" : "categories"}`);
    } catch (err) {
      toast.error(err.message || "Could not sync default categories.");
    } finally {
      setSyncing(false);
    }
  }

  function resetImageUploadState() {
    if (imageAbortRef.current) {
      imageAbortRef.current.abort();
      imageAbortRef.current = null;
    }
    setImageUpload(null);
    setImageProgress(null);
    setImageUploadState({ status: "idle", progress: 0, error: "" });
  }

  async function startCategoryImageUpload(fileData) {
    if (!fileData?.file) return;
    if (!liveApi) {
      setImageUpload(fileData);
      setImageUploadState({ status: "uploaded", progress: 100, error: "" });
      return;
    }

    if (imageAbortRef.current) {
      imageAbortRef.current.abort();
      imageAbortRef.current = null;
    }
    const previousUploadId = imageUpload?.uploaded?.id || "";
    const controller = new AbortController();
    imageAbortRef.current = controller;
    setImageUpload({ ...fileData, uploaded: null, uploadedBytes: 0 });
    setImageUploadState({ status: "uploading", progress: 0, error: "" });

    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Sign in as an admin or staff member to upload.");
      const uploaded = await uploadCatalogImageToCloudinary(fileData.file, {
        purpose: "category",
        accessToken: token,
        signal: controller.signal,
        onProgress: (pct) => {
          if (imageAbortRef.current === controller) {
            setImageUploadState({ status: "uploading", progress: pct, error: "" });
          }
        },
      });
      if (imageAbortRef.current !== controller) return;
      imageAbortRef.current = null;
      setImageUpload({
        ...fileData,
        uploaded,
        uploadedBytes: uploaded.bytes || fileData.size,
      });
      setImageUploadState({ status: "uploaded", progress: 100, error: "" });
      toast.success("Cover photo uploaded");

      if (previousUploadId && previousUploadId !== uploaded.id) {
        commerceApi.deleteMyUpload(previousUploadId, token).catch(() => {});
      }
    } catch (err) {
      if (imageAbortRef.current !== controller) return;
      imageAbortRef.current = null;
      if (isAbortError(err)) {
        setImageUploadState({ status: "cancelled", progress: 0, error: "" });
      } else {
        const message = err?.message || "Could not upload cover photo.";
        setImageUploadState({ status: "error", progress: 0, error: message });
        toast.error(message);
      }
    }
  }

  function handleCancelCategoryImage() {
    if (imageAbortRef.current) {
      imageAbortRef.current.abort();
      imageAbortRef.current = null;
    }
    setImageUploadState({ status: "cancelled", progress: 0, error: "" });
  }

  async function handleDeleteCategoryImage() {
    handleCancelCategoryImage();
    const uploadId = imageUpload?.uploaded?.id || "";
    setImageUpload(null);
    setImageUploadState({ status: "idle", progress: 0, error: "" });
    if (uploadId && liveApi) {
      try {
        const token = await getValidAccessToken();
        if (token) await commerceApi.deleteMyUpload(uploadId, token);
      } catch {
        // Non-blocking cleanup
      }
    }
  }

  function openCreateModal() {
    setEditing(null);
    setFormName("");
    setFormSlug("");
    setFormDesc("");
    setFormSubs("");
    setFormStatus("Active");
    setFormFeatured(true);
    setFormSortOrder(String(categories.length));
    resetImageUploadState();
    setModalOpen(true);
  }

  function openEditModal(cat) {
    setEditing(cat);
    setFormName(cat.name || "");
    setFormSlug(cat.slug || "");
    setFormDesc(cat.description || "");
    setFormSubs(Array.isArray(cat.subcategories) ? cat.subcategories.join(", ") : "");
    setFormStatus(cat.status || "Active");
    setFormFeatured(Boolean(cat.featured));
    setFormSortOrder(String(cat.sortOrder ?? 0));
    resetImageUploadState();
    setModalOpen(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const trimmedName = formName.trim();
    if (!trimmedName) {
      toast.error("Enter a category name.");
      return;
    }

    const parsedSubs = formSubs
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      name: trimmedName,
      shortLabel: trimmedName,
      slug: (editing ? formSlug : slugify(formSlug || trimmedName)).toLowerCase(),
      description: formDesc.trim() || "Curated wholesale category.",
      subcategories: parsedSubs,
      status: formStatus,
      featured: formFeatured,
      sortOrder: Math.max(0, Number(formSortOrder) || 0),
    };

    if (!liveApi) {
      if (editing) {
        setCategories((prev) =>
          prev.map((c) =>
            (c.id || c.slug) === (editing.id || editing.slug) ? { ...c, ...payload } : c
          )
        );
        toast.success("Category updated");
      } else {
        addCategory(payload);
        setCategories((prev) => [...prev, { ...payload, id: `cat-${Date.now()}` }]);
        toast.success("Category created");
      }
      setModalOpen(false);
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in as an admin or staff member.");

      if (imageUploadState.status === "uploading") {
        throw new Error("Please wait for the cover photo upload to finish.");
      }
      if (imageUpload?.uploaded?.secureUrl) {
        payload.image = imageUpload.uploaded.secureUrl;
        payload.imagePublicId = imageUpload.uploaded.publicId;
      } else if (imageUpload?.file) {
        setImageProgress(0);
        const uploaded = await uploadCatalogImageToCloudinary(imageUpload.file, {
          purpose: "category",
          accessToken: token,
          onProgress: setImageProgress,
        });
        setImageProgress(null);
        payload.image = uploaded.secureUrl;
        payload.imagePublicId = uploaded.publicId;
      } else if (editing?.image) {
        payload.image = editing.image;
      }

      if (editing) {
        const res = await adminApi.updateCategory(editing._id || editing.id || editing.slug, payload, token);
        const updated = res?.data || { ...editing, ...payload };
        setCategories((prev) =>
          prev.map((c) =>
            (c._id || c.id || c.slug) === (editing._id || editing.id || editing.slug) ? updated : c
          )
        );
        toast.success("Category updated & storefront refreshed");
      } else {
        const res = await adminApi.createCategory(payload, token);
        if (res?.data) setCategories((prev) => [...prev, res.data]);
        toast.success("Category created & storefront updated");
      }
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message || "Could not save category.");
    } finally {
      setImageProgress(null);
      setSaving(false);
    }
  }

  const metrics = useMemo(() => {
    const total = categories.length;
    const active = categories.filter((c) => (c.status || "Active") === "Active").length;
    const totalSubs = categories.reduce(
      (sum, c) => sum + (Array.isArray(c.subcategories) ? c.subcategories.length : 0),
      0
    );
    return { total, active, coveredDefaultCount, totalSubs };
  }, [categories, coveredDefaultCount]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...categories]
      .sort((a, b) => Number(a.sortOrder ?? 0) - Number(b.sortOrder ?? 0) || String(a.name).localeCompare(String(b.name)))
      .filter((c) => {
        if (statusFilter === "Active" && (c.status || "Active") !== "Active") return false;
        if (statusFilter === "Hidden" && c.status !== "Hidden") return false;
        if (statusFilter === "Featured" && !c.featured) return false;
        if (q) {
          const hay = [c.name, c.slug, c.description, ...(c.subcategories || [])]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [categories, statusFilter, query]);

  const defaultSlugSet = useMemo(
    () => new Set(DEFAULT_CATEGORIES.map((d) => d.slug)),
    []
  );

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Categories"
        description="Manage the 10 core wholesale categories, cover photos, subcategories, and storefront navigation."
        actions={
          <>
            {missingDefaults.length > 0 && (
              <button
                type="button"
                disabled={syncing}
                onClick={handleSyncDefaults}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-[#E6CFA0] bg-[#FEF8EA] px-4 text-xs font-semibold text-[#8E6514] transition-colors hover:bg-[#FDEFC9] disabled:opacity-60"
              >
                <RefreshCw
                  className={`size-3.5 ${syncing ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>
                  {syncing
                    ? "Syncing..."
                    : `Sync ${missingDefaults.length} missing default${missingDefaults.length === 1 ? "" : "s"}`}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857]"
            >
              <Plus className="size-4" aria-hidden="true" />
              <span>Add Category</span>
            </button>
          </>
        }
      />

      {/* 4 Colorful KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Total Categories</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
              <FolderTree className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {metrics.total}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Storefront catalog sections</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Active Live</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {metrics.active}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Shown in header & shop</p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Default Categories</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Sparkles className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {metrics.coveredDefaultCount}
            <span className="ml-1 font-sans text-xs font-medium text-[#64748B]">
              / {DEFAULT_CATEGORIES.length}
            </span>
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">
            {missingDefaults.length === 0 ? "All 10 defaults active" : `${missingDefaults.length} missing`}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[12.5px] font-medium leading-snug text-[#5B6C84]">Subcategories</p>
            <span className="flex size-9 items-center justify-center rounded-xl bg-[#FEF8EA] text-[#8E6514]">
              <Layers className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-3 font-display text-[1.6rem] font-semibold leading-none tracking-[-0.028em] text-[#0D1A3D] tabular-nums sm:text-[1.85rem]">
            {metrics.totalSubs}
          </p>
          <p className="mt-2.5 text-xs leading-snug text-[#64748B]">Nested filter tags</p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.id === "all"
                ? categories.length
                : tab.id === "Featured"
                  ? categories.filter((c) => c.featured).length
                  : categories.filter((c) => (c.status || "Active") === tab.id).length;
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? tab.activeClass
                    : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-[#F4F7FC] text-[#4A607A]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search categories or tags…"
            className="h-10 w-full rounded-full border border-[#E3EAF4] bg-[#F8FAFC] pl-10 pr-9 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-200/70 hover:text-[#0D1A3D]"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Category Cards Grid */}
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E3EAF4] bg-white px-6 py-14 text-center">
          <FolderTree className="mx-auto size-8 text-[#94A3B8]" strokeWidth={1.5} />
          <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
            No categories found
          </p>
          <p className="mt-1 text-xs text-[#64748B]">
            Sync the 10 default website categories or create a custom category.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c) => {
            const count = productCountBySlug.get(c.slug) ?? c.productCount ?? 0;
            const isDefault = defaultSlugSet.has(c.slug);
            return (
              <article
                key={c.id || c.slug}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFD8E6] hover:shadow-[0_14px_32px_-18px_rgba(13,26,61,0.18)]"
              >
                {/* Cover Image (click to edit) */}
                <button
                  type="button"
                  onClick={() => openEditModal(c)}
                  className="relative block aspect-[16/9] w-full cursor-pointer overflow-hidden bg-[#F4F6FA] text-left focus:outline-none"
                >
                  {c.image ? (
                    <img
                      src={c.image}
                      alt={c.name}
                      className="size-full object-cover object-[50%_22%] transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-[#EEF2FA] text-[#0D1A3D]">
                      <FolderTree className="size-8 opacity-40" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 bg-gradient-to-b from-black/45 to-transparent p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {c.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0D1A3D]/90 px-2.5 py-0.5 text-[10px] font-semibold text-[#EAD08B] backdrop-blur-xs">
                          <Sparkles className="size-2.5" aria-hidden="true" />
                          <span>Featured</span>
                        </span>
                      )}
                      {isDefault && (
                        <span className="rounded-full bg-white/92 px-2 py-0.5 text-[10px] font-semibold text-[#0D1A3D]">
                          Default
                        </span>
                      )}
                    </div>
                    <StatusBadge status={c.status || "Active"} />
                  </div>
                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-[#0D1A3D]/85 px-2.5 py-1 text-[10.5px] font-semibold text-white opacity-0 shadow-xs backdrop-blur-xs transition-opacity group-hover:opacity-100">
                    <Pencil className="size-3" aria-hidden="true" />
                    <span>Edit photo &amp; details</span>
                  </span>
                </button>

                {/* Content */}
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="truncate font-display text-lg font-semibold text-[#0D1A3D]">
                        {c.name}
                      </h2>
                      <p className="mt-0.5 font-mono text-[11px] text-[#64748B]">
                        /categories/{c.slug}
                      </p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#EEF2FA] px-2.5 py-1 text-[11px] font-semibold text-[#0D1A3D] tabular-nums">
                      <Tag className="size-3 text-[#64748B]" aria-hidden="true" />
                      <span>
                        {count} {count === 1 ? "item" : "items"}
                      </span>
                    </span>
                  </div>

                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#526071]">
                    {c.description || "Curated wholesale category."}
                  </p>

                  {c.subcategories?.length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {c.subcategories.map((sub) => (
                        <span
                          key={sub}
                          className="rounded-full border border-[#E5EBF3] bg-[#F8FAFC] px-2.5 py-0.5 text-[10.5px] font-medium text-[#475569]"
                        >
                          {sub}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F7] pt-4">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(c)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                      >
                        <Pencil className="size-3" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      <button
                        type="button"
                        disabled={togglingFeaturedId === (c._id || c.id || c.slug)}
                        onClick={() => void handleToggleFeatured(c)}
                        className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border px-3 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                          c.featured
                            ? "border-[#D9A73A]/45 bg-[#FEF8EA] text-[#8E6514] hover:bg-[#FBEEC8]"
                            : "border-[#E3EAF4] bg-[#F8FAFC] text-[#64748B] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                        }`}
                      >
                        <Sparkles className="size-3" aria-hidden="true" />
                        <span>{c.featured ? "Featured" : "Feature"}</span>
                      </button>
                    </div>

                    <Link
                      href={`/categories/${c.slug}`}
                      target="_blank"
                      className="inline-flex h-8 items-center gap-1 text-xs font-semibold text-sky-700 hover:underline"
                    >
                      <span>View live</span>
                      <ExternalLink className="size-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create / Edit Category Modal */}
      <DialogPrimitive.Root open={modalOpen} onOpenChange={setModalOpen}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[min(94vw,540px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-[#DCE3EE] bg-white shadow-2xl focus:outline-none">
            <form onSubmit={handleSave}>
              <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
                <DialogPrimitive.Title className="font-display text-lg font-semibold text-white">
                  {editing ? `Edit Category: ${editing.name}` : "Add New Category"}
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-xs text-white/70">
                  Update display details, subcategories, featured placement, and cover image.
                </DialogPrimitive.Description>
                <DialogPrimitive.Close
                  aria-label="Close modal"
                  className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 hover:bg-white/10 hover:text-white"
                >
                  <X className="size-4" />
                </DialogPrimitive.Close>
              </div>

              <div className="space-y-4 p-6">
                {/* Cover Photo right at the top for fast editing */}
                <div className="space-y-2.5">
                  {editing?.image && !imageUpload && (
                    <div className="flex items-center gap-3 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-2.5">
                      <img
                        src={editing.image}
                        alt={editing.name}
                        className="h-14 w-24 shrink-0 rounded-lg object-cover ring-1 ring-[#DCE3EE]"
                      />
                      <div className="min-w-0 text-xs">
                        <p className="font-semibold text-[#0D1A3D]">Current cover image</p>
                        <p className="mt-0.5 text-[#64748B]">
                          Upload a new photo below to replace it instantly.
                        </p>
                      </div>
                    </div>
                  )}

                  <ImageUploader
                    id="cat-image"
                    label={editing?.image ? "Replace Cover Photo" : "Cover Photo"}
                    hint="Max 5 MB. Uploads automatically to Cloudinary."
                    maxSizeMB={5}
                    value={imageUpload}
                    uploadState={imageUploadState}
                    onChange={(fileData) => {
                      if (!fileData) {
                        void handleDeleteCategoryImage();
                        return;
                      }
                      void startCategoryImageUpload(fileData);
                    }}
                    onDelete={handleDeleteCategoryImage}
                    onCancel={handleCancelCategoryImage}
                    onRetry={() => imageUpload?.file && startCategoryImageUpload(imageUpload)}
                    disabled={saving}
                    compress={!liveApi}
                    aspectClass="aspect-[16/9] max-w-xs"
                  />
                  {imageProgress !== null && (
                    <UploadProgress label="Cover photo" value={imageProgress} />
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cat-name" className="block text-xs font-semibold text-[#0D1A3D]">
                      Category Name
                    </label>
                    <input
                      id="cat-name"
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => {
                        setFormName(e.target.value);
                        if (!editing) setFormSlug(slugify(e.target.value));
                      }}
                      placeholder="e.g. Ladies Dresses"
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="cat-slug" className="block text-xs font-semibold text-[#0D1A3D]">
                      URL Slug
                    </label>
                    <input
                      id="cat-slug"
                      type="text"
                      required
                      disabled={Boolean(editing)}
                      value={formSlug}
                      onChange={(e) => setFormSlug(slugify(e.target.value))}
                      placeholder="ladies-dresses"
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 font-mono text-xs text-[#0D1A3D] disabled:opacity-60 focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cat-desc" className="block text-xs font-semibold text-[#0D1A3D]">
                    Description
                  </label>
                  <textarea
                    id="cat-desc"
                    rows={3}
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                    placeholder="Short editorial description shown on the category banner."
                    className="mt-1.5 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cat-subs" className="block text-xs font-semibold text-[#0D1A3D]">
                    Subcategories <span className="font-normal text-[#64748B]">(comma-separated)</span>
                  </label>
                  <input
                    id="cat-subs"
                    type="text"
                    value={formSubs}
                    onChange={(e) => setFormSubs(e.target.value)}
                    placeholder="Midi Dresses, Evening Gowns, Pleated Styles"
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor="cat-status" className="block text-xs font-semibold text-[#0D1A3D]">
                      Status
                    </label>
                    <Select
                      id="cat-status"
                      value={formStatus}
                      onValueChange={setFormStatus}
                      size="md"
                      className="mt-1.5"
                      options={[
                        { value: "Active", label: "Active", dot: "bg-emerald-500" },
                        { value: "Hidden", label: "Hidden", dot: "bg-slate-400" },
                      ]}
                    />
                  </div>
                  <div>
                    <label htmlFor="cat-sort" className="block text-xs font-semibold text-[#0D1A3D]">
                      Sort Order
                    </label>
                    <input
                      id="cat-sort"
                      type="number"
                      min="0"
                      value={formSortOrder}
                      onChange={(e) => setFormSortOrder(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#0D1A3D] tabular-nums"
                    />
                  </div>
                  <div className="flex items-end pb-1.5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#0D1A3D]">
                      <input
                        type="checkbox"
                        checked={formFeatured}
                        onChange={(e) => setFormFeatured(e.target.checked)}
                        className="size-4 rounded border-[#CBD5E1] accent-[#0D1A3D]"
                      />
                      <span>Featured on home</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
                <Button
                  type="button"
                  variant="outlineWhite"
                  size="sm"
                  shape="pill"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </Button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-60"
                >
                  {saving ? "Saving..." : editing ? "Save Changes" : "Create Category"}
                </button>
              </div>
            </form>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </div>
  );
}
