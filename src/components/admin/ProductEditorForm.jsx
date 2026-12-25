"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Eye,
  Images,
  Layers,
  Package,
  Save,
  Sparkles,
  Tag,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { uploadCatalogImageToCloudinary } from "@/lib/upload-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira, slugify } from "@/lib/format";
import { colorTokens } from "@/styles/colors";
import {
  ProductGalleryManager,
  createGalleryItemFromExisting,
} from "@/components/admin/ProductGalleryManager";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { UploadProgress } from "@/components/ui/upload-progress";

const COMMON_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Mixed", "One Size"];
const BADGE_PRESETS = ["New Arrival", "Fast Seller", "Best Seller", "Limited Stock", "Top Pick"];

export function ProductEditorForm({ mode = "create", initialProduct = null }) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(initialProduct);
  const {
    categories: mockCategories,
    collections: mockCollections,
    addProduct: addMockProduct,
    updateProduct: updateMockProduct,
  } = useAdminStore();
  const role = useSessionStore((state) => state.role);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const isStaff = role === "staff";
  const liveApi = isApiConfigured();

  const [categories, setCategories] = useState(liveApi ? [] : mockCategories);
  const [collections, setCollections] = useState(liveApi ? [] : mockCollections);

  // Form fields
  const [name, setName] = useState(initialProduct?.name || "");
  const [sku, setSku] = useState(initialProduct?.sku || "");
  const [categorySlug, setCategorySlug] = useState(initialProduct?.categorySlug || "");
  const [subcategory, setSubcategory] = useState(initialProduct?.subcategory || "");
  const [selectedCollections, setSelectedCollections] = useState(
    Array.isArray(initialProduct?.collections)
      ? initialProduct.collections
      : isEdit
        ? []
        : ["new-arrivals"]
  );
  const [retailPrice, setRetailPrice] = useState(
    String(initialProduct?.retailPrice ?? (isEdit ? 0 : 18000))
  );
  const [compareAtPrice, setCompareAtPrice] = useState(
    initialProduct?.compareAtPrice != null ? String(initialProduct.compareAtPrice) : ""
  );
  const [wholesalePrice, setWholesalePrice] = useState(
    String(initialProduct?.wholesalePrice ?? (isEdit ? 0 : 13500))
  );
  const [bundleSize, setBundleSize] = useState(String(initialProduct?.bundleSize || 10));
  const [moq, setMoq] = useState(String(initialProduct?.moq || 1));
  const [totalStock, setTotalStock] = useState(String(initialProduct?.totalStock ?? (isEdit ? 0 : 40)));
  const [stockStatus, setStockStatus] = useState(initialProduct?.stockStatus || "In Stock");
  const [status, setStatus] = useState(initialProduct?.status || "Active");
  const [badge, setBadge] = useState(initialProduct?.badge || "");
  const [sizes, setSizes] = useState(
    Array.isArray(initialProduct?.sizes) && initialProduct.sizes.length
      ? initialProduct.sizes
      : ["S", "M", "L"]
  );
  const [fabric, setFabric] = useState(initialProduct?.fabric || "");
  const [care, setCare] = useState(initialProduct?.care || "");
  const [description, setDescription] = useState(initialProduct?.description || "");

  // Multi-image gallery initialized strictly aligned with existing images & imagePublicIds
  const [gallery, setGallery] = useState(() => {
    const imgs = Array.isArray(initialProduct?.images) ? initialProduct.images : [];
    const pids = Array.isArray(initialProduct?.imagePublicIds)
      ? initialProduct.imagePublicIds
      : [];
    return imgs.map((url, idx) => createGalleryItemFromExisting(url, pids[idx] || "", idx));
  });

  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!liveApi) {
      if (!categorySlug && mockCategories[0]?.slug) setCategorySlug(mockCategories[0].slug);
      return;
    }
    let active = true;
    Promise.all([adminApi.getCategories(), adminApi.getCollections()])
      .then(([catRes, colRes]) => {
        if (!active) return;
        const cats = catRes?.data || [];
        const cols = colRes?.data || [];
        setCategories(cats);
        setCollections(cols);
        setCategorySlug((prev) => prev || initialProduct?.categorySlug || cats[0]?.slug || "");
      })
      .catch(() => {
        if (!active) return;
        setCategories(mockCategories);
        setCollections(mockCollections);
      });
    return () => {
      active = false;
    };
  }, [liveApi, mockCategories, mockCollections, initialProduct?.categorySlug, categorySlug]);

  const pricingPreview = useMemo(() => {
    const base = Number(retailPrice) || 0;
    const ws = Number(wholesalePrice) || 0;
    const pieces = Math.max(1, Number(bundleSize) || 10);
    const perPiece = Math.round(base / pieces);
    const wsPerPiece = Math.round(ws / pieces);
    const wsDiscountPct = base > ws && base > 0 ? Math.round(((base - ws) / base) * 100) : 0;
    return { base, ws, pieces, perPiece, wsPerPiece, wsDiscountPct };
  }, [retailPrice, wholesalePrice, bundleSize]);

  const matchedCategory = categories.find((c) => c.slug === categorySlug);
  const coverUrl = gallery[0]?.url || "/images/cat-kids-wear.jpg";
  const computedSlug = isEdit ? initialProduct.slug : slugify(name || "product-slug");

  function toggleSize(size) {
    setSizes((prev) =>
      prev.includes(size) ? prev.filter((s) => s !== size) : [...prev, size]
    );
  }

  function toggleCollection(slug) {
    setSelectedCollections((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedSku = sku.trim().toUpperCase();
    if (trimmedName.length < 2) {
      setError("Enter a product name.");
      return;
    }
    if (trimmedSku.length < 2) {
      setError("Enter a valid SKU code.");
      return;
    }
    if (!categorySlug) {
      setError("Select a product category.");
      return;
    }

    const basePayload = {
      name: trimmedName,
      sku: trimmedSku,
      categorySlug,
      categoryName: matchedCategory?.name || initialProduct?.categoryName || categorySlug,
      subcategory: subcategory.trim(),
      collections: selectedCollections,
      retailPrice: Math.max(0, Number(retailPrice) || 0),
      compareAtPrice: compareAtPrice.trim() ? Math.max(0, Number(compareAtPrice)) : null,
      wholesalePrice: Math.max(0, Number(wholesalePrice) || 0),
      moq: Math.max(1, Number(moq) || 1),
      bundleSize: Math.max(1, Number(bundleSize) || 10),
      totalStock: Math.max(0, Number(totalStock) || 0),
      stockStatus,
      status,
      badge: badge.trim() || null,
      sizes: sizes.length ? sizes : ["Mixed"],
      fabric: fabric.trim(),
      care: care.trim(),
      description: description.trim(),
    };

    if (!isEdit) {
      basePayload.slug = slugify(trimmedName);
      basePayload.colors = [{ name: "Assorted", hex: colorTokens.primary[500] }];
    }

    if (!liveApi) {
      const localImages = gallery.length
        ? gallery.map((g) => g.url)
        : ["/images/cat-kids-wear.jpg"];
      if (isEdit) {
        updateMockProduct(initialProduct.id, { ...basePayload, images: localImages });
        toast.success("Product updated");
      } else {
        addMockProduct({ ...basePayload, images: localImages, imagePublicIds: [] });
        toast.success("Product created");
      }
      router.push("/admin/products");
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in as an admin or staff member.");

      // Guard if any photo is still actively uploading or failed auto-upload
      if (gallery.some((g) => g.uploadStatus === "uploading")) {
        throw new Error("Please wait for all product photos to finish uploading.");
      }
      if (gallery.some((g) => g.uploadStatus === "error" || g.uploadStatus === "cancelled")) {
        throw new Error("Retry or remove any failed product photo before saving.");
      }

      // Preserve EXACT drag-and-drop gallery order (already auto-uploaded to Cloudinary)
      const finalImages = [];
      const finalPublicIds = [];

      for (const item of gallery) {
        if (item.isNew && item.file) {
          setUploadProgress({ label: item.name || "Photo", value: 0 });
          const uploaded = await uploadCatalogImageToCloudinary(item.file, {
            purpose: "product",
            accessToken: token,
            onProgress: (value) => setUploadProgress({ label: item.name || "Photo", value }),
          });
          finalImages.push(uploaded.secureUrl);
          finalPublicIds.push(uploaded.publicId);
        } else if (item.url) {
          finalImages.push(item.url);
          finalPublicIds.push(item.publicId || "");
        }
      }

      setUploadProgress(null);

      if (finalImages.length === 0) {
        basePayload.images = isEdit ? [] : ["/images/cat-kids-wear.jpg"];
        basePayload.imagePublicIds = [];
      } else {
        basePayload.images = finalImages;
        basePayload.imagePublicIds = finalPublicIds;
      }

      if (isEdit) {
        await adminApi.updateProduct(initialProduct._id || initialProduct.id, basePayload, token);
        toast.success("Product updated & storefront cache refreshed");
      } else {
        await adminApi.createProduct(basePayload, token);
        toast.success("Product published & storefront updated");
      }
      router.push("/admin/products");
    } catch (err) {
      setError(err.message || "Could not save product.");
      toast.error(err.message || "Could not save product.");
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  }

  async function handleDelete() {
    if (!isEdit) return;
    if (!window.confirm(`Delete "${initialProduct.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      if (liveApi) {
        const token = await getValidAccessToken();
        await adminApi.deleteProduct(initialProduct._id || initialProduct.id, token);
      }
      toast.success("Product deleted");
      router.push("/admin/products");
    } catch (err) {
      toast.error(err.message || "Could not delete product.");
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Products</span>
          </Link>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-[1.75rem]">
            {isEdit ? `Edit: ${initialProduct.name}` : "Add New Product"}
          </h1>
          <p className="mt-1 text-[13.5px] text-[#64748B]">
            {isEdit
              ? `SKU ${initialProduct.sku} - drag gallery photos to change storefront display order.`
              : "Upload multiple photos, drag them into the exact display order, and publish straight to the storefront."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEdit && initialProduct.slug && (
            <Button asChild variant="outlineWhite" size="sm" shape="pill">
              <Link href={`/products/${initialProduct.slug}`} target="_blank">
                <Eye className="size-3.5" aria-hidden="true" />
                <span>View live</span>
              </Link>
            </Button>
          )}
          {isEdit && !isStaff && (
            <button
              type="button"
              disabled={deleting}
              onClick={handleDelete}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>{deleting ? "Deleting..." : "Delete"}</span>
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-[#162857] disabled:opacity-60"
          >
            <Save className="size-3.5" aria-hidden="true" />
            <span>
              {uploadProgress ? `Uploading ${uploadProgress.label.toLowerCase()}…` : saving ? "Saving..." : isEdit ? "Save Changes" : "Publish Product"}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <FormAlert variant="error" message={error} onClose={() => setError("")} />
      )}

      {/* 2-Column Editorial Editor Layout */}
      <div className="grid items-start gap-6 xl:grid-cols-[1.55fr_0.85fr]">
        {/* Left Main Column */}
        <div className="space-y-6">
          {/* Card 1: Basic Information */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center gap-2.5 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
              <span className="flex size-8 items-center justify-center rounded-lg bg-[#EEF2FA] text-[#0D1A3D]">
                <Package className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                  Product Details
                </h2>
                <p className="text-[11.5px] text-[#64748B]">Name, SKU, category, and bundle description</p>
              </div>
            </div>

            <div className="grid gap-5 p-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="pe-name" className="block text-xs font-semibold text-[#0D1A3D]">
                  Product Name
                </label>
                <input
                  id="pe-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Adult Straight Leg Denim Jeans Bundle"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                />
                <p className="mt-1 text-[11px] text-[#64748B]">
                  URL slug: <span className="font-mono text-[#0D1A3D]">/products/{computedSlug}</span>
                </p>
              </div>

              <div>
                <label htmlFor="pe-sku" className="block text-xs font-semibold text-[#0D1A3D]">
                  SKU Code
                </label>
                <input
                  id="pe-sku"
                  type="text"
                  required
                  value={sku}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  placeholder="HMD-AJ-901"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 font-mono text-sm uppercase text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                />
              </div>

              <div>
                <label htmlFor="pe-cat" className="block text-xs font-semibold text-[#0D1A3D]">
                  Category
                </label>
                <select
                  id="pe-cat"
                  required
                  value={categorySlug}
                  onChange={(e) => setCategorySlug(e.target.value)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-medium text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                >
                  {categories.map((cat) => (
                    <option key={cat.id || cat.slug} value={cat.slug}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pe-sub" className="block text-xs font-semibold text-[#0D1A3D]">
                  Subcategory <span className="font-normal text-[#64748B]">(optional)</span>
                </label>
                <input
                  id="pe-sub"
                  type="text"
                  value={subcategory}
                  onChange={(e) => setSubcategory(e.target.value)}
                  placeholder="e.g. Denim, Casual Dresses, Tops"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pe-desc" className="block text-xs font-semibold text-[#0D1A3D]">
                  Bundle Description
                </label>
                <textarea
                  id="pe-desc"
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe fabric quality, mix of styles, fit, and why boutique owners love stocking this bundle..."
                  className="mt-1.5 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-3 text-sm leading-relaxed text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Multi-Photo Drag-and-Drop Gallery */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center justify-between gap-3 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                  <Images className="size-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                    Photos & Display Order
                  </h2>
                  <p className="text-[11.5px] text-[#64748B]">
                    Upload multiple images and drag them into the exact storefront order
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
                {gallery.length} {gallery.length === 1 ? "photo" : "photos"}
              </span>
            </div>
            <div className="p-6">
              <ProductGalleryManager items={gallery} onChange={setGallery} />
              {uploadProgress && (
                <div className="mt-4">
                  <UploadProgress label={uploadProgress.label} value={uploadProgress.value} />
                </div>
              )}
            </div>
          </section>

          {/* Card 3: Pricing & Bundle Economics */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center gap-2.5 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <Tag className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                  Bundle Pricing & Counts
                </h2>
                <p className="text-[11.5px] text-[#64748B]">
                  Set standard bundle price, distributor trade price, and pieces per bundle
                </p>
              </div>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="pe-retail" className="block text-xs font-semibold text-[#0D1A3D]">
                    Bundle Base Price (₦)
                  </label>
                  <input
                    id="pe-retail"
                    type="number"
                    min="0"
                    required
                    value={retailPrice}
                    onChange={(e) => setRetailPrice(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pe-ws" className="block text-xs font-semibold text-[#0D1A3D]">
                    Wholesale Unit Price (₦)
                  </label>
                  <input
                    id="pe-ws"
                    type="number"
                    min="0"
                    required
                    value={wholesalePrice}
                    onChange={(e) => setWholesalePrice(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pe-compare" className="block text-xs font-semibold text-[#0D1A3D]">
                    Compare-at Price <span className="font-normal text-[#64748B]">(opt.)</span>
                  </label>
                  <input
                    id="pe-compare"
                    type="number"
                    min="0"
                    value={compareAtPrice}
                    onChange={(e) => setCompareAtPrice(e.target.value)}
                    placeholder="e.g. 22000"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] tabular-nums placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pe-bundle" className="block text-xs font-semibold text-[#0D1A3D]">
                    Pieces per Bundle
                  </label>
                  <input
                    id="pe-bundle"
                    type="number"
                    min="1"
                    value={bundleSize}
                    onChange={(e) => setBundleSize(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pe-moq" className="block text-xs font-semibold text-[#0D1A3D]">
                    Minimum Order Qty (bundles)
                  </label>
                  <input
                    id="pe-moq"
                    type="number"
                    min="1"
                    value={moq}
                    onChange={(e) => setMoq(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Live Per-Piece Economics Strip */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs tabular-nums">
                <div className="space-y-0.5 text-emerald-950">
                  <p>
                    Standard: <strong>{formatNaira(pricingPreview.perPiece)}</strong> / piece ({pricingPreview.pieces} pcs)
                  </p>
                  <p>
                    Distributor: <strong>{formatNaira(pricingPreview.wsPerPiece)}</strong> / piece
                  </p>
                </div>
                {pricingPreview.wsDiscountPct > 0 && (
                  <span className="rounded-full bg-white px-3 py-1 font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                    -{pricingPreview.wsDiscountPct}% trade discount
                  </span>
                )}
              </div>
            </div>
          </section>

          {/* Card 4: Sizes, Collections & Fabric */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center gap-2.5 border-b border-[#E5EBF3] bg-[#F6F8FB] px-6 py-4">
              <span className="flex size-8 items-center justify-center rounded-lg bg-[#FEF8EA] text-[#8E6514]">
                <Layers className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                  Sizes, Collections & Care
                </h2>
                <p className="text-[11.5px] text-[#64748B]">Help buyers scan fit and placement across the store</p>
              </div>
            </div>

            <div className="space-y-5 p-6">
              <div>
                <p className="text-xs font-semibold text-[#0D1A3D]">Available Sizes</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {COMMON_SIZES.map((sz) => {
                    const active = sizes.includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => toggleSize(sz)}
                        className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-[#0D1A3D] text-white"
                            : "border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D]/40"
                        }`}
                      >
                        {active && <Check className="size-3" aria-hidden="true" />}
                        <span>{sz}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {collections.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-[#0D1A3D]">Collections</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {collections.map((col) => {
                      const active = selectedCollections.includes(col.slug);
                      return (
                        <button
                          key={col.id || col.slug}
                          type="button"
                          onClick={() => toggleCollection(col.slug)}
                          className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                            active
                              ? "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/50"
                              : "border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D]/40"
                          }`}
                        >
                          {active && <Check className="size-3" aria-hidden="true" />}
                          <span>{col.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="pe-fabric" className="block text-xs font-semibold text-[#0D1A3D]">
                    Fabric / Material <span className="font-normal text-[#64748B]">(opt.)</span>
                  </label>
                  <input
                    id="pe-fabric"
                    type="text"
                    value={fabric}
                    onChange={(e) => setFabric(e.target.value)}
                    placeholder="e.g. Heavyweight cotton denim"
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="pe-care" className="block text-xs font-semibold text-[#0D1A3D]">
                    Care Instructions <span className="font-normal text-[#64748B]">(opt.)</span>
                  </label>
                  <input
                    id="pe-care"
                    type="text"
                    value={care}
                    onChange={(e) => setCare(e.target.value)}
                    placeholder="e.g. Machine wash cold"
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Sticky Sidebar */}
        <div className="space-y-6 xl:sticky xl:top-24">
          {/* Publishing & Inventory Card */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <span aria-hidden="true" className="block h-1 bg-[#0D1A3D]" />
            <div className="space-y-4 p-6">
              <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                Publishing & Inventory
              </h2>

              <div>
                <label htmlFor="pe-status" className="block text-xs font-semibold text-[#5B6C84]">
                  Publish Status
                </label>
                <select
                  id="pe-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-sm font-semibold text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                >
                  <option value="Active">Active (Live on storefront)</option>
                  <option value="Draft">Draft (Hidden)</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pe-stock-st" className="block text-xs font-semibold text-[#5B6C84]">
                    Stock Status
                  </label>
                  <select
                    id="pe-stock-st"
                    value={stockStatus}
                    onChange={(e) => setStockStatus(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-2.5 text-xs font-semibold text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  >
                    <option>In Stock</option>
                    <option>Low Stock</option>
                    <option>Coming Soon</option>
                    <option>Out of Stock</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="pe-stock" className="block text-xs font-semibold text-[#5B6C84]">
                    Stock Qty
                  </label>
                  <input
                    id="pe-stock"
                    type="number"
                    min="0"
                    value={totalStock}
                    onChange={(e) => setTotalStock(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="pe-badge" className="block text-xs font-semibold text-[#5B6C84]">
                  Highlight Badge <span className="font-normal">(optional)</span>
                </label>
                <input
                  id="pe-badge"
                  type="text"
                  value={badge}
                  onChange={(e) => setBadge(e.target.value)}
                  placeholder="e.g. Fast Seller"
                  className="mt-1.5 h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {BADGE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBadge(badge === preset ? "" : preset)}
                      className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold transition-colors ${
                        badge === preset
                          ? "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]"
                          : "bg-[#F4F6FA] text-[#64748B] hover:text-[#0D1A3D]"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Live Storefront Card Preview */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center justify-between border-b border-[#E5EBF3] bg-[#F6F8FB] px-5 py-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                <Sparkles className="size-3.5 text-[#8E6514]" aria-hidden="true" />
                <span>Storefront Preview</span>
              </span>
              <span className="text-[10.5px] text-[#94A3B8]">Uses #1 Cover</span>
            </div>
            <div className="p-4">
              <div className="overflow-hidden rounded-xl border border-[#E5EBF3] bg-white">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F4F6FA]">
                  <img
                    src={coverUrl}
                    alt={name || "Preview"}
                    className="size-full object-cover object-[50%_18%]"
                  />
                  {badge && (
                    <span className="absolute left-2.5 top-2.5 rounded-full bg-[#0D1A3D] px-2.5 py-0.5 text-[10px] font-semibold text-[#EAD08B]">
                      {badge}
                    </span>
                  )}
                  {gallery.length > 1 && (
                    <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                      {gallery.length} photos
                    </span>
                  )}
                </div>
                <div className="space-y-1 p-3.5">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#64748B]">
                    {matchedCategory?.name || "Category"}
                  </p>
                  <p className="line-clamp-2 font-display text-sm font-semibold text-[#0D1A3D]">
                    {name || "Your product title"}
                  </p>
                  <div className="flex items-baseline justify-between gap-2 pt-1 tabular-nums">
                    <span className="font-display text-base font-bold text-[#0D1A3D]">
                      {formatNaira(pricingPreview.base)}
                    </span>
                    <span className="text-[11px] font-medium text-[#64748B]">
                      {pricingPreview.pieces} pcs/bundle
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Bottom Save CTA */}
          <div className="flex gap-2.5">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#162857] disabled:opacity-60"
            >
              <Save className="size-4" aria-hidden="true" />
              <span>
                {uploadProgress ? `Uploading ${uploadProgress.label.toLowerCase()}…` : saving ? "Saving..." : isEdit ? "Save Changes" : "Publish Product"}
              </span>
            </button>
            <Button
              type="button"
              variant="outlineWhite"
              shape="pill"
              onClick={() => router.push("/admin/products")}
              className="h-11 px-5 text-xs font-semibold normal-case tracking-normal"
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </form>
  );
}
