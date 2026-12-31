"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Bell,
  Check,
  ChevronDown,
  Copy,
  Crown,
  Eye,
  Handshake,
  Heart,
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
import { buildLocalNextSku, formatNaira, getSkuPrefix, slugify, toProperCase } from "@/lib/format";
import { colorTokens } from "@/styles/colors";
import {
  ProductGalleryManager,
  createGalleryItemFromExisting,
} from "@/components/admin/ProductGalleryManager";
import { DeleteProductModal } from "@/components/admin/DeleteProductModal";
import { ProductAlertsModal } from "@/components/admin/ProductAlertsModal";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { sanitizeRichTextHtml } from "@/lib/rich-text";
import {
  DEFAULT_LOW_STOCK_THRESHOLD,
  getDefaultMoqForUnit,
  getLowStockThreshold,
  resolveStockStatus,
} from "@/services";
import { getProductBadgeClass } from "@/components/storefront/ProductBadge";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { UploadProgress } from "@/components/ui/upload-progress";
import { Select } from "@/components/ui/select";

const DEFAULT_STANDARD_MOQ = 1;

const COLLECTION_TO_BADGE = {
  "new-arrivals": "New Arrival",
  "best-sellers": "Best Seller",
  "wholesale-collections": "Top Pick",
  "kids-collection": "Kids",
  sale: "On Sale",
};

const EXTRA_BADGE_PRESETS = [
  "New Arrival",
  "Best Seller",
  "Top Pick",
  "Fast Moving",
  "Top Quality",
  "Back in Stock",
  "Limited Stock",
  "On Sale",
  "Kids' Pick",
  "Clearance",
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
        className={`h-11 w-full rounded-xl border pl-8 pr-3.5 text-base sm:text-sm font-semibold tabular-nums placeholder:font-normal placeholder:text-[#94A3B8] focus:bg-white focus:outline-none focus:ring-2 ${
          error
            ? "border-rose-400 bg-rose-50/40 text-rose-900 focus:border-rose-600 focus:ring-rose-500/15"
            : "border-[#DCE3EE] bg-[#F8FAFC] text-[#0D1A3D] focus:border-[#0D1A3D] focus:ring-[#0D1A3D]/10"
        }`}
      />
    </div>
  );
}

