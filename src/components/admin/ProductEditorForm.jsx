"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronDown,
  Crown,
  Eye,
  Handshake,
  Images,
  Layers,
  Package,
  RefreshCw,
  Save,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { uploadCatalogImageToCloudinary } from "@/lib/upload-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { buildLocalNextSku, formatNaira, getSkuPrefix, slugify } from "@/lib/format";
import { colorTokens } from "@/styles/colors";
import {
  ProductGalleryManager,
  createGalleryItemFromExisting,
} from "@/components/admin/ProductGalleryManager";
import { DeleteProductModal } from "@/components/admin/DeleteProductModal";
import { getProductBadgeClass } from "@/components/storefront/ProductBadge";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { UploadProgress } from "@/components/ui/upload-progress";
import { Select } from "@/components/ui/select";

const DEFAULT_STANDARD_MOQ = 10;
const DEFAULT_DISTRIBUTOR_MOQ = 50;
const DEFAULT_PREMIUM_DISTRIBUTOR_MOQ = 100;

const COLLECTION_TO_BADGE = {
  "new-arrivals": "New Arrival",
  "best-sellers": "Best Seller",
  "wholesale-collections": "Top Pick",
  "kids-edit": "Kids' Edit",
  sale: "Seasonal Offer",
};

const EXTRA_BADGE_PRESETS = [
  "New Arrival",
  "Best Seller",
  "Top Pick",
  "Limited Stock",
  "Trending Now",
  "Editor's Choice",
  "Back in Stock",
  "Seasonal Offer",
  "Kids' Edit",
  "Must Have",
];

const SUGGESTED_TAGS = [
  "Pat Pat",
  "Children Mix",
  "Top Pick",
  "New Arrival",
  "Party Wear",
  "Office Ready",
  "Cotton",
  "Denim",
];

function stripDigits(val) {
  return String(val ?? "").replace(/[^\d]/g, "");
}

function formatWithCommas(rawDigits) {
  const digits = stripDigits(rawDigits);
  if (!digits) return "";
  return Number(digits).toLocaleString("en-NG");
}

function getBadgeLabelForCollection(slug, collectionList = []) {
  if (!slug) return "";
  if (COLLECTION_TO_BADGE[slug]) return COLLECTION_TO_BADGE[slug];
  const found = collectionList.find((c) => c.slug === slug);
  if (!found?.name) return "";
  return String(found.name)
    .replace(/s$/i, "")
    .trim()
    .slice(0, 40);
}

function toPositivePriceString(value) {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? String(Math.round(num)) : "";
}

function NairaInput({ id, value, onChange, placeholder = "0", required = false, error = false }) {
  return (
    <div className="relative mt-1.5">
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold ${
          error ? "text-rose-600" : "text-[#5B6C84]"
        }`}
      >
        ₦
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        required={required}
        aria-invalid={error ? "true" : undefined}
        value={formatWithCommas(value)}
        onChange={(e) => onChange(stripDigits(e.target.value))}
        placeholder={placeholder}
        className={`h-11 w-full rounded-xl border pl-8 pr-3.5 text-sm font-semibold tabular-nums placeholder:font-normal placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 ${
          error
            ? "border-rose-400 bg-rose-50/40 text-rose-900 focus:border-rose-600 focus:ring-rose-500/15"
            : "border-[#DCE3EE] bg-[#F8FAFC] text-[#0D1A3D] focus:border-[#0D1A3D] focus:ring-[#0D1A3D]/10"
        }`}
      />
    </div>
  );
}

function CollapsibleCard({
  icon: Icon,
  iconWrapClass,
  title,
  summary,
  open,
  onToggle,
  meta,
  children,
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-6 py-4.5 text-left transition-colors hover:bg-[#F8FAFC]"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${iconWrapClass}`}
          >
            <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                {title}
              </h2>
              {meta}
            </div>
            {summary && (
              <p className="mt-0.5 truncate text-xs text-[#64748B]">
                {summary}
              </p>
            )}
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E3EAF4] bg-[#F8FAFC] px-3 py-1 text-[11px] font-semibold text-[#5B6C84]">
          <span>{open ? "Hide" : "Edit"}</span>
          <ChevronDown
            className={`size-3.5 transition-transform duration-200 ${
              open ? "rotate-180 text-[#0D1A3D]" : ""
            }`}
            aria-hidden="true"
          />
        </span>
      </button>
      {open && (
        <div className="border-t border-[#EEF2F7] bg-[#FCFDFE] p-6 sm:p-7">
          {children}
        </div>
      )}
    </section>
  );
}

export function ProductEditorForm({ mode = "create", initialProduct = null }) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(initialProduct);
  const {
    categories: mockCategories,
    collections: mockCollections,
    products: mockProducts,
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
  const [skuManuallyEdited, setSkuManuallyEdited] = useState(isEdit);
  const [generatingSku, setGeneratingSku] = useState(false);
  const [categorySlug, setCategorySlug] = useState(initialProduct?.categorySlug || "");
  const [subcategory, setSubcategory] = useState(initialProduct?.subcategory || "");
  const [tags, setTags] = useState(
    Array.isArray(initialProduct?.tags) ? initialProduct.tags : []
  );
  const [tagInput, setTagInput] = useState("");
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
  const [wholesalePrice, setWholesalePrice] = useState(() =>
    isEdit ? toPositivePriceString(initialProduct?.wholesalePrice) : ""
  );
  const [premiumWholesalePrice, setPremiumWholesalePrice] = useState(() =>
    isEdit ? toPositivePriceString(initialProduct?.premiumWholesalePrice) : ""
  );
  const [compareAtPrice, setCompareAtPrice] = useState(() => {
    if (initialProduct?.compareAtPrice != null) {
      return toPositivePriceString(initialProduct.compareAtPrice);
    }
    const baseInit = Number(initialProduct?.retailPrice ?? (isEdit ? 0 : 18000));
    return !isEdit && baseInit > 0 ? String(Math.round(baseInit * 1.1)) : "";
  });
  const [compareManuallyEdited, setCompareManuallyEdited] = useState(
    Boolean(isEdit && initialProduct?.compareAtPrice != null)
  );
  const [bundleSize, setBundleSize] = useState(String(initialProduct?.bundleSize || 10));
  const [moq, setMoq] = useState(
    String(initialProduct?.moq || DEFAULT_STANDARD_MOQ)
  );
  const [distributorMoq, setDistributorMoq] = useState(
    String(initialProduct?.distributorMoq || DEFAULT_DISTRIBUTOR_MOQ)
  );
  const [premiumDistributorMoq, setPremiumDistributorMoq] = useState(
    String(initialProduct?.premiumDistributorMoq || DEFAULT_PREMIUM_DISTRIBUTOR_MOQ)
  );

  const [pricingTab, setPricingTab] = useState("standard"); // "standard" | "trade"
  const [showCompareAt, setShowCompareAt] = useState(false);
  const [previewMode, setPreviewMode] = useState("standard"); // "standard" | "distributor" | "premium"

  const [totalStock, setTotalStock] = useState(
    String(initialProduct?.totalStock ?? (isEdit ? 0 : 40))
  );
  const [stockStatus, setStockStatus] = useState(initialProduct?.stockStatus || "In Stock");
  const [status, setStatus] = useState(initialProduct?.status || "Active");
  const [badge, setBadge] = useState(
    initialProduct?.badge ?? (isEdit ? "" : "New Arrival")
  );
  const [fabric, setFabric] = useState(initialProduct?.fabric || "");
  const [description, setDescription] = useState(initialProduct?.description || "");

  // Expandable sections
  const [showOrganize, setShowOrganize] = useState(false);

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
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!liveApi) {
      setCategorySlug((prev) => prev || mockCategories[0]?.slug || "");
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
        setCategorySlug(
          (prev) => prev || initialProduct?.categorySlug || mockCategories[0]?.slug || ""
        );
      });
    return () => {
      active = false;
    };
  }, [liveApi, mockCategories, mockCollections, initialProduct?.categorySlug]);

  // Exact fallback chain:
  // - Distributor: custom wholesalePrice -> bundle base price
  // - Premium Distributor: custom premiumWholesalePrice -> wholesalePrice -> bundle base price
  const pricingPreview = useMemo(() => {
    const base = Number(stripDigits(retailPrice)) || 0;
    const rawDist = Number(stripDigits(wholesalePrice)) || 0;
    const rawPrem = Number(stripDigits(premiumWholesalePrice)) || 0;
    const compareDigits = stripDigits(compareAtPrice);
    const compare = compareDigits ? Number(compareDigits) : null;

    const hasCustomDist = rawDist > 0;
    const hasCustomPrem = rawPrem > 0;

    const effectiveDist = hasCustomDist ? rawDist : base;
    const effectivePrem = hasCustomPrem ? rawPrem : effectiveDist;

    const distSource = hasCustomDist ? "custom" : "base";
    const premSource = hasCustomPrem ? "custom" : hasCustomDist ? "distributor" : "base";

    const pieces = Math.max(1, Number(bundleSize) || 10);
    const stdMin = Math.max(1, Math.floor(Number(moq) || DEFAULT_STANDARD_MOQ));
    const distMin = Math.max(1, Math.floor(Number(distributorMoq) || DEFAULT_DISTRIBUTOR_MOQ));
    const premMin = Math.max(
      1,
      Math.floor(Number(premiumDistributorMoq) || DEFAULT_PREMIUM_DISTRIBUTOR_MOQ)
    );

    const perPiece = Math.round(base / pieces);
    const distPerPiece = Math.round(effectiveDist / pieces);
    const premPerPiece = Math.round(effectivePrem / pieces);

    const distDiscountPct =
      base > effectiveDist && base > 0 ? Math.round(((base - effectiveDist) / base) * 100) : 0;
    const premDiscountPct =
      base > effectivePrem && base > 0 ? Math.round(((base - effectivePrem) / base) * 100) : 0;
    const compareDiscountPct =
      compare !== null && compare > base && base > 0
        ? Math.round(((compare - base) / compare) * 100)
        : 0;

    return {
      base,
      rawDist,
      rawPrem,
      hasCustomDist,
      hasCustomPrem,
      effectiveDist,
      effectivePrem,
      distSource,
      premSource,
      compare,
      pieces,
      stdMin,
      distMin,
      premMin,
      perPiece,
      distPerPiece,
      premPerPiece,
      distDiscountPct,
      premDiscountPct,
      compareDiscountPct,
    };
  }, [
    retailPrice,
    wholesalePrice,
    premiumWholesalePrice,
    compareAtPrice,
    bundleSize,
    moq,
    distributorMoq,
    premiumDistributorMoq,
  ]);

  const priceErrors = useMemo(() => {
    const errors = {};
    if (pricingPreview.hasCustomDist && pricingPreview.base > 0 && pricingPreview.rawDist >= pricingPreview.base) {
      errors.wholesale = "Must be lower than bundle base price.";
    }
    if (pricingPreview.hasCustomPrem && pricingPreview.base > 0 && pricingPreview.rawPrem >= pricingPreview.base) {
      errors.premium = "Must be lower than bundle base price.";
    } else if (
      pricingPreview.hasCustomPrem &&
      pricingPreview.hasCustomDist &&
      pricingPreview.rawPrem > pricingPreview.rawDist
    ) {
      errors.premium = "Cannot be higher than distributor price.";
    }
    if (
      pricingPreview.compare !== null &&
      pricingPreview.base > 0 &&
      pricingPreview.compare <= pricingPreview.base
    ) {
      errors.compare = "Must be higher than bundle base price.";
    }
    return errors;
  }, [pricingPreview]);

  const hasTradeErrors = Boolean(priceErrors.wholesale || priceErrors.premium);
  const hasPriceErrors = Boolean(hasTradeErrors || priceErrors.compare);

  useEffect(() => {
    if (priceErrors.compare) {
      setPricingTab("standard");
      setShowCompareAt(true);
    }
  }, [priceErrors.compare]);

  function handleRetailPriceChange(nextDigits) {
    setRetailPrice(nextDigits);
    if (!compareManuallyEdited) {
      const nextNum = Number(nextDigits) || 0;
      setCompareAtPrice(nextNum > 0 ? String(Math.round(nextNum * 1.1)) : "");
    }
  }

  function resetCompareToAuto() {
    const baseNum = Number(stripDigits(retailPrice)) || 0;
    setCompareAtPrice(baseNum > 0 ? String(Math.round(baseNum * 1.1)) : "");
    setCompareManuallyEdited(false);
  }

  const matchedCategory = categories.find((c) => c.slug === categorySlug);
  const coverUrl = gallery[0]?.url || "/images/cat-kids-wear.jpg";
  const computedSlug = isEdit ? initialProduct.slug : slugify(name || "product-slug");
  const skuPrefixExample = `${getSkuPrefix(categorySlug, matchedCategory?.name || "")}-001`;

  async function generateSkuForCategory(targetSlug, targetName, { force = false } = {}) {
    if (!targetSlug) return;
    if (!force && skuManuallyEdited) return;

    if (!liveApi) {
      setSku(buildLocalNextSku(targetSlug, targetName, mockProducts));
      if (force) setSkuManuallyEdited(false);
      return;
    }

    setGeneratingSku(true);
    try {
      const token = await getValidAccessToken();
      if (!token) {
        setSku(buildLocalNextSku(targetSlug, targetName, mockProducts));
        return;
      }
      const res = await adminApi.getNextSku(
        { categorySlug: targetSlug, categoryName: targetName || "" },
        token
      );
      if (res?.data?.sku) {
        setSku(res.data.sku);
        if (force) setSkuManuallyEdited(false);
      }
    } catch {
      setSku(buildLocalNextSku(targetSlug, targetName, mockProducts));
    } finally {
      setGeneratingSku(false);
    }
  }

  useEffect(() => {
    if (isEdit || skuManuallyEdited || !categorySlug) return;
    const cat = categories.find((c) => c.slug === categorySlug);
    void generateSkuForCategory(categorySlug, cat?.name || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categorySlug, categories.length, isEdit, skuManuallyEdited, liveApi]);

  function toggleCollection(slug) {
    const label = getBadgeLabelForCollection(slug, collections);
    setSelectedCollections((prev) => {
      const exists = prev.includes(slug);
      const next = exists ? prev.filter((s) => s !== slug) : [...prev, slug];
      setBadge((currentBadge) => {
        if (exists) {
          if (currentBadge === label) {
            return next.length ? getBadgeLabelForCollection(next[0], collections) : "";
          }
          return currentBadge;
        }
        return currentBadge || label;
      });
      return next;
    });
  }

  function handleBadgeSelect(nextValue) {
    const preset = nextValue === "__none__" ? "" : nextValue;
    setBadge(preset);
    if (!preset) return;
    const matchingColSlug = Object.entries(COLLECTION_TO_BADGE).find(
      ([, label]) => label.toLowerCase() === preset.toLowerCase()
    )?.[0];
    const hasMatchingCol =
      matchingColSlug && collections.some((c) => c.slug === matchingColSlug);
    if (hasMatchingCol) {
      setSelectedCollections((prev) =>
        prev.includes(matchingColSlug) ? prev : [...prev, matchingColSlug]
      );
    }
  }

  const badgeOptions = useMemo(() => {
    const collectionBadges = selectedCollections
      .map((slug) => getBadgeLabelForCollection(slug, collections))
      .filter(Boolean);
    const uniqueLabels = Array.from(
      new Set([
        ...collectionBadges,
        ...EXTRA_BADGE_PRESETS,
        ...(badge.trim() ? [badge.trim()] : []),
      ])
    );
    return [
      { value: "__none__", label: "No badge", description: "Clean photo corner" },
      ...uniqueLabels.map((label) => ({
        value: label,
        label,
        description: collectionBadges.includes(label) ? "Synced with collection" : undefined,
      })),
    ];
  }, [selectedCollections, collections, badge]);

  function addTag(raw) {
    const parts = String(raw || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    setTags((prev) => {
      const seen = new Set(prev.map((t) => t.toLowerCase()));
      const next = [...prev];
      for (const part of parts) {
        if (next.length >= 20) break;
        const clean = part.slice(0, 40);
        const key = clean.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          next.push(clean);
        }
      }
      return next;
    });
    setTagInput("");
  }

  function removeTag(tagToRemove) {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  }

  const organizeSummary = useMemo(() => {
    const parts = [];
    if (selectedCollections.length > 0) {
      const names = selectedCollections
        .map((s) => collections.find((c) => c.slug === s)?.name || s)
        .slice(0, 2);
      const extra = selectedCollections.length > 2 ? ` +${selectedCollections.length - 2}` : "";
      parts.push(`${names.join(", ")}${extra}`);
    }
    if (tags.length > 0) {
      parts.push(`${tags.length} ${tags.length === 1 ? "tag" : "tags"}`);
    }
    if (subcategory.trim()) parts.push(subcategory.trim());
    if (fabric.trim()) parts.push(fabric.trim());
    return parts.length > 0
      ? parts.join(" · ")
      : "Collections, tags, subcategory & material";
  }, [selectedCollections, collections, tags, subcategory, fabric]);

  const checklist = useMemo(
    () => [
      { label: "Name", done: name.trim().length >= 2 },
      { label: "Photo", done: gallery.length > 0 },
      { label: "Price", done: pricingPreview.base > 0 && !hasPriceErrors },
      { label: "Details", done: description.trim().length > 0 },
    ],
    [name, gallery.length, pricingPreview.base, hasPriceErrors, description]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedName = name.trim();
    const trimmedSku = sku.trim().toUpperCase();
    if (trimmedName.length < 2) {
      setError("Enter a product name.");
      return;
    }
    if (isEdit && trimmedSku.length < 2) {
      setError("Enter a valid SKU code.");
      return;
    }
    if (trimmedSku && trimmedSku.length < 2) {
      setError("SKU must be at least 2 characters, or leave it blank to auto-generate.");
      return;
    }
    if (!categorySlug) {
      setError("Select a product category.");
      return;
    }
    if (priceErrors.wholesale) {
      setPricingTab("trade");
      setError(`Distributor price: ${priceErrors.wholesale}`);
      return;
    }
    if (priceErrors.premium) {
      setPricingTab("trade");
      setError(`Premium distributor price: ${priceErrors.premium}`);
      return;
    }
    if (priceErrors.compare) {
      setPricingTab("standard");
      setShowCompareAt(true);
      setError(`Compare-at price: ${priceErrors.compare}`);
      return;
    }

    const distDigits = stripDigits(wholesalePrice);
    const premDigits = stripDigits(premiumWholesalePrice);

    const basePayload = {
      name: trimmedName,
      categorySlug,
      categoryName: matchedCategory?.name || initialProduct?.categoryName || categorySlug,
      subcategory: subcategory.trim(),
      tags: (() => {
        const extra = tagInput.trim();
        if (!extra) return tags;
        const seen = new Set(tags.map((t) => t.toLowerCase()));
        return seen.has(extra.toLowerCase()) ? tags : [...tags, extra].slice(0, 20);
      })(),
      collections: selectedCollections,
      retailPrice: Math.max(0, Number(stripDigits(retailPrice)) || 0),
      compareAtPrice: stripDigits(compareAtPrice)
        ? Math.max(0, Number(stripDigits(compareAtPrice)))
        : null,
      wholesalePrice: distDigits && Number(distDigits) > 0 ? Number(distDigits) : null,
      premiumWholesalePrice: premDigits && Number(premDigits) > 0 ? Number(premDigits) : null,
      moq: Math.max(1, Math.floor(Number(moq) || DEFAULT_STANDARD_MOQ)),
      distributorMoq: Math.max(
        1,
        Math.floor(Number(distributorMoq) || DEFAULT_DISTRIBUTOR_MOQ)
      ),
      premiumDistributorMoq: Math.max(
        1,
        Math.floor(Number(premiumDistributorMoq) || DEFAULT_PREMIUM_DISTRIBUTOR_MOQ)
      ),
      bundleSize: Math.max(1, Math.floor(Number(bundleSize) || 10)),
      totalStock: Math.max(0, Number(totalStock) || 0),
      stockStatus,
      status,
      badge: badge.trim() || null,
      fabric: fabric.trim(),
      description: description.trim(),
    };

    if (!isEdit) {
      basePayload.sizes = [];
      basePayload.care = "";
    }

    if (trimmedSku) {
      basePayload.sku = trimmedSku;
    } else if (!liveApi) {
      basePayload.sku = buildLocalNextSku(
        categorySlug,
        matchedCategory?.name || "",
        mockProducts
      );
    }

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

      if (gallery.some((g) => g.uploadStatus === "uploading" || g.uploadStatus === "queued")) {
        throw new Error("Please wait for all product photos to finish uploading.");
      }
      if (gallery.some((g) => g.uploadStatus === "error" || g.uploadStatus === "cancelled")) {
        throw new Error("Retry or remove any failed product photo before saving.");
      }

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
        if (isEdit) {
          throw new Error(
            "Every product must have at least 1 photo. Replace the photo instead of deleting the last one."
          );
        }
        basePayload.images = ["/images/cat-kids-wear.jpg"];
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

  async function confirmDelete() {
    if (!isEdit) return;
    setDeleting(true);
    try {
      if (liveApi) {
        const token = await getValidAccessToken();
        const res = await adminApi.deleteProduct(initialProduct._id || initialProduct.id, token);
        const preserved = res?.impact?.orders || 0;
        toast.success(
          preserved > 0
            ? `Product archived safely (${preserved} order${preserved === 1 ? "" : "s"} preserved)`
            : "Product archived & hidden from storefront"
        );
      } else {
        toast.success("Product archived safely");
      }
      setDeleteModalOpen(false);
      router.push("/admin/products");
    } catch (err) {
      toast.error(err.message || "Could not remove product.");
      setDeleting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Compact Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Products</span>
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <h1 className="truncate font-display text-2xl font-semibold tracking-[-0.025em] text-[#0D1A3D] sm:text-[1.7rem]">
              {isEdit ? initialProduct.name : "Add New Product"}
            </h1>
            {sku && (
              <span className="rounded-full bg-[#F1F5FA] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#475569] ring-1 ring-inset ring-[#DCE3EE]">
                {sku}
              </span>
            )}
          </div>
          <p className="mt-1 text-[13px] text-[#64748B]">
            Fill the essentials below. Optional fields stay neatly tucked until you need them.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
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
              onClick={() => setDeleteModalOpen(true)}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-white px-4 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>{deleting ? "Archiving..." : "Delete"}</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <FormAlert variant="error" message={error} onClose={() => setError("")} />
      )}

      {/* 2-Column Layout: Live Preview at the top on mobile and sticky top-right on desktop */}
      <div className="grid items-start gap-6 xl:grid-cols-[1.55fr_0.9fr]">
        {/* Main Column */}
        <div className="space-y-5">
          {/* 1. Essentials */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center gap-3.5 border-b border-[#EEF2F7] px-6 py-4.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D]">
                <Package className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                  Essentials
                </h2>
                <p className="text-xs text-[#64748B]">
                  Name, category, and a short buyer description
                </p>
              </div>
            </div>

            <div className="grid gap-4 p-6 sm:grid-cols-2">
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
                {name.trim() && (
                  <p className="mt-1 truncate text-[11px] text-[#94A3B8]">
                    Link: <span className="font-mono text-[#5B6C84]">/products/{computedSlug}</span>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="pe-cat" className="block text-xs font-semibold text-[#0D1A3D]">
                  Category
                </label>
                <Select
                  id="pe-cat"
                  required
                  value={categorySlug}
                  onValueChange={setCategorySlug}
                  placeholder="Select category"
                  className="mt-1.5"
                  options={categories
                    .filter((cat) => Boolean(cat.slug))
                    .map((cat) => ({ value: cat.slug, label: cat.name }))}
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="pe-sku" className="block text-xs font-semibold text-[#0D1A3D]">
                    SKU Code {!isEdit && <span className="font-normal text-[#64748B]">(auto)</span>}
                  </label>
                  <button
                    type="button"
                    disabled={!categorySlug || generatingSku}
                    onClick={() =>
                      generateSkuForCategory(
                        categorySlug,
                        matchedCategory?.name || "",
                        { force: true }
                      )
                    }
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[#8E6514] transition-colors hover:text-[#0D1A3D] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`size-3 ${generatingSku ? "animate-spin" : ""}`}
                      aria-hidden="true"
                    />
                    <span>{generatingSku ? "Generating" : "Regenerate"}</span>
                  </button>
                </div>
                <input
                  id="pe-sku"
                  type="text"
                  required={isEdit}
                  value={sku}
                  onChange={(e) => {
                    const nextVal = e.target.value.toUpperCase();
                    setSku(nextVal);
                    setSkuManuallyEdited(nextVal.trim().length > 0);
                  }}
                  placeholder={skuPrefixExample}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 font-mono text-sm uppercase text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pe-desc" className="block text-xs font-semibold text-[#0D1A3D]">
                  Bundle Description
                </label>
                <textarea
                  id="pe-desc"
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe fabric quality, mix of styles, fit, and what comes in each bundle..."
                  className="mt-1.5 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-2.5 text-sm leading-relaxed text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                />
              </div>
            </div>
          </section>

          {/* 2. Photos & Display Order */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex items-center justify-between gap-3 border-b border-[#EEF2F7] px-6 py-4.5">
              <div className="flex items-center gap-3.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <Images className="size-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                    Photos
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Drag to reorder. The first photo is your cover image.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#F4F7FC] px-2.5 py-1 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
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

          {/* 3. Tabbed Pricing (Standard | Distributor & Premium) */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F7] px-6 py-4.5">
              <div className="flex items-center gap-3.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Tag className="size-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                    Pricing & Minimums
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Unset trade prices automatically fall back to the tier above
                  </p>
                </div>
              </div>

              <div
                role="tablist"
                aria-label="Pricing tiers"
                className="inline-flex items-center gap-1 rounded-full border border-[#DCE3EE] bg-[#F4F7FC] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={pricingTab === "standard"}
                  onClick={() => setPricingTab("standard")}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    pricingTab === "standard"
                      ? "bg-[#0D1A3D] text-white"
                      : "text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  <span>Standard</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={pricingTab === "trade"}
                  onClick={() => setPricingTab("trade")}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                    pricingTab === "trade"
                      ? "bg-[#0D1A3D] text-[#EAD08B]"
                      : "text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  <Crown className="size-3" strokeWidth={2.1} aria-hidden="true" />
                  <span>Distributor &amp; Premium</span>
                  {hasTradeErrors && (
                    <span className="size-1.5 rounded-full bg-rose-500" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-5 p-6">
              {pricingTab === "standard" ? (
                <div className="space-y-5">
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label htmlFor="pe-retail" className="block text-xs font-semibold text-[#0D1A3D]">
                        Bundle Base Price
                      </label>
                      <NairaInput
                        id="pe-retail"
                        required
                        value={retailPrice}
                        onChange={handleRetailPriceChange}
                        placeholder="18,000"
                        error={Boolean(priceErrors.wholesale || priceErrors.premium || priceErrors.compare)}
                      />
                      <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                        {formatNaira(pricingPreview.perPiece)} / pc
                      </p>
                    </div>

                    <div>
                      <label htmlFor="pe-bundle" className="block text-xs font-semibold text-[#0D1A3D]">
                        Pieces per Bundle
                      </label>
                      <input
                        id="pe-bundle"
                        type="number"
                        min="1"
                        required
                        value={bundleSize}
                        onChange={(e) => setBundleSize(e.target.value)}
                        onBlur={() =>
                          setBundleSize(String(Math.max(1, Math.floor(Number(bundleSize) || 10))))
                        }
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                      />
                      <p className="mt-1 text-[11px] text-[#64748B]">Default 10 pcs</p>
                    </div>

                    <div>
                      <label htmlFor="pe-moq" className="block text-xs font-semibold text-[#0D1A3D]">
                        Min Qty (Standard)
                      </label>
                      <input
                        id="pe-moq"
                        type="number"
                        min="1"
                        required
                        value={moq}
                        onChange={(e) => setMoq(e.target.value)}
                        onBlur={() =>
                          setMoq(
                            String(Math.max(1, Math.floor(Number(moq) || DEFAULT_STANDARD_MOQ)))
                          )
                        }
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                      />
                      <p className="mt-1 text-[11px] text-[#64748B]">Default 10 bundles</p>
                    </div>
                  </div>

                  {/* Clean Compare-at Price Accordion */}
                  <div className="overflow-hidden rounded-xl border border-[#E5EBF3] bg-[#F8FAFC]">
                    <button
                      type="button"
                      onClick={() => setShowCompareAt((v) => !v)}
                      aria-expanded={showCompareAt}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F1F5FA]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#0D1A3D]">
                          Compare-at Price{" "}
                          <span className="font-normal text-[#64748B]">(optional strikethrough)</span>
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[#64748B] tabular-nums">
                          {pricingPreview.compare
                            ? `${formatNaira(pricingPreview.compare)}${
                                !compareManuallyEdited ? " · auto +10% above base" : ""
                              }${
                                pricingPreview.compareDiscountPct > 0
                                  ? ` · shows -${pricingPreview.compareDiscountPct}% off`
                                  : ""
                              }`
                            : "Hidden on storefront"}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#E3EAF4] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5B6C84]">
                        <span>{showCompareAt ? "Hide" : "Edit"}</span>
                        <ChevronDown
                          className={`size-3.5 transition-transform duration-200 ${
                            showCompareAt ? "rotate-180 text-[#0D1A3D]" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    {showCompareAt && (
                      <div className="flex flex-col gap-3 border-t border-[#E5EBF3] bg-white p-4 sm:flex-row sm:items-end">
                        <div className="flex-1">
                          <label
                            htmlFor="pe-compare"
                            className="block text-xs font-semibold text-[#0D1A3D]"
                          >
                            Compare-at Price
                          </label>
                          <NairaInput
                            id="pe-compare"
                            value={compareAtPrice}
                            onChange={(nextDigits) => {
                              setCompareAtPrice(nextDigits);
                              setCompareManuallyEdited(nextDigits.length > 0);
                            }}
                            placeholder="19,800"
                            error={Boolean(priceErrors.compare)}
                          />
                          {priceErrors.compare && (
                            <p className="mt-1 text-[11px] font-semibold text-rose-600">
                              {priceErrors.compare}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 sm:pb-0.5">
                          <button
                            type="button"
                            onClick={resetCompareToAuto}
                            className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-[#E6CFA0] bg-[#FEFBF3] px-4 text-xs font-semibold text-[#8E6514] transition-colors hover:bg-[#FAF1DA]"
                          >
                            Auto +10%
                          </button>
                          {compareAtPrice && (
                            <button
                              type="button"
                              onClick={() => {
                                setCompareAtPrice("");
                                setCompareManuallyEdited(true);
                              }}
                              className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#5B6C84] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
                            >
                              Clear
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Standard Distributor Row */}
                  <div className="rounded-xl border border-[#E3EAF4] bg-[#F8FAFC]/70 p-4 sm:p-5">
                    <div className="mb-3.5 flex items-center gap-2.5">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                        <Handshake className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#0D1A3D]">Distributor</p>
                        <p className="text-[11px] text-[#64748B]">
                          Leave price blank to use bundle base price ({formatNaira(pricingPreview.base)})
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="pe-ws"
                          className="block text-xs font-semibold text-[#0D1A3D]"
                        >
                          Distributor Price <span className="font-normal text-[#64748B]">(optional)</span>
                        </label>
                        <NairaInput
                          id="pe-ws"
                          value={wholesalePrice}
                          onChange={setWholesalePrice}
                          placeholder={
                            pricingPreview.base > 0
                              ? `Uses base: ${formatWithCommas(pricingPreview.base)}`
                              : "Leave blank for base price"
                          }
                          error={Boolean(priceErrors.wholesale)}
                        />
                        <p
                          className={`mt-1 text-[11px] tabular-nums ${
                            priceErrors.wholesale
                              ? "font-semibold text-rose-600"
                              : "text-[#64748B]"
                          }`}
                        >
                          {priceErrors.wholesale ||
                            (pricingPreview.hasCustomDist
                              ? `${formatNaira(pricingPreview.distPerPiece)} / pc · -${pricingPreview.distDiscountPct}% vs base`
                              : `Currently uses base price (${formatNaira(pricingPreview.base)})`)}
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="pe-dist-moq"
                          className="block text-xs font-semibold text-[#0D1A3D]"
                        >
                          Min Qty (Distributor)
                        </label>
                        <input
                          id="pe-dist-moq"
                          type="number"
                          min="1"
                          required
                          value={distributorMoq}
                          onChange={(e) => setDistributorMoq(e.target.value)}
                          onBlur={() =>
                            setDistributorMoq(
                              String(
                                Math.max(1, Math.floor(Number(distributorMoq) || DEFAULT_DISTRIBUTOR_MOQ))
                              )
                            )
                          }
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                        />
                        <p className="mt-1 text-[11px] text-[#64748B]">Default 50 bundles</p>
                      </div>
                    </div>
                  </div>

                  {/* Premium Distributor Row */}
                  <div className="rounded-xl border border-[#E7DEC4] bg-[#FCFBF7] p-4 sm:p-5">
                    <div className="mb-3.5 flex items-center gap-2.5">
                      <span className="flex size-7 items-center justify-center rounded-lg bg-[#0D1A3D] text-[#EAD08B]">
                        <Crown className="size-3.5" strokeWidth={2} aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#0D1A3D]">Premium Distributor</p>
                        <p className="text-[11px] text-[#64748B]">
                          Leave blank to use{" "}
                          {pricingPreview.hasCustomDist
                            ? `distributor price (${formatNaira(pricingPreview.effectiveDist)})`
                            : `bundle base price (${formatNaira(pricingPreview.base)})`}
                        </p>
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="pe-prem-ws"
                          className="block text-xs font-semibold text-[#0D1A3D]"
                        >
                          Premium Price <span className="font-normal text-[#64748B]">(optional)</span>
                        </label>
                        <NairaInput
                          id="pe-prem-ws"
                          value={premiumWholesalePrice}
                          onChange={setPremiumWholesalePrice}
                          placeholder={
                            pricingPreview.effectiveDist > 0
                              ? `Uses ${pricingPreview.hasCustomDist ? "dist" : "base"}: ${formatWithCommas(pricingPreview.effectiveDist)}`
                              : "Leave blank for fallback"
                          }
                          error={Boolean(priceErrors.premium)}
                        />
                        <p
                          className={`mt-1 text-[11px] tabular-nums ${
                            priceErrors.premium
                              ? "font-semibold text-rose-600"
                              : "text-[#64748B]"
                          }`}
                        >
                          {priceErrors.premium ||
                            (pricingPreview.hasCustomPrem
                              ? `${formatNaira(pricingPreview.premPerPiece)} / pc · -${pricingPreview.premDiscountPct}% vs base`
                              : pricingPreview.hasCustomDist
                                ? `Currently uses distributor price (${formatNaira(pricingPreview.effectiveDist)})`
                                : `Currently uses base price (${formatNaira(pricingPreview.base)})`)}
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="pe-prem-moq"
                          className="block text-xs font-semibold text-[#0D1A3D]"
                        >
                          Min Qty (Premium)
                        </label>
                        <input
                          id="pe-prem-moq"
                          type="number"
                          min="1"
                          required
                          value={premiumDistributorMoq}
                          onChange={(e) => setPremiumDistributorMoq(e.target.value)}
                          onBlur={() =>
                            setPremiumDistributorMoq(
                              String(
                                Math.max(
                                  1,
                                  Math.floor(
                                    Number(premiumDistributorMoq) || DEFAULT_PREMIUM_DISTRIBUTOR_MOQ
                                  )
                                )
                              )
                            )
                          }
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                        />
                        <p className="mt-1 text-[11px] text-[#64748B]">Default 100 bundles</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {hasPriceErrors && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                  <AlertCircle className="size-4 shrink-0 text-rose-600" aria-hidden="true" />
                  <span>
                    Check price order: <strong>Compare-at</strong> &gt;{" "}
                    <strong>Base</strong> &gt; <strong>Distributor</strong> &ge;{" "}
                    <strong>Premium</strong>.
                  </span>
                </div>
              )}

              {/* Always-visible 3-tier Live Price Summary Strip */}
              <div className="grid grid-cols-1 gap-2.5 border-t border-[#EEF2F7] pt-4 sm:grid-cols-3">
                {[
                  {
                    id: "standard",
                    label: "Standard",
                    price: pricingPreview.base,
                    sub: `Min ${pricingPreview.stdMin} · ${formatNaira(pricingPreview.perPiece)}/pc`,
                    badge: null,
                  },
                  {
                    id: "distributor",
                    label: "Distributor",
                    price: pricingPreview.effectiveDist,
                    sub: `Min ${pricingPreview.distMin} · ${
                      pricingPreview.distSource === "custom"
                        ? `-${pricingPreview.distDiscountPct}%`
                        : "Uses base"
                    }`,
                    badge: null,
                  },
                  {
                    id: "premium",
                    label: "Premium",
                    price: pricingPreview.effectivePrem,
                    sub: `Min ${pricingPreview.premMin} · ${
                      pricingPreview.premSource === "custom"
                        ? `-${pricingPreview.premDiscountPct}%`
                        : pricingPreview.premSource === "distributor"
                          ? "Uses dist"
                          : "Uses base"
                    }`,
                    badge: "premium",
                  },
                ].map((tier) => {
                  const selected = previewMode === tier.id;
                  return (
                    <button
                      key={tier.id}
                      type="button"
                      onClick={() => setPreviewMode(tier.id)}
                      className={`cursor-pointer rounded-xl border px-3.5 py-2.5 text-left transition-colors tabular-nums ${
                        selected
                          ? tier.badge === "premium"
                            ? "border-[#C9A24B] bg-[#FCFBF7] ring-1 ring-[#C9A24B]/30"
                            : "border-[#0D1A3D] bg-[#F4F7FC] ring-1 ring-[#0D1A3D]/15"
                          : "border-[#E5EBF3] bg-white hover:border-[#CBD5E1]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B6C84]">
                          {tier.badge === "premium" && (
                            <Crown className="size-3 text-[#8E6514]" strokeWidth={2.1} aria-hidden="true" />
                          )}
                          <span>{tier.label}</span>
                        </span>
                      </div>
                      <p className="mt-1 font-display text-[15px] font-bold leading-tight text-[#0D1A3D]">
                        {formatNaira(tier.price)}
                      </p>
                      <p className="mt-0.5 text-[10.5px] font-medium text-[#64748B]">
                        {tier.sub}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4. Spacious Collapsible Collections, Tags & Extra Details */}
          <CollapsibleCard
            icon={Layers}
            iconWrapClass="bg-[#FEF8EA] text-[#8E6514]"
            title="Collections, Tags & Extra Details"
            summary={organizeSummary}
            open={showOrganize}
            onToggle={() => setShowOrganize((v) => !v)}
            meta={
              selectedCollections.length + tags.length > 0 ? (
                <span className="rounded-full bg-[#F4F7FC] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#5B6C84] tabular-nums">
                  {selectedCollections.length + tags.length} selected
                </span>
              ) : null
            }
          >
            <div className="space-y-6">
              {/* Collections */}
              {collections.length > 0 && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#0D1A3D]">Collections</p>
                      <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                        Choose where this product appears. Synced with your Highlight Badge.
                      </p>
                    </div>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#5B6C84] ring-1 ring-inset ring-[#E3EAF4] tabular-nums">
                      {selectedCollections.length} active
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    {collections.map((col) => {
                      const active = selectedCollections.includes(col.slug);
                      const colBadge = getBadgeLabelForCollection(col.slug, collections);
                      const isPrimaryBadge = active && badge && badge === colBadge;
                      return (
                        <button
                          key={col.id || col.slug}
                          type="button"
                          onClick={() => toggleCollection(col.slug)}
                          className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 text-xs font-semibold transition-all ${
                            isPrimaryBadge
                              ? "bg-[#0D1A3D] text-[#EAD08B] shadow-xs ring-1 ring-inset ring-[#0D1A3D]"
                              : active
                                ? "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/60"
                                : "border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D]/40 hover:text-[#0D1A3D]"
                          }`}
                        >
                          {active && <Check className="size-3.5" strokeWidth={2.2} aria-hidden="true" />}
                          <span>{col.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tags */}
              <div className="space-y-3 border-t border-[#E8EEF6] pt-6">
                <div>
                  <label htmlFor="pe-tags" className="block text-xs font-semibold text-[#0D1A3D]">
                    Search &amp; Filter Tags
                  </label>
                  <p className="mt-0.5 text-[11.5px] text-[#64748B]">
                    Press Enter or comma after each tag so shoppers can find this bundle faster.
                  </p>
                </div>

                <div className="flex min-h-[52px] flex-wrap items-center gap-2 rounded-xl border border-[#DCE3EE] bg-white p-2.5 focus-within:border-[#0D1A3D] focus-within:ring-2 focus-within:ring-[#0D1A3D]/10">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FA] px-3 py-1.5 text-xs font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#CFD9EA]"
                    >
                      <span className="text-[#6B7E9D]">#</span>
                      <span>{tag}</span>
                      <button
                        type="button"
                        onClick={() => removeTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="ml-0.5 inline-flex size-4 cursor-pointer items-center justify-center rounded-full text-[#5B6C84] transition-colors hover:bg-[#0D1A3D] hover:text-white"
                      >
                        <X className="size-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                  <input
                    id="pe-tags"
                    type="text"
                    value={tagInput}
                    onChange={(e) => setTagInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === ",") {
                        e.preventDefault();
                        addTag(tagInput);
                      } else if (e.key === "Backspace" && !tagInput && tags.length > 0) {
                        setTags((prev) => prev.slice(0, -1));
                      }
                    }}
                    onBlur={() => {
                      if (tagInput.trim()) addTag(tagInput);
                    }}
                    placeholder={tags.length ? "Add another tag..." : "e.g. Pat Pat, Children Mix"}
                    className="h-8 min-w-[170px] flex-1 bg-transparent px-1.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:outline-none"
                  />
                </div>

                <div className="space-y-2 pt-0.5">
                  <p className="text-[11px] font-medium text-[#64748B]">Suggested tags</p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTED_TAGS.filter(
                      (preset) => !tags.some((t) => t.toLowerCase() === preset.toLowerCase())
                    ).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => addTag(preset)}
                        className="cursor-pointer rounded-full border border-[#DCE3EE] bg-white px-3.5 py-1.5 text-xs font-medium text-[#475569] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                      >
                        + {preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Subcategory & Fabric */}
              <div className="grid gap-5 border-t border-[#E8EEF6] pt-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="pe-sub" className="block text-xs font-semibold text-[#0D1A3D]">
                    Subcategory <span className="font-normal text-[#64748B]">(optional)</span>
                  </label>
                  <input
                    id="pe-sub"
                    type="text"
                    value={subcategory}
                    onChange={(e) => setSubcategory(e.target.value)}
                    placeholder="e.g. Denim, Casual Dresses"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                  />
                </div>
                <div>
                  <label htmlFor="pe-fabric" className="block text-xs font-semibold text-[#0D1A3D]">
                    Fabric / Material <span className="font-normal text-[#64748B]">(optional)</span>
                  </label>
                  <input
                    id="pe-fabric"
                    type="text"
                    value={fabric}
                    onChange={(e) => setFabric(e.target.value)}
                    placeholder="e.g. Heavyweight cotton denim"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                  />
                </div>
              </div>
            </div>
          </CollapsibleCard>
        </div>

        {/* Right Sticky Column: Live Preview AT THE TOP, then compact Publishing & Stock */}
        <div className="order-first space-y-5 xl:order-none xl:sticky xl:top-20">
          {/* Live Storefront Card Preview */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_8px_24px_-12px_rgba(13,26,61,0.12)]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EBF3] bg-[#F6F8FB] px-4 py-3">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
                <Sparkles className="size-3.5 text-[#8E6514]" aria-hidden="true" />
                <span>Live Preview</span>
              </span>
              <div
                role="tablist"
                aria-label="Preview buyer pricing"
                className="inline-flex rounded-full border border-[#DCE3EE] bg-white p-0.5"
              >
                {[
                  { id: "standard", label: "Standard" },
                  { id: "distributor", label: "Distributor" },
                  { id: "premium", label: "Premium" },
                ].map((tab) => {
                  const active = previewMode === tab.id;
                  const isPremTab = tab.id === "premium";
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setPreviewMode(tab.id)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                        active
                          ? isPremTab
                            ? "bg-[#0D1A3D] text-[#EAD08B]"
                            : "bg-[#0D1A3D] text-white"
                          : "text-[#5B6C84] hover:text-[#0D1A3D]"
                      }`}
                    >
                      {isPremTab && <Crown className="size-2.5" strokeWidth={2.2} aria-hidden="true" />}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(() => {
              const isDistPreview = previewMode === "distributor";
              const isPremPreview = previewMode === "premium";
              const activePrice = isPremPreview
                ? pricingPreview.effectivePrem
                : isDistPreview
                  ? pricingPreview.effectiveDist
                  : pricingPreview.base;
              const strikePrice = isPremPreview
                ? pricingPreview.base > pricingPreview.effectivePrem
                  ? pricingPreview.base
                  : null
                : isDistPreview
                  ? pricingPreview.base > pricingPreview.effectiveDist
                    ? pricingPreview.base
                    : null
                  : pricingPreview.compare && pricingPreview.compare > pricingPreview.base
                    ? pricingPreview.compare
                    : null;
              const pctOff = isPremPreview
                ? pricingPreview.premDiscountPct
                : isDistPreview
                  ? pricingPreview.distDiscountPct
                  : pricingPreview.compareDiscountPct;
              const activePerPiece = isPremPreview
                ? pricingPreview.premPerPiece
                : isDistPreview
                  ? pricingPreview.distPerPiece
                  : pricingPreview.perPiece;
              const activeMin = isPremPreview
                ? pricingPreview.premMin
                : isDistPreview
                  ? pricingPreview.distMin
                  : pricingPreview.stdMin;
              const stockDotClass =
                stockStatus === "Out of Stock"
                  ? "bg-rose-500"
                  : stockStatus === "Low Stock"
                    ? "bg-amber-500"
                    : stockStatus === "Coming Soon"
                      ? "bg-[#0D1A3D]"
                      : "bg-emerald-500";

              return (
                <>
                  <div className="p-4">
                    <div className="mx-auto max-w-[330px] overflow-hidden rounded-2xl border border-[#E5EBF3] bg-white shadow-[0_2px_10px_rgba(13,26,61,0.04)] xl:max-w-none">
                      <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#F4F6FA]">
                        <img
                          src={coverUrl}
                          alt={name || "Preview"}
                          className="size-full object-cover object-[50%_18%]"
                        />
                        <div className="absolute inset-x-2.5 top-2.5 flex items-start justify-between gap-2">
                          {badge ? (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] shadow-sm ${getProductBadgeClass(badge)}`}
                            >
                              {badge}
                            </span>
                          ) : (
                            <span />
                          )}
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#0D1A3D] shadow-sm backdrop-blur-xs">
                            <span className={`size-1.5 rounded-full ${stockDotClass}`} />
                            <span>{stockStatus}</span>
                          </span>
                        </div>

                        {gallery.length > 1 && (
                          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              {gallery.slice(0, 4).map((g, i) => (
                                <span
                                  key={`pv-thumb-${g.id || i}`}
                                  className={`block h-7 w-5.5 overflow-hidden rounded border shadow-xs ${
                                    i === 0
                                      ? "border-[#EAD08B] ring-1 ring-[#0D1A3D]"
                                      : "border-white/80 opacity-85"
                                  }`}
                                >
                                  <img
                                    src={g.url}
                                    alt=""
                                    className="size-full object-cover object-[50%_18%]"
                                  />
                                </span>
                              ))}
                              {gallery.length > 4 && (
                                <span className="inline-flex h-7 min-w-5.5 items-center justify-center rounded bg-[#0D1A3D]/80 px-1 text-[9.5px] font-bold text-white backdrop-blur-xs">
                                  +{gallery.length - 4}
                                </span>
                              )}
                            </div>
                            <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums backdrop-blur-xs">
                              {gallery.length} photos
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 p-3.5">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#64748B]">
                              {matchedCategory?.name || "Category"}
                            </p>
                            {sku && (
                              <span className="font-mono text-[10px] font-medium text-[#94A3B8]">
                                {sku}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 line-clamp-2 font-display text-[14.5px] font-semibold leading-snug text-[#0D1A3D]">
                            {name || "Your product title"}
                          </p>
                        </div>

                        <div className="space-y-0.5 tabular-nums">
                          <div className="flex flex-wrap items-baseline gap-2">
                            <span className="font-display text-lg font-bold tracking-[-0.02em] text-[#0D1A3D]">
                              {formatNaira(activePrice)}
                            </span>
                            {strikePrice && (
                              <span className="text-xs text-[#94A3B8] line-through">
                                {formatNaira(strikePrice)}
                              </span>
                            )}
                            {pctOff > 0 && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ring-inset ${
                                  isPremPreview
                                    ? "bg-[#0D1A3D] text-[#EAD08B] ring-[#C9A24B]/40"
                                    : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                }`}
                              >
                                -{pctOff}%
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-medium text-[#64748B]">
                            {formatNaira(activePerPiece)} / pc · {pricingPreview.pieces} pcs · Min {activeMin}
                            {isPremPreview && !pricingPreview.hasCustomPrem
                              ? pricingPreview.hasCustomDist
                                ? " · Uses dist"
                                : " · Uses base"
                              : isDistPreview && !pricingPreview.hasCustomDist
                                ? " · Uses base"
                                : ""}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                          <span className="inline-flex h-8.5 items-center justify-center gap-1.5 rounded-lg bg-[#0D1A3D] text-[11px] font-semibold text-white">
                            <ShoppingBag className="size-3.5" aria-hidden="true" />
                            <span>Add {activeMin > 1 ? `(${activeMin})` : "to Cart"}</span>
                          </span>
                          <span className="inline-flex h-8.5 items-center justify-center rounded-lg border border-[#DCE3EE] bg-white text-[11px] font-semibold text-[#0D1A3D]">
                            View Bundle
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Quick Readiness Strip */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F7] bg-[#F8FAFC] px-4 py-2.5 text-[11px]">
                    {checklist.map((item) => (
                      <span
                        key={item.label}
                        className={`inline-flex items-center gap-1 font-medium ${
                          item.done ? "text-emerald-700" : "text-[#94A3B8]"
                        }`}
                      >
                        <span
                          className={`flex size-3.5 items-center justify-center rounded-full ${
                            item.done
                              ? "bg-emerald-100 text-emerald-700"
                              : "border border-[#CBD5E1] bg-white"
                          }`}
                        >
                          {item.done && <Check className="size-2.5" strokeWidth={2.8} />}
                        </span>
                        <span>{item.label}</span>
                      </span>
                    ))}
                  </div>
                </>
              );
            })()}
          </section>

          {/* Compact Publishing & Stock Card */}
          <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
            <span aria-hidden="true" className="block h-1 bg-[#0D1A3D]" />
            <div className="space-y-4 p-5">
              <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                Publishing &amp; Stock
              </h2>

              <div>
                <label htmlFor="pe-status" className="block text-[11.5px] font-semibold text-[#5B6C84]">
                  Status
                </label>
                <Select
                  id="pe-status"
                  value={status}
                  onValueChange={setStatus}
                  size="md"
                  className="mt-1.5"
                  options={[
                    { value: "Active", label: "Active", description: "Live on storefront", dot: "bg-emerald-500" },
                    { value: "Draft", label: "Draft", description: "Hidden from shoppers", dot: "bg-amber-500" },
                    { value: "Archived", label: "Archived", description: "Stored for records", dot: "bg-slate-400" },
                  ]}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="pe-stock-st" className="block text-[11.5px] font-semibold text-[#5B6C84]">
                    Availability
                  </label>
                  <Select
                    id="pe-stock-st"
                    value={stockStatus}
                    onValueChange={setStockStatus}
                    size="md"
                    popoverWidth="auto"
                    className="mt-1.5"
                    options={[
                      { value: "In Stock", label: "In Stock", dot: "bg-emerald-500" },
                      { value: "Low Stock", label: "Low Stock", dot: "bg-amber-500" },
                      { value: "Coming Soon", label: "Coming Soon", dot: "bg-[#0D1A3D]" },
                      { value: "Out of Stock", label: "Out of Stock", dot: "bg-rose-500" },
                    ]}
                  />
                </div>
                <div>
                  <label htmlFor="pe-stock" className="block text-[11.5px] font-semibold text-[#5B6C84]">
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

              <div className="border-t border-[#EEF2F7] pt-3.5">
                <label htmlFor="pe-badge" className="block text-[11.5px] font-semibold text-[#5B6C84]">
                  Highlight Badge
                </label>
                <Select
                  id="pe-badge"
                  value={badge.trim() ? badge.trim() : "__none__"}
                  onValueChange={handleBadgeSelect}
                  size="md"
                  className="mt-1.5"
                  placeholder="No badge"
                  options={badgeOptions}
                />
                {badge.trim() && (
                  <div className="mt-2.5 flex items-center gap-2">
                    <span className="text-[11px] text-[#64748B]">Preview:</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${getProductBadgeClass(badge)}`}
                    >
                      {badge}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Bottom Save & Cancel Action Bar */}
      <div className="flex flex-col-reverse gap-3 rounded-2xl border border-[#E3EAF4] bg-white p-4 shadow-[0_6px_20px_-10px_rgba(13,26,61,0.1)] sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
          <span className="font-semibold text-[#0D1A3D]">
            {isEdit ? "Editing product" : "New product"}
          </span>
          <span>·</span>
          <span className="tabular-nums">
            {gallery.length} {gallery.length === 1 ? "photo" : "photos"}
          </span>
          <span>·</span>
          <span>{status}</span>
          {hasPriceErrors && (
            <span className="font-semibold text-rose-600">
              · Fix price order to save
            </span>
          )}
        </div>

        <div className="flex items-center gap-2.5 sm:justify-end">
          <Button
            type="button"
            variant="outlineWhite"
            shape="pill"
            onClick={() => router.push("/admin/products")}
            className="h-11 flex-1 px-6 text-xs font-semibold normal-case tracking-normal sm:flex-none"
          >
            Cancel
          </Button>
          <button
            type="submit"
            disabled={saving || hasPriceErrors}
            className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0D1A3D] px-7 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#162857] disabled:cursor-not-allowed disabled:opacity-55 sm:flex-none"
          >
            <Save className="size-4" aria-hidden="true" />
            <span>
              {uploadProgress
                ? `Uploading ${uploadProgress.label.toLowerCase()}…`
                : saving
                  ? "Saving..."
                  : isEdit
                    ? "Save Changes"
                    : "Publish Product"}
            </span>
          </button>
        </div>
      </div>

      {isEdit && (
        <DeleteProductModal
          open={deleteModalOpen}
          product={initialProduct}
          deleting={deleting}
          onClose={() => setDeleteModalOpen(false)}
          onConfirm={() => void confirmDelete()}
        />
      )}
    </form>
  );
}