function CollapsibleCard({
  id,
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
    <section
      id={id}
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#E2DFEE] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 bg-[#F7F6FB] px-4 py-3.5 text-left transition-colors hover:bg-[#F0EEF7] active:bg-[#E9E6F3] sm:px-6 sm:py-4.5"
      >
        <div className="flex min-w-0 items-center gap-3.5">
          <span
            className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${iconWrapClass}`}
          >
            <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-semibold text-[#2E2748]">
                {title}
              </h2>
              {meta}
            </div>
            {summary && (
              <p className="mt-0.5 truncate text-xs text-[#645B82]">
                {summary}
              </p>
            )}
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#DAD5E9] bg-white px-3 py-1 text-[11px] font-semibold text-[#534878]">
          <span>{open ? "Hide" : "Edit"}</span>
          <ChevronDown
            className={`size-3.5 transition-transform duration-200 ${
              open ? "rotate-180 text-[#2E2748]" : ""
            }`}
            aria-hidden="true"
          />
        </span>
      </button>
      {open && (
        <div className="border-t border-[#E6E2F0] bg-[#FCFBFE] p-4 sm:p-7">
          {children}
        </div>
      )}
    </section>
  );
}

export function ProductEditorForm({
  mode = "create",
  initialProduct = null,
  duplicateSourceName = "",
}) {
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
  const [retailPrice, setRetailPrice] = useState(() =>
    initialProduct?.retailPrice != null && Number(initialProduct.retailPrice) > 0
      ? String(initialProduct.retailPrice)
      : ""
  );
  const [wholesalePrice, setWholesalePrice] = useState(() =>
    initialProduct ? toPositivePriceString(initialProduct.wholesalePrice) : ""
  );
  const [premiumWholesalePrice, setPremiumWholesalePrice] = useState(() =>
    initialProduct ? toPositivePriceString(initialProduct.premiumWholesalePrice) : ""
  );
  const [compareAtPrice, setCompareAtPrice] = useState(() =>
    initialProduct?.compareAtPrice != null
      ? toPositivePriceString(initialProduct.compareAtPrice)
      : ""
  );
  const [compareManuallyEdited, setCompareManuallyEdited] = useState(
    Boolean(isEdit && initialProduct?.compareAtPrice != null)
  );
  const initialUnitType = (() => {
    const raw = String(initialProduct?.unitType || "bundle").toLowerCase();
    return ["piece", "bundle", "bale"].includes(raw) ? raw : "bundle";
  })();
  const [unitType, setUnitType] = useState(initialUnitType);
  const [baleSizeLabel, setBaleSizeLabel] = useState(
    String(initialProduct?.baleSizeLabel || "")
  );
  const [bundleSize, setBundleSize] = useState(String(initialProduct?.bundleSize || 10));
  const [moq, setMoq] = useState(
    String(initialProduct?.moq || DEFAULT_STANDARD_MOQ)
  );
  const [distributorMoq, setDistributorMoq] = useState(
    String(
      initialProduct?.distributorMoq ||
        getDefaultMoqForUnit(initialUnitType, "distributor")
    )
  );
  const [premiumDistributorMoq, setPremiumDistributorMoq] = useState(
    String(
      initialProduct?.premiumDistributorMoq ||
        getDefaultMoqForUnit(initialUnitType, "premium")
    )
  );

  function handleUnitTypeChange(nextUnit) {
    if (nextUnit === unitType) return;
    const prevDistDefault = String(getDefaultMoqForUnit(unitType, "distributor"));
    const prevPremDefault = String(getDefaultMoqForUnit(unitType, "premium"));
    setUnitType(nextUnit);
    // Auto-update trade minimums when switching unit types if unchanged from the previous unit default
    if (!distributorMoq || distributorMoq === prevDistDefault || !isEdit) {
      setDistributorMoq(String(getDefaultMoqForUnit(nextUnit, "distributor")));
    }
    if (!premiumDistributorMoq || premiumDistributorMoq === prevPremDefault || !isEdit) {
      setPremiumDistributorMoq(String(getDefaultMoqForUnit(nextUnit, "premium")));
    }
  }

  const [pricingTab, setPricingTab] = useState("standard"); // "standard" | "trade"
  const [showBundleOptions, setShowBundleOptions] = useState(false);
  const [showCompareAt, setShowCompareAt] = useState(false);
  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [previewMode, setPreviewMode] = useState("standard"); // "standard" | "distributor" | "premium"

  const [totalStock, setTotalStock] = useState(
    String(initialProduct?.totalStock ?? (isEdit ? 0 : 40))
  );
  const [lowStockThreshold, setLowStockThreshold] = useState(
    String(getLowStockThreshold(initialProduct))
  );
  const [stockStatus, setStockStatus] = useState(initialProduct?.stockStatus || "In Stock");
  const [hidePriceWhenComingSoon, setHidePriceWhenComingSoon] = useState(
    Boolean(initialProduct?.hidePriceWhenComingSoon)
  );
  const [status, setStatus] = useState(initialProduct?.status || "Active");
  const [badge, setBadge] = useState(
    initialProduct?.badge ?? (isEdit ? "" : "New Arrival")
  );
  const [fabric, setFabric] = useState(initialProduct?.fabric || "");
  const [description, setDescription] = useState(initialProduct?.description || "");

  // Expandable sections
  const [showOrganize, setShowOrganize] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  function jumpToSection(sectionId, opts = {}) {
    if (opts.openOrganize) setShowOrganize(true);
    if (opts.openPreview) setShowMobilePreview(true);
    requestAnimationFrame(() => {
      const el = document.getElementById(sectionId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  }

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
      setCategorySlug((prev) => prev || initialProduct?.categorySlug || "");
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
        setCategorySlug((prev) => prev || initialProduct?.categorySlug || "");
      })
      .catch(() => {
        if (!active) return;
        setCategories(mockCategories);
        setCollections(mockCollections);
        setCategorySlug((prev) => prev || initialProduct?.categorySlug || "");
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

    const pieces =
      unitType === "bundle" ? Math.max(1, Number(bundleSize) || 10) : 1;
    const stdMin = Math.max(1, Math.floor(Number(moq) || DEFAULT_STANDARD_MOQ));
    const distMin = Math.max(
      1,
      Math.floor(Number(distributorMoq) || getDefaultMoqForUnit(unitType, "distributor"))
    );
    const premMin = Math.max(
      1,
      Math.floor(Number(premiumDistributorMoq) || getDefaultMoqForUnit(unitType, "premium"))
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
    unitType,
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
  const coverUrl = gallery[0]?.url || "";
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

  // Note: SKU stays blank on new products so users can enter one or click Generate.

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

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const trimmedName = toProperCase(name);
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
    const isComingSoon = stockStatus === "Coming Soon";
    if (!isComingSoon && (Number(stripDigits(retailPrice)) || 0) <= 0) {
      setPricingTab("standard");
      setError(
        unitType === "piece"
          ? "Enter a price per piece."
          : unitType === "bale"
            ? "Enter a price per bale."
            : "Enter a bundle base price."
      );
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
      subcategory: toProperCase(subcategory),
      tags: (() => {
        const extra = tagInput.trim();
        if (!extra) return tags;
        const seen = new Set(tags.map((t) => t.toLowerCase()));
        return seen.has(extra.toLowerCase()) ? tags : [...tags, extra].slice(0, 20);
      })(),
      collections: selectedCollections,
      retailPrice: Math.max(0, Number(stripDigits(retailPrice)) || 0),
      hidePriceWhenComingSoon:
        stockStatus === "Coming Soon" ? Boolean(hidePriceWhenComingSoon) : false,
      compareAtPrice: stripDigits(compareAtPrice)
        ? Math.max(0, Number(stripDigits(compareAtPrice)))
        : null,
      wholesalePrice: distDigits && Number(distDigits) > 0 ? Number(distDigits) : null,
      premiumWholesalePrice: premDigits && Number(premDigits) > 0 ? Number(premDigits) : null,
      moq: Math.max(1, Math.floor(Number(moq) || DEFAULT_STANDARD_MOQ)),
      distributorMoq: Math.max(
        1,
        Math.floor(Number(distributorMoq) || getDefaultMoqForUnit(unitType, "distributor"))
      ),
      premiumDistributorMoq: Math.max(
        1,
        Math.floor(Number(premiumDistributorMoq) || getDefaultMoqForUnit(unitType, "premium"))
      ),
      unitType,
      baleSizeLabel: unitType === "bale" ? toProperCase(baleSizeLabel).slice(0, 60) : "",
      bundleSize:
        unitType === "bundle"
          ? Math.max(1, Math.floor(Number(bundleSize) || 10))
          : 1,
      ...(!isEdit ? { totalStock: Math.max(0, Number(totalStock) || 0) } : {}),
      lowStockThreshold: getLowStockThreshold({ lowStockThreshold }),
      stockStatus:
        stockStatus === "Coming Soon"
          ? "Coming Soon"
          : resolveStockStatus(
              { stockStatus, lowStockThreshold },
              Math.max(0, Number(totalStock) || 0)
            ),
      status,
      badge: badge.trim() || null,
      fabric: toProperCase(fabric),
      description: sanitizeRichTextHtml(description),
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
      if (gallery.length === 0) {
        setError("Upload at least 1 product photo before saving.");
        return;
      }
      const localImages = gallery.map((g) => g.url);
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
        throw new Error(
          isEdit
            ? "Every product must have at least 1 photo. Replace the photo instead of deleting the last one."
            : "Please upload at least 1 product photo before saving."
        );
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
    <form onSubmit={handleSubmit} className="min-w-0 space-y-3.5 pb-4 sm:space-y-4 lg:pb-0">
      {/* Compact Header */}
      <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-end sm:gap-3">
        <div className="min-w-0">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5B6C84] transition-colors hover:text-[#0D1A3D]"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Products</span>
          </Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="min-w-0 break-words font-display text-xl font-semibold leading-tight tracking-[-0.025em] text-[#0D1A3D] sm:text-2xl lg:text-[1.65rem]">
              {isEdit ? initialProduct.name : "Add New Product"}
            </h1>
            {sku && (
              <span className="shrink-0 rounded-full bg-[#F1F5FA] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#475569] ring-1 ring-inset ring-[#DCE3EE]">
                {sku}
              </span>
            )}
          </div>
          <p className="mt-0.5 hidden text-[13px] text-[#64748B] sm:block">
            Fill the essentials below. Optional fields stay neatly tucked until you need them.
          </p>
        </div>

        <div className="no-scrollbar flex shrink-0 flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:pb-0">
          {isEdit && initialProduct.slug && (
            <Button
              asChild
              variant="outlineWhite"
              size="sm"
              shape="pill"
              className="h-9 shrink-0 whitespace-nowrap px-3.5 text-xs sm:h-9 sm:px-4"
            >
              <Link href={`/products/${initialProduct.slug}`} target="_blank">
                <Eye className="size-3.5" aria-hidden="true" />
                <span>View live</span>
              </Link>
            </Button>
          )}
          {isEdit && (
            <Link
              href={`/admin/products/new?duplicate=${encodeURIComponent(
                initialProduct.slug || initialProduct.id || initialProduct._id || ""
              )}`}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] active:scale-[0.98] sm:px-4"
            >
              <Copy className="size-3.5 text-[#5B6C84]" aria-hidden="true" />
              <span>Duplicate</span>
            </Link>
          )}
          {isEdit && !isStaff && (initialProduct?.id || initialProduct?.slug) && (
            <button
              type="button"
              onClick={() => setWaitlistOpen(true)}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E9DEC0] bg-[#FBF8F1] px-3.5 text-xs font-semibold text-[#6B572B] transition-colors hover:border-[#DDD0AC] hover:bg-[#F5EFE0] active:scale-[0.98] sm:px-4"
            >
              <Bell className="size-3.5" aria-hidden="true" />
              <span>Waitlist</span>
            </button>
          )}
          {isEdit && !isStaff && (
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteModalOpen(true)}
              className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-rose-200 bg-white px-3.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 active:scale-[0.98] disabled:opacity-50 sm:px-4"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>{deleting ? "Archiving..." : "Delete"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Section Jump Bar (mobile & tablet friendly, eliminates endless blind scrolling) */}
      <nav
        aria-label="Jump to product section"
        className="no-scrollbar sticky top-0 z-10 -mx-1 flex items-center gap-1.5 overflow-x-auto bg-[#F8FAFC]/95 px-1 py-1.5 backdrop-blur-xs lg:hidden"
      >
        {[
          { id: "pe-sec-essentials", label: "Essentials" },
          { id: "pe-sec-photos", label: `Photos (${gallery.length})` },
          { id: "pe-sec-pricing", label: "Pricing" },
          { id: "pe-sec-stock", label: "Stock & Status" },
          { id: "pe-sec-more", label: "Tags & More", openOrganize: true },
          { id: "pe-sec-preview", label: "Preview", openPreview: true },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              jumpToSection(item.id, {
                openOrganize: item.openOrganize,
                openPreview: item.openPreview,
              })
            }
            className="inline-flex h-8 shrink-0 cursor-pointer touch-manipulation select-none items-center whitespace-nowrap rounded-full border border-[#DCE3EE] bg-white px-3 text-[11.5px] font-semibold text-[#334155] shadow-2xs transition-colors active:scale-[0.97] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
          >
            {item.label}
          </button>
        ))}
      </nav>

      {duplicateSourceName && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[#D8E2F5] bg-[#EEF2FA] px-4 py-3 text-xs text-[#1E3B5C]">
          <Copy className="size-4 shrink-0 text-[#22417E]" aria-hidden="true" />
          <p>
            Duplicating <strong className="font-semibold">{duplicateSourceName}</strong>. All details and photos have been copied with a fresh auto-generated SKU - update the name or SKU, then save.
          </p>
        </div>
      )}

      {error && (
        <FormAlert variant="error" message={error} onClose={() => setError("")} />
      )}

      {/* 2-Column Layout: kicks in at lg (1024px) so POS screens & laptops get side-by-side workspace */}
      <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(290px,0.85fr)] lg:gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.9fr)] xl:gap-6">
        {/* Main Column */}
        <div className="min-w-0 space-y-3.5 sm:space-y-4">
          {/* 1. Essentials */}
          <section
            id="pe-sec-essentials"
            className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
          >
            <div className="flex items-center gap-3 border-b border-[#EEF2F7] px-4 py-3 sm:gap-3.5 sm:px-5 sm:py-3.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FA] text-[#0D1A3D] sm:size-9">
                <Package className="size-4" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                  Essentials
                </h2>
                <p className="truncate text-xs text-[#64748B]">
                  Name, category, and a short buyer description
                </p>
              </div>
            </div>

            <div className="grid gap-3.5 p-3.5 sm:grid-cols-2 sm:gap-4 sm:p-5">
              <div className="sm:col-span-2">
                <label htmlFor="pe-name" className="block text-xs font-semibold text-[#0D1A3D]">
                  Product Name
                </label>
                <input
                  id="pe-name"
                  type="text"
                  required
                  enterKeyHint="next"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Adult Straight Leg Denim Jeans Bundle"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                />
                {name.trim() && (
                  <p className="mt-1 truncate text-[11px] text-[#94A3B8]">
                    Link: <span className="font-mono text-[#5B6C84]">/products/{computedSlug}</span>
                  </p>
                )}
              </div>

              <div>
                <div className="flex h-7 items-center">
                  <label htmlFor="pe-cat" className="block text-xs font-semibold text-[#0D1A3D]">
                    Category
                  </label>
                </div>
                <Select
                  id="pe-cat"
                  required
                  searchable
                  searchPlaceholder="Search categories…"
                  value={categorySlug}
                  onValueChange={setCategorySlug}
                  placeholder="Select category"
                  className="mt-1.5 h-11 rounded-xl bg-[#F8FAFC]"
                  contentClassName="max-h-80"
                  options={categories
                    .filter((cat) => Boolean(cat.slug))
                    .map((cat) => ({
                      value: cat.slug,
                      label: cat.name,
                      image: cat.image || "",
                      description:
                        Array.isArray(cat.subcategories) && cat.subcategories.length > 0
                          ? cat.subcategories.slice(0, 3).join(", ")
                          : "",
                    }))}
                />
              </div>

              <div>
                <div className="flex h-7 items-center justify-between gap-2">
                  <label htmlFor="pe-sku" className="block text-xs font-semibold text-[#0D1A3D]">
                    SKU Code {!isEdit && <span className="font-normal text-[#64748B]">(optional)</span>}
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
                    className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2 text-[11px] font-semibold text-[#8E6514] transition-colors hover:bg-[#FEF8EA] hover:text-[#0D1A3D] disabled:cursor-not-allowed disabled:opacity-50"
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
                  enterKeyHint="next"
                  autoCapitalize="characters"
                  value={sku}
                  onChange={(e) => {
                    const nextVal = e.target.value.toUpperCase();
                    setSku(nextVal);
                    setSkuManuallyEdited(nextVal.trim().length > 0);
                  }}
                  placeholder={skuPrefixExample}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 font-mono text-base sm:text-sm uppercase text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pe-desc" className="block text-xs font-semibold text-[#0D1A3D]">
                  Product Description
                </label>
                <RichTextEditor
                  id="pe-desc"
                  value={description}
                  onChange={setDescription}
                  placeholder={
                    unitType === "bale"
                      ? "Describe fabric quality, mix of styles, fit, and what comes in each bale..."
                      : unitType === "piece"
                        ? "Describe fabric quality, style, fit, and sizing details..."
                        : "Describe fabric quality, mix of styles, fit, and what comes in each bundle..."
                  }
                />
              </div>
            </div>
          </section>

          {/* 2. Photos & Display Order */}
          <section
            id="pe-sec-photos"
            className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#EEF2F7] px-4 py-3 sm:px-5 sm:py-3.5">
              <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                  <Images className="size-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                    Photos
                  </h2>
                  <p className="truncate text-xs text-[#64748B]">
                    <span className="sm:hidden">First photo is your cover image.</span>
                    <span className="hidden sm:inline">
                      Drag to reorder. The first photo is your cover image.
                    </span>
                  </p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[#F4F7FC] px-2.5 py-1 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
                {gallery.length} {gallery.length === 1 ? "photo" : "photos"}
              </span>
            </div>
            <div className="p-4 sm:p-6">
              <ProductGalleryManager items={gallery} onChange={setGallery} />
              {uploadProgress && (
                <div className="mt-4">
                  <UploadProgress label={uploadProgress.label} value={uploadProgress.value} />
                </div>
              )}
            </div>
          </section>

          {/* 3. Tabbed Pricing (Standard | Distributor & Premium) */}
          <section
            id="pe-sec-pricing"
            className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
          >
            <div className="flex flex-col gap-2.5 border-b border-[#EEF2F7] px-4 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-5 sm:py-3.5">
              <div className="flex items-center gap-3 sm:gap-3.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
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
                className="grid w-full grid-cols-2 items-center gap-1 rounded-full border border-[#DCE3EE] bg-[#F4F7FC] p-1 sm:inline-flex sm:w-auto"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={pricingTab === "standard"}
                  onClick={() => setPricingTab("standard")}
                  className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors active:scale-[0.98] sm:h-8 ${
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
                  className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors active:scale-[0.98] sm:h-8 sm:px-3.5 ${
                    pricingTab === "trade"
                      ? "bg-[#0D1A3D] text-[#EAD08B]"
                      : "text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  <Crown className="size-3 shrink-0" strokeWidth={2.1} aria-hidden="true" />
                  <span className="sm:hidden">Trade Tiers</span>
                  <span className="hidden sm:inline">Distributor &amp; Premium</span>
                  {hasTradeErrors && (
                    <span className="size-1.5 rounded-full bg-rose-500" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
              {/* Live 3-Tier Pricing & Minimums Overview Strip */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {[
                  {
                    key: "standard",
                    label: "Standard Buyer",
                    price: pricingPreview.base,
                    moq: pricingPreview.stdMin,
                    badge:
                      unitType === "bundle" && pricingPreview.base > 0
                        ? `${formatNaira(pricingPreview.perPiece)}/pc`
                        : "Base tier",
                    activeTab: pricingTab === "standard",
                    onClick: () => setPricingTab("standard"),
                    cardCls:
                      pricingTab === "standard"
                        ? "border-[#0D1A3D] bg-[#F4F7FC] ring-1 ring-inset ring-[#0D1A3D]/15"
                        : "border-[#E3EAF4] bg-white hover:border-[#9EB0C8]",
                    badgeCls: "bg-white text-[#526379] ring-[#DCE3EE]",
                  },
                  {
                    key: "distributor",
                    label: "Distributor",
                    price: pricingPreview.effectiveDist,
                    moq: pricingPreview.distMin,
                    badge:
                      pricingPreview.distSource === "custom" && pricingPreview.base > 0
                        ? `-${Math.round(((pricingPreview.base - pricingPreview.effectiveDist) / pricingPreview.base) * 100)}% off`
                        : "Same as base",
                    activeTab: pricingTab === "trade",
                    onClick: () => setPricingTab("trade"),
                    cardCls:
                      pricingPreview.distSource === "custom"
                        ? "border-sky-200 bg-sky-50/70 hover:border-sky-300"
                        : "border-[#E3EAF4] bg-[#FAFBFD] hover:border-[#9EB0C8]",
                    badgeCls:
                      pricingPreview.distSource === "custom"
                        ? "bg-white text-sky-800 ring-sky-200"
                        : "bg-white text-[#64748B] ring-[#DCE3EE]",
                  },
                  {
                    key: "premium",
                    label: "Premium Distributor",
                    price: pricingPreview.effectivePrem,
                    moq: pricingPreview.premMin,
                    badge:
                      pricingPreview.premSource === "custom" && pricingPreview.base > 0
                        ? `-${Math.round(((pricingPreview.base - pricingPreview.effectivePrem) / pricingPreview.base) * 100)}% off`
                        : pricingPreview.premSource === "distributor"
                          ? "Uses distributor"
                          : "Same as base",
                    activeTab: pricingTab === "trade",
                    onClick: () => setPricingTab("trade"),
                    cardCls:
                      pricingPreview.premSource === "custom"
                        ? "border-amber-200 bg-amber-50/70 hover:border-amber-300"
                        : "border-[#E3EAF4] bg-[#FAFBFD] hover:border-[#9EB0C8]",
                    badgeCls:
                      pricingPreview.premSource === "custom"
                        ? "bg-white text-amber-800 ring-amber-200"
                        : "bg-white text-[#64748B] ring-[#DCE3EE]",
                  },
                ].map((tier) => {
                  const unitWord =
                    unitType === "piece"
                      ? tier.moq === 1 ? "pc" : "pcs"
                      : unitType === "bale"
                        ? tier.moq === 1 ? "bale" : "bales"
                        : tier.moq === 1 ? "bundle" : "bundles";
                  return (
                    <button
                      key={tier.key}
                      type="button"
                      onClick={tier.onClick}
                      className={`flex cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-colors tabular-nums ${tier.cardCls}`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#526379]">
                          {tier.label}
                        </span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${tier.badgeCls}`}
                        >
                          {tier.badge}
                        </span>
                      </div>
                      <p className="mt-1 font-display text-base font-bold text-[#0D1A3D]">
                        {tier.price > 0 ? formatNaira(tier.price) : "—"}
                      </p>
                      <p className="mt-0.5 text-[10.5px] font-medium text-[#64748B]">
                        Min {tier.moq} {unitWord}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Selling Unit Selector (Piece | Bundle | Bale) */}
              <div className="rounded-xl border border-[#E3EAF4] bg-[#F8FAFC] p-3.5 sm:p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0D1A3D]">
                      Selling Unit
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {unitType === "piece"
                        ? "Sold individually. Product cards stay clean with price only."
                        : unitType === "bale"
                          ? "Sold as a whole bulk bale. Optional content label shown on cards."
                          : "Sold in fixed-count packs (default 10 pcs per bundle)."}
                    </p>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Selling unit"
                    className="grid w-full grid-cols-3 gap-1 rounded-xl border border-[#DCE3EE] bg-white p-1 sm:w-auto sm:min-w-[260px]"
                  >
                    {[
                      { id: "piece", label: "Piece" },
                      { id: "bundle", label: "Bundle" },
                      { id: "bale", label: "Bale" },
                    ].map((opt) => {
                      const active = unitType === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => handleUnitTypeChange(opt.id)}
                          className={`h-9 cursor-pointer rounded-lg px-3 text-xs font-semibold transition-colors active:scale-[0.98] ${
                            active
                              ? "bg-[#0D1A3D] text-white shadow-2xs"
                              : "text-[#5B6C84] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {pricingTab === "standard" ? (
                <div className="space-y-4">
                  {stockStatus === "Coming Soon" && (
                    <div className="flex flex-col gap-3 rounded-xl border border-[#CBD7EE] bg-[#F2F5FC] p-3.5 text-xs text-[#233A68] sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#0D1A3D]">
                          Coming Soon Pricing
                        </p>
                        <p className="mt-0.5 text-[11.5px] leading-snug text-[#465E8A]">
                          {hidePriceWhenComingSoon || (Number(stripDigits(retailPrice)) || 0) <= 0
                            ? "Price is hidden from shoppers. Storefront shows \"Coming Soon\" until launch."
                            : "Price is visible to shoppers alongside the \"Coming Soon\" tag."}
                        </p>
                      </div>
                      <div
                        role="radiogroup"
                        aria-label="Coming soon price visibility"
                        className="inline-grid shrink-0 grid-cols-2 gap-1 rounded-lg border border-[#C6D3EC] bg-white p-0.5"
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={!hidePriceWhenComingSoon}
                          onClick={() => setHidePriceWhenComingSoon(false)}
                          className={`h-8 cursor-pointer rounded-md px-3 text-[11.5px] font-semibold transition-colors ${
                            !hidePriceWhenComingSoon
                              ? "bg-[#0D1A3D] text-white"
                              : "text-[#5B6C84] hover:text-[#0D1A3D]"
                          }`}
                        >
                          Show price
                        </button>
                        <button
                          type="button"
                          role="radio"
                          aria-checked={hidePriceWhenComingSoon}
                          onClick={() => setHidePriceWhenComingSoon(true)}
                          className={`h-8 cursor-pointer rounded-md px-3 text-[11.5px] font-semibold transition-colors ${
                            hidePriceWhenComingSoon
                              ? "bg-[#0D1A3D] text-white"
                              : "text-[#5B6C84] hover:text-[#0D1A3D]"
                          }`}
                        >
                          Hide price
                        </button>
                      </div>
                    </div>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pe-retail" className="block text-xs font-semibold text-[#0D1A3D]">
                        {unitType === "piece"
                          ? "Price per Piece"
                          : unitType === "bale"
                            ? "Price per Bale"
                            : "Bundle Base Price"}{" "}
                        {stockStatus === "Coming Soon" && (
                          <span className="font-normal text-[#64748B]">(optional)</span>
                        )}
                      </label>
                      <NairaInput
                        id="pe-retail"
                        required={stockStatus !== "Coming Soon"}
                        value={retailPrice}
                        onChange={handleRetailPriceChange}
                        placeholder={
                          stockStatus === "Coming Soon"
                            ? "Leave blank for launch"
                            : unitType === "bale"
                              ? "280,000"
                              : unitType === "piece"
                                ? "4,500"
                                : "18,000"
                        }
                        error={Boolean(priceErrors.wholesale || priceErrors.premium || priceErrors.compare)}
                      />
                      <p className="mt-1 text-[11px] text-[#64748B]">
                        {unitType === "piece"
                          ? "Standard price for 1 single piece"
                          : unitType === "bale"
                            ? "Standard price for 1 whole bale"
                            : `Price for 1 full bundle (${pricingPreview.pieces} pcs)`}
                      </p>
                    </div>

                    {unitType === "bundle" && (
                      <div>
                        <label htmlFor="pe-per-piece" className="block text-xs font-semibold text-[#5B6C84]">
                          Price per 1 Piece{" "}
                          <span className="font-normal text-[#94A3B8]">(auto)</span>
                        </label>
                        <div className="relative mt-1.5">
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#94A3B8]"
                          >
                            ₦
                          </span>
                          <input
                            id="pe-per-piece"
                            type="text"
                            readOnly
                            tabIndex={-1}
                            value={
                              pricingPreview.base > 0
                                ? pricingPreview.perPiece.toLocaleString("en-NG")
                                : ""
                            }
                            placeholder="—"
                            aria-label="Calculated price per single piece"
                            className="h-11 w-full cursor-default select-none rounded-xl border border-[#E2E8F0] bg-[#F1F5FA] pl-8 pr-3.5 text-base sm:text-sm font-semibold text-[#475569] tabular-nums placeholder:text-[#94A3B8] focus:outline-none"
                          />
                        </div>
                        <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                          Auto-calculated: base price ÷ {pricingPreview.pieces} pcs
                        </p>
                      </div>
                    )}

                    {unitType === "bale" && (
                      <div>
                        <label htmlFor="pe-bale-label" className="block text-xs font-semibold text-[#0D1A3D]">
                          Bale Contents / Size{" "}
                          <span className="font-normal text-[#94A3B8]">(optional)</span>
                        </label>
                        <input
                          id="pe-bale-label"
                          type="text"
                          maxLength={60}
                          value={baleSizeLabel}
                          onChange={(e) => setBaleSizeLabel(e.target.value)}
                          placeholder="e.g. ~100-150 pcs or 45kg bale"
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                        />
                        <p className="mt-1 text-[11px] text-[#64748B]">
                          Shown subtly on cards &amp; product page (no forced piece math)
                        </p>
                      </div>
                    )}

                    {unitType === "piece" && (
                      <div>
                        <label htmlFor="pe-moq-piece" className="block text-xs font-semibold text-[#0D1A3D]">
                          Min Qty (Standard)
                        </label>
                        <input
                          id="pe-moq-piece"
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
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                        />
                        <p className="mt-1 text-[11px] text-[#64748B]">Default 1 piece</p>
                      </div>
                    )}
                  </div>

                  {/* Clean Bundle Size & Minimum Qty Accordion (bundle mode only, soft indigo-mist tint) */}
                  {unitType === "bundle" && (
                    <div className="overflow-hidden rounded-xl border border-[#DAE2F0] bg-[#F4F6FC]">
                      <button
                        type="button"
                        onClick={() => setShowBundleOptions((v) => !v)}
                        aria-expanded={showBundleOptions}
                        className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#ECF0FA]"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[#1F3560]">
                            Bundle Size &amp; Minimum Order{" "}
                            <span className="font-normal text-[#5A6E94]">(defaults applied)</span>
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[#55698E] tabular-nums">
                            {pricingPreview.pieces} pcs per bundle · Min {pricingPreview.stdMin}{" "}
                            {pricingPreview.stdMin === 1 ? "bundle" : "bundles"}
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#CED8EB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#354E7D]">
                          <span>{showBundleOptions ? "Hide" : "Edit"}</span>
                          <ChevronDown
                            className={`size-3.5 transition-transform duration-200 ${
                              showBundleOptions ? "rotate-180 text-[#1F3560]" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </span>
                      </button>

                      {showBundleOptions && (
                        <div className="grid gap-4 border-t border-[#DAE2F0] bg-white p-4 sm:grid-cols-2">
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
                              className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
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
                              className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base sm:text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                            />
                            <p className="mt-1 text-[11px] text-[#64748B]">Default 1 bundle</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {unitType === "bale" && (
                    <div className="overflow-hidden rounded-xl border border-[#DAE2F0] bg-[#F4F6FC] p-4">
                      <div className="grid gap-4 sm:grid-cols-2 sm:items-center">
                        <div>
                          <p className="text-xs font-semibold text-[#1F3560]">
                            Minimum Order Quantity (Standard)
                          </p>
                          <p className="mt-0.5 text-[11.5px] text-[#55698E]">
                            Default 1 bale for standard buyers
                          </p>
                        </div>
                        <input
                          id="pe-moq-bale"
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
                          aria-label="Minimum bales for standard buyers"
                          className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-base sm:text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                        />
                      </div>
                    </div>
                  )}

                  {/* Clean Compare-at Price Accordion (soft sage-mist tint) */}
                  <div className="overflow-hidden rounded-xl border border-[#D7E6DF] bg-[#F3F8F6]">
                    <button
                      type="button"
                      onClick={() => setShowCompareAt((v) => !v)}
                      aria-expanded={showCompareAt}
                      className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#EAF3EF]"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1E4638]">
                          Compare-at Price{" "}
                          <span className="font-normal text-[#53786A]">(optional strikethrough)</span>
                        </p>
                        <p className="mt-0.5 text-[11.5px] text-[#507366] tabular-nums">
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
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#C9DDD4] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2E5E4C]">
                        <span>{showCompareAt ? "Hide" : "Edit"}</span>
                        <ChevronDown
                          className={`size-3.5 transition-transform duration-200 ${
                            showCompareAt ? "rotate-180 text-[#1E4638]" : ""
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    {showCompareAt && (
                      <div className="flex flex-col gap-3 border-t border-[#D7E6DF] bg-white p-4 sm:flex-row sm:items-end">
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
                            className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border border-[#C9DDD4] bg-[#F3F8F6] px-4 text-xs font-semibold text-[#2E5E4C] transition-colors hover:bg-[#E7F1EC] active:scale-[0.98] sm:flex-none"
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
                              className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#5B6C84] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D] active:scale-[0.98] sm:flex-none"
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
                          Leave price blank to use{" "}
                          {unitType === "piece"
                            ? "piece base price"
                            : unitType === "bale"
                              ? "bale base price"
                              : "bundle base price"}{" "}
                          ({formatNaira(pricingPreview.base)})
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
                              ? unitType === "bundle"
                                ? `${formatNaira(pricingPreview.distPerPiece)} / pc · -${pricingPreview.distDiscountPct}% vs base`
                                : `-${pricingPreview.distDiscountPct}% vs base`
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
                                Math.max(
                                  1,
                                  Math.floor(
                                    Number(distributorMoq) ||
                                      getDefaultMoqForUnit(unitType, "distributor")
                                  )
                                )
                              )
                            )
                          }
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                        />
                        <p className="mt-1 text-[11px] text-[#64748B]">
                          Default {getDefaultMoqForUnit(unitType, "distributor")}{" "}
                          {unitType === "piece" ? "pieces" : unitType === "bale" ? "bales" : "bundles"}
                        </p>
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
                            : `${
                                unitType === "piece"
                                  ? "piece"
                                  : unitType === "bale"
                                    ? "bale"
                                    : "bundle"
                              } base price (${formatNaira(pricingPreview.base)})`}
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
                              ? unitType === "bundle"
                                ? `${formatNaira(pricingPreview.premPerPiece)} / pc · -${pricingPreview.premDiscountPct}% vs base`
                                : `-${pricingPreview.premDiscountPct}% vs base`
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
                                    Number(premiumDistributorMoq) ||
                                      getDefaultMoqForUnit(unitType, "premium")
                                  )
                                )
                              )
                            )
                          }
                          className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                        />
                        <p className="mt-1 text-[11px] text-[#64748B]">
                          Default {getDefaultMoqForUnit(unitType, "premium")}{" "}
                          {unitType === "piece" ? "pieces" : unitType === "bale" ? "bales" : "bundles"}
                        </p>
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
                    sub:
                      unitType === "bundle"
                        ? `Min ${pricingPreview.stdMin} · ${formatNaira(pricingPreview.perPiece)}/pc`
                        : `Min ${pricingPreview.stdMin} ${unitType === "bale" ? (pricingPreview.stdMin === 1 ? "bale" : "bales") : pricingPreview.stdMin === 1 ? "pc" : "pcs"}`,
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
                            ? "border-[#DFBE70] bg-gradient-to-br from-[#FEF8EA] to-[#F9EDCB]/65 ring-1 ring-[#E9D195]/85 shadow-2xs"
                            : tier.id === "distributor"
                              ? "border-emerald-300 bg-emerald-50/75 ring-1 ring-emerald-200/80 shadow-2xs"
                              : "border-blue-300 bg-blue-50/75 ring-1 ring-blue-200/80 shadow-2xs"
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
            id="pe-sec-more"
            icon={Layers}
            iconWrapClass="bg-[#EEEAF8] text-[#554784]"
            title="Collections, Tags & Extra Details"
            summary={organizeSummary}
            open={showOrganize}
            onToggle={() => setShowOrganize((v) => !v)}
            meta={
              selectedCollections.length + tags.length > 0 ? (
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-semibold text-[#534878] ring-1 ring-inset ring-[#DFDAEE] tabular-nums">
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
                          className={`inline-flex h-10 cursor-pointer items-center gap-2 rounded-full px-4 text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] active:scale-[0.97] sm:h-9 ${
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
                        className="inline-flex min-h-9 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-medium text-[#475569] transition-colors hover:border-[#0D1A3D] hover:bg-[#F4F7FC] hover:text-[#0D1A3D] active:scale-[0.97] sm:min-h-0 sm:py-1.5"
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
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-base sm:text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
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
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3.5 text-base sm:text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                  />
                </div>
              </div>
            </div>
          </CollapsibleCard>
        </div>

        {/* Right Sticky Column: Publishing & Stock first, Live Preview below (collapsible on mobile/tablet) */}
        <div className="min-w-0 space-y-3.5 sm:space-y-4 lg:sticky lg:top-20">
          {/* Compact Publishing & Stock Card (always visible & first for fast edits on mobile & POS) */}
          <section
            id="pe-sec-stock"
            className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
          >
            <span aria-hidden="true" className="block h-1 bg-[#0D1A3D]" />
            <div className="space-y-3.5 p-4 sm:p-5">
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

              <div className="space-y-3">
                <div>
                  <label htmlFor="pe-stock-st" className="block text-[11.5px] font-semibold text-[#5B6C84]">
                    Availability
                  </label>
                  <Select
                    id="pe-stock-st"
                    value={stockStatus}
                    disabled={isStaff}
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
                    {isEdit
                      ? unitType === "piece"
                        ? "Pieces in Stock"
                        : unitType === "bale"
                          ? "Bales in Stock"
                          : "Bundles in Stock"
                      : unitType === "piece"
                        ? "Initial Stock (Pieces)"
                        : unitType === "bale"
                          ? "Initial Stock (Bales)"
                          : "Initial Stock (Bundles)"}
                  </label>
                  {isEdit ? (
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#DCE3EE] bg-[#F4F7FC] px-3 py-2.5">
                      <span className="text-xs font-medium text-[#526379]">
                        Managed in Inventory
                      </span>
                      <Link
                        href={
                          sku?.trim() || name?.trim()
                            ? `/admin/inventory?search=${encodeURIComponent(sku?.trim() || name?.trim())}`
                            : "/admin/inventory"
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] transition-colors hover:border-[#0D1A3D] hover:text-sky-700"
                      >
                        <span>Open Inventory →</span>
                      </Link>
                    </div>
                  ) : (
                    <>
                      <input
                        id="pe-stock"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={totalStock}
                        onChange={(e) => setTotalStock(e.target.value)}
                        className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none sm:h-10 sm:text-sm"
                      />
                      <p className="mt-1 text-[10.5px] leading-snug text-[#64748B]">
                        This is your <strong>initial stock</strong> when adding this product. After saving, stock cannot be edited here — use the <strong>Inventory</strong> page to add, remove, or recount stock.
                      </p>
                    </>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="pe-low-stock" className="block text-[11.5px] font-semibold text-[#5B6C84]">
                    Low Stock Alert
                  </label>
                  <span className="text-[10.5px] text-[#94A3B8]">
                    {isStaff ? "Admin only" : "Default 5"}
                  </span>
                </div>
                <input
                  id="pe-low-stock"
                  type="number"
                  inputMode="numeric"
                  min="0"
                  disabled={isStaff}
                  value={lowStockThreshold}
                  onChange={(e) => setLowStockThreshold(e.target.value)}
                  onBlur={() => {
                    if (lowStockThreshold.trim() === "") {
                      setLowStockThreshold(String(DEFAULT_LOW_STOCK_THRESHOLD));
                    }
                  }}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3 text-base font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none sm:h-10 sm:text-sm"
                />
                <p className="mt-1 text-[11px] text-[#64748B] tabular-nums">
                  {(() => {
                    const lowVal = getLowStockThreshold({ lowStockThreshold });
                    const unitWord =
                      unitType === "piece"
                        ? "pieces"
                        : unitType === "bale"
                          ? "bales"
                          : "bundles";
                    return lowVal === 0
                      ? `Low & Limited warnings disabled (Out of Stock at 0 ${unitWord})`
                      : `Low Stock ≤ ${lowVal} · Limited Stock ≤ ${lowVal * 2} ${unitWord}`;
                  })()}
                </p>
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

          {/* Live Storefront Card Preview (collapsible on mobile/tablet, always open on lg+) */}
          <section
            id="pe-sec-preview"
            className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_8px_24px_-12px_rgba(13,26,61,0.12)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EBF3] bg-[#F6F8FB] px-4 py-3">
              <button
                type="button"
                onClick={() => setShowMobilePreview((v) => !v)}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84] lg:pointer-events-none lg:cursor-default"
              >
                <Sparkles className="size-3.5 text-[#8E6514]" aria-hidden="true" />
                <span>Live Preview</span>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold normal-case tracking-normal text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE] lg:hidden">
                  {showMobilePreview ? "Hide" : "Show"}
                </span>
              </button>
              <div
                role="tablist"
                aria-label="Preview buyer pricing"
                className={`${showMobilePreview ? "inline-flex" : "hidden"} rounded-full border border-[#DCE3EE] bg-white p-0.5 lg:inline-flex`}
              >
                {[
                  {
                    id: "standard",
                    label: "Standard",
                    activeClass: "bg-blue-600 text-white shadow-xs",
                    idleClass: "text-blue-700/80 hover:bg-blue-50 hover:text-blue-800",
                    dot: "bg-blue-500",
                  },
                  {
                    id: "distributor",
                    label: "Distributor",
                    activeClass: "bg-emerald-600 text-white shadow-xs",
                    idleClass: "text-emerald-700/85 hover:bg-emerald-50 hover:text-emerald-800",
                    dot: "bg-emerald-500",
                  },
                  {
                    id: "premium",
                    label: "Premium",
                    activeClass: "bg-[#C8962E] text-white shadow-xs",
                    idleClass: "text-[#8C6413] hover:bg-[#FEF8EA] hover:text-[#6E4D0C]",
                    dot: "bg-[#C8962E]",
                  },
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
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold transition-colors ${
                        active ? tab.activeClass : tab.idleClass
                      }`}
                    >
                      {isPremTab ? (
                        <Crown className="size-2.5" strokeWidth={2.2} aria-hidden="true" />
                      ) : (
                        <span
                          aria-hidden="true"
                          className={`size-1.5 rounded-full ${active ? "bg-white/85" : tab.dot}`}
                        />
                      )}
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
              const effectivePreviewStatus = resolveStockStatus(
                { stockStatus, lowStockThreshold },
                totalStock
              );
              const stockDotClass =
                effectivePreviewStatus === "Out of Stock"
                  ? "bg-rose-500"
                  : effectivePreviewStatus === "Low Stock"
                    ? "bg-amber-500"
                    : effectivePreviewStatus === "Coming Soon"
                      ? "bg-[#0D1A3D]"
                      : "bg-emerald-500";

              const isOutOfStockPreview = effectivePreviewStatus === "Out of Stock";
              const isLowStockPreview = effectivePreviewStatus === "Low Stock";
              const isComingSoonPreview = effectivePreviewStatus === "Coming Soon";
              const hidePricePreview =
                isComingSoonPreview && (activePrice <= 0 || hidePriceWhenComingSoon);
              return (
                <div className={showMobilePreview ? "block" : "hidden lg:block"}>
                  <div className="bg-[#F4F6FA] p-3.5 sm:p-4">
                    <div className="mx-auto flex max-w-[280px] min-w-0 flex-col overflow-hidden rounded-2xl border border-[#DCE4F0] bg-white lg:max-w-none">
                      <div className="relative aspect-[3/4] w-full overflow-hidden rounded-t-[15px] bg-[#EEF2F7]">
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={name || "Preview"}
                            className={`size-full object-cover object-[50%_18%] ${
                              isOutOfStockPreview ? "opacity-75 grayscale-[20%]" : ""
                            }`}
                          />
                        ) : (
                          <div className="flex size-full flex-col items-center justify-center gap-2.5 bg-gradient-to-b from-[#F1F5F9] to-[#E8EEF5] px-6 text-center">
                            <span className="flex size-12 items-center justify-center rounded-2xl bg-white text-[#64748B] shadow-2xs ring-1 ring-inset ring-[#DCE4F0]">
                              <Images className="size-5" strokeWidth={1.6} aria-hidden="true" />
                            </span>
                            <p className="text-xs font-semibold text-[#334155]">
                              No image uploaded yet
                            </p>
                            <p className="text-[11px] leading-snug text-[#64748B]">
                              Upload a product photo to preview it here
                            </p>
                          </div>
                        )}

                        {badge && !isOutOfStockPreview && (
                          <div className="pointer-events-none absolute inset-x-3 top-3 pr-10">
                            <span
                              className={`inline-flex max-w-full items-center rounded-full px-2.5 py-1 text-[10.5px] font-semibold leading-tight tracking-[0.02em] shadow-xs ${getProductBadgeClass(badge)}`}
                            >
                              {badge}
                            </span>
                          </div>
                        )}

                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute right-2.5 top-2.5 flex size-9 items-center justify-center rounded-full text-white"
                        >
                          <Heart
                            className="size-[18px] drop-shadow-[0_1px_3px_rgba(4,11,30,0.65)]"
                            strokeWidth={1.85}
                          />
                        </span>

                        {isOutOfStockPreview && (
                          <div className="pointer-events-none absolute bottom-3 left-3 rounded-sm bg-primary-950 px-2 py-1 text-xs font-medium text-white">
                            Out of Stock
                          </div>
                        )}

                        {isComingSoonPreview && (
                          <div className="pointer-events-none absolute bottom-3 left-3">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#0D1A3D]/92 px-2.5 py-0.5 text-[10.5px] font-semibold leading-tight text-[#EAD08B] shadow-xs">
                              <span>Coming Soon</span>
                            </span>
                          </div>
                        )}

                        {isLowStockPreview && (
                          <div className="pointer-events-none absolute bottom-3 left-3">
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-600/95 px-2.5 py-0.5 text-[10.5px] font-semibold leading-tight text-white shadow-xs">
                              <span aria-hidden="true" className="size-1.5 rounded-full bg-amber-200" />
                              <span>Low Stock</span>
                            </span>
                          </div>
                        )}

                        {gallery.length > 1 && (
                          <div className="pointer-events-none absolute bottom-2.5 right-2.5 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                            {gallery.length} photos
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col px-3.5 pt-4 pb-3.5">
                        <p className="truncate text-xs leading-4 text-gray-600">
                          {matchedCategory?.name || "Category"}
                        </p>
                        <h3 className="mt-1 line-clamp-2 font-display text-[15px] font-semibold leading-snug text-primary-950">
                          {name || "Your product title"}
                        </h3>

                        <div className="mt-auto pt-4">
                          {hidePricePreview ? (
                            <div>
                              <span className="text-[15px] font-semibold leading-6 tracking-tight text-primary-700">
                                Coming Soon
                              </span>
                              <p className="mt-0.5 text-[11px] leading-4 text-gray-500">
                                Price announced at launch
                              </p>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 tabular-nums">
                              <span className="text-lg font-semibold leading-6 tracking-tight text-primary-500">
                                {activePrice > 0 ? formatNaira(activePrice) : "₦—"}
                              </span>
                              {strikePrice && activePrice > 0 && (
                                <s className="whitespace-nowrap text-[11px] leading-4 text-gray-600">
                                  {formatNaira(strikePrice)}
                                </s>
                              )}
                            </div>
                          )}
                          {!hidePricePreview && unitType === "bundle" && (
                            <p className="mt-1 text-[11px] leading-4 text-gray-600 tabular-nums">
                              <span>
                                Bundle of {pricingPreview.pieces}
                              </span>
                              {activePrice > 0 && (
                                <span>
                                  {" "}
                                  <span aria-hidden="true">· </span>
                                  {formatNaira(activePerPiece)} / pc
                                </span>
                              )}
                              {isPremPreview && !pricingPreview.hasCustomPrem
                                ? pricingPreview.hasCustomDist
                                  ? " · Uses dist"
                                  : " · Uses base"
                                : isDistPreview && !pricingPreview.hasCustomDist
                                  ? " · Uses base"
                                  : ""}
                            </p>
                          )}
                          {!hidePricePreview && unitType === "bale" && (
                            <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] leading-4 text-gray-600 tabular-nums">
                              <span className="inline-flex items-center rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
                                Bale
                              </span>
                              <span className="truncate">
                                {baleSizeLabel.trim() || "Bulk pack"}
                              </span>
                            </p>
                          )}
                          {unitType === "piece" &&
                            ((isPremPreview && !pricingPreview.hasCustomPrem) ||
                              (isDistPreview && !pricingPreview.hasCustomDist)) && (
                              <p className="mt-1 text-[11px] leading-4 text-gray-500">
                                {isPremPreview && pricingPreview.hasCustomDist
                                  ? "Uses distributor price"
                                  : "Uses base price"}
                              </p>
                            )}

                          <div className="pointer-events-none mt-4 grid grid-cols-[1.25fr_1fr] gap-2 select-none">
                            <span
                              className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold ${
                                isComingSoonPreview
                                  ? "border-[#0D1A3D]/20 bg-[#F4F6FC] text-[#0D1A3D]"
                                  : "border-primary-200 bg-primary-50 text-primary-700"
                              }`}
                            >
                              <ShoppingBag className="size-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
                              <span>
                                {isComingSoonPreview
                                  ? "Notify me"
                                  : isOutOfStockPreview
                                    ? "Sold out"
                                    : "Add to cart"}
                              </span>
                            </span>
                            <span className="inline-flex min-h-10 items-center justify-center gap-1 rounded-lg border border-gray-300 bg-white px-2 text-xs font-semibold text-gray-700">
                              <span>View</span>
                              <ArrowUpRight className="size-3.5 shrink-0" strokeWidth={1.85} aria-hidden="true" />
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </section>
        </div>
      </div>

      {/* Bottom Save & Cancel Action Bar (slim sticky thumb-bar on mobile, static card on desktop) */}
      <div className="sticky bottom-0 z-20 -mx-3 flex flex-col gap-2 rounded-t-2xl border-t border-[#E3EAF4] bg-white/98 px-3.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 shadow-[0_-10px_28px_-14px_rgba(13,26,61,0.18)] sm:static sm:mx-0 sm:flex-row sm:items-center sm:justify-between sm:rounded-2xl sm:border sm:bg-white sm:px-5 sm:py-3.5 sm:shadow-[0_6px_20px_-10px_rgba(13,26,61,0.1)]">
        <div
          className={`${hasPriceErrors ? "flex" : "hidden sm:flex"} flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[#64748B] sm:justify-start`}
        >
          <div className="hidden flex-wrap items-center gap-x-2 gap-y-0.5 sm:flex">
            <span className="font-semibold text-[#0D1A3D]">
              {isEdit ? "Editing" : "New product"}
            </span>
            <span>·</span>
            <span className="tabular-nums">
              {gallery.length} {gallery.length === 1 ? "photo" : "photos"}
            </span>
            <span>·</span>
            <span>{status}</span>
          </div>
          {hasPriceErrors && (
            <span className="w-full font-semibold text-rose-600 sm:w-auto">
              Fix price order to save
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 sm:justify-end">
          <Button
            type="button"
            variant="outlineWhite"
            shape="pill"
            onClick={() => router.push("/admin/products")}
            className="h-11 px-4 text-xs font-semibold normal-case tracking-normal sm:h-10 sm:px-5"
          >
            Cancel
          </Button>
          <button
            type="submit"
            disabled={saving || hasPriceErrors}
            className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#0D1A3D] px-5 text-[13px] font-semibold text-white shadow-sm transition-colors hover:bg-[#162857] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 sm:h-10 sm:flex-none sm:px-6 sm:text-xs"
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

      {isEdit && !isStaff && (initialProduct?.id || initialProduct?.slug) && (
        <ProductAlertsModal
          open={waitlistOpen}
          onOpenChange={setWaitlistOpen}
          productId={initialProduct.id || initialProduct.slug}
          productName={initialProduct.name || name}
          productSlug={initialProduct.slug || ""}
        />
      )}
    </form>
  );
}
