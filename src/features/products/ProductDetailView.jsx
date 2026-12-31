"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Bell,
  Boxes,
  CheckCircle2,
  Clock,
  Crown,
  Heart,
  Landmark,
  Layers,
  Mail,
  MapPin,
  PackageCheck,
  Pencil,
  Phone,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Truck,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { useCartStore } from "@/store/useCartStore";
import { useProductAlertsStore } from "@/store/useProductAlertsStore";
import { useRecentlyViewedStore } from "@/store/useRecentlyViewedStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useSessionStore } from "@/store/useSessionStore";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { isRichHtml, sanitizeRichTextHtml } from "@/lib/rich-text";
import {
  getBundleSize,
  getEffectiveMinOrderQtyForRole,
  getEffectivePricing,
  getUnitMeta,
  getDistributorMinQty,
  getMinOrderQtyForRole,
  getPremiumDistributorMinQty,
  getUnitPriceForRole,
  isMoqWaivedForLowStock,
  isOutOfStockForRole,
  resolveStockStatus,
  shouldHideProductPrice,
} from "@/services";
import { flyToCart } from "@/lib/fly-to-cart";
import { formatNaira } from "@/lib/format";
import { trackAddToCart, trackViewItem } from "@/lib/analytics";
import { STORE_INFO } from "@/lib/constants";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { CopyButton } from "@/components/shared/CopyButton";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { BagQuantity } from "@/components/storefront/BagQuantity";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductGalleryCarousel } from "@/components/storefront/ProductGalleryCarousel";
import { ProductReviewsSection } from "@/components/storefront/ProductReviewsSection";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { FormSuccessState } from "@/components/ui/form-success-state";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const PROMISES = [
  {
    icon: ShieldCheck,
    title: "Quality Checked",
    desc: "Inspected before dispatch",
  },
  {
    icon: Truck,
    title: "Fast Dispatch",
    desc: "Lagos & nationwide delivery",
  },
  {
    icon: PackageCheck,
    title: "Wholesale & Trade",
    desc: "Pieces, bundles & bales",
  },
];

export function ProductDetailView({
  product,
  related = [],
  productReviews = [],
}) {
  const role = useSessionStore((state) => state.role);
  const isDistributor = role === "wholesale" || role === "premium_wholesale";
  const unitMeta = getUnitMeta(product);
  const bundleSize = getBundleSize(product);
  const usualMinQuantity = getMinOrderQtyForRole(product, role);
  const moqWaived = isMoqWaivedForLowStock(product, role);
  const minQuantity = getEffectiveMinOrderQtyForRole(product, role);
  const remainingStock =
    product.totalStock !== null && product.totalStock !== undefined && Number.isFinite(Number(product.totalStock))
      ? Math.max(0, Math.floor(Number(product.totalStock)))
      : null;

  const [bundleCount, setBundleCount] = useState(minQuantity);
  const [openAccordions, setOpenAccordions] = useState([]);
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertPhone, setAlertPhone] = useState("");
  const [alertEmail, setAlertEmail] = useState("");
  const [alertSubmitting, setAlertSubmitting] = useState(false);
  const [alertError, setAlertError] = useState("");
  const [alertSent, setAlertSent] = useState(false);
  const [alertAlreadyOnList, setAlertAlreadyOnList] = useState(false);
  const [alertDuplicateMessage, setAlertDuplicateMessage] = useState("");
  const [alertEditingForm, setAlertEditingForm] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const alertSubscriptions = useProductAlertsStore((state) => state.subscriptions);
  const markAlertSubscribed = useProductAlertsStore((state) => state.markSubscribed);
  const savedAlert = mounted
    ? alertSubscriptions?.[String(product.id || "")] ||
      alertSubscriptions?.[String(product._id || "")] ||
      alertSubscriptions?.[String(product.slug || "")] ||
      null
    : null;
  const isAlertSubscribed = Boolean(savedAlert);
  const galleryRef = useRef(null);

  const user = useSessionStore((state) => state.user);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);

  const addItem = useCartStore((state) => state.addItem);
  const recordView = useRecentlyViewedStore((state) => state.recordView);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);

  useEffect(() => {
    if (bundleCount < minQuantity) {
      setBundleCount(minQuantity);
    }
  }, [bundleCount, minQuantity]);

  useEffect(() => {
    if (product?.slug) {
      recordView(product.slug);
      trackViewItem(product);
    }
  }, [product, recordView]);
  const wishlistIds = useWishlistStore((state) => state.productIds);

  const isSaved = wishlistIds.includes(product.id);
  const effectiveStockStatus = resolveStockStatus(product);
  const isOutOfStock = isOutOfStockForRole(product, role);
  const isLowStock = !isOutOfStock && effectiveStockStatus === "Low Stock";
  const isComingSoon = effectiveStockStatus === "Coming Soon";
  const isShortForMoq =
    !isComingSoon &&
    isOutOfStock &&
    Number(product.totalStock) > 0 &&
    Number(product.totalStock) < minQuantity;
  const displayStockStatus = isOutOfStock && !isComingSoon ? "Out of Stock" : effectiveStockStatus;

  const totalPieces = bundleCount * bundleSize;
  const pricing = getEffectivePricing(product, bundleCount, role);
  const activeBundlePrice = pricing.unitPrice;
  const hidePrice = shouldHideProductPrice(product);
  const hasPrice = activeBundlePrice > 0 && !hidePrice;
  const perPiecePrice = hasPrice ? Math.round(activeBundlePrice / bundleSize) : 0;
  const lineTotal = activeBundlePrice * bundleCount;
  const compareAtBundle =
    pricing.unlockedTier !== "none" && pricing.baseUnitPrice > activeBundlePrice
      ? pricing.baseUnitPrice
      : bundleCount > 1 || role === "wholesale" || role === "premium_wholesale"
        ? product.retailPrice > activeBundlePrice
          ? product.retailPrice
          : null
        : product.compareAtPrice && product.compareAtPrice > activeBundlePrice
          ? product.compareAtPrice
          : null;
  const compareAtLineTotal = compareAtBundle
    ? compareAtBundle * bundleCount
    : null;
  const discountPct =
    compareAtBundle && compareAtBundle > activeBundlePrice
      ? Math.round(
          ((compareAtBundle - activeBundlePrice) / compareAtBundle) * 100,
        )
      : 0;
  const totalSavings = compareAtLineTotal
    ? Math.max(0, compareAtLineTotal - lineTotal)
    : 0;

  const lowestTierPrice = product.tiers?.length
    ? Math.min(...product.tiers.map((t) => t.price))
    : product.wholesalePrice || null;
  const maxWholesaleDiscountPct =
    lowestTierPrice && product.retailPrice > lowestTierPrice
      ? Math.round(
          ((product.retailPrice - lowestTierPrice) / product.retailPrice) * 100,
        )
      : 0;

  const StatusIcon = isOutOfStock
    ? XCircle
    : isComingSoon
      ? Clock
      : isLowStock
        ? AlertTriangle
        : CheckCircle2;
  const statusPillClass = isOutOfStock
    ? "bg-error-50 text-error-700 ring-error-200"
    : isComingSoon
      ? "bg-[#0D1A3D] text-[#EAD08B] ring-[#0D1A3D]"
      : isLowStock
        ? "bg-warning-50 text-warning-800 ring-warning-200"
        : "bg-success-50 text-success-700 ring-success-200";

  const whatsappText = encodeURIComponent(
    `Hello Humaiddan Stores, I'd like to enquire or order:\n- ${product.name} (SKU: ${product.sku})\n- Quantity: ${unitMeta.formatQty(bundleCount)}${hasPrice ? `\n- Total: ${formatNaira(lineTotal)}` : ""}`,
  );

  function handleQuantityChange(nextBundles) {
    const clamped = moqWaived && remainingStock !== null
      ? Math.min(remainingStock, nextBundles)
      : nextBundles;
    setBundleCount(Math.max(minQuantity, clamped));
  }

  function selectTier(tier) {
    const targetBundles = Math.max(
      minQuantity,
      Math.ceil((tier.minQty || bundleSize) / bundleSize),
    );
    setBundleCount(targetBundles);
    toast.success(`Updated to ${unitMeta.formatQty(targetBundles)}`);
  }

  function handleWishlist() {
    const added = toggleWishlist(product.id);
    if (added === null) return;
    toast.success(added ? "Saved to favorites" : "Removed from favorites");
  }

  async function handleShare() {
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${product.name} | Humaiddan Stores`,
          text: `Check out ${product.name} at Humaiddan Stores`,
          url,
        });
        return;
      }
    } catch {
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Product link copied");
    } catch {
      toast.error("Could not copy link automatically.");
    }
  }

  useEffect(() => {
    if (!user) return;
    if (!alertPhone && user.phone) setAlertPhone(user.phone);
    if (!alertEmail && user.email) setAlertEmail(user.email);
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const canSubscribeAlert =
    effectiveStockStatus === "Coming Soon" || isOutOfStock || isLowStock;

  // Auto-open the Notify Me modal when navigated from a product card (?notify=1 or #notify).
  useEffect(() => {
    if (typeof window === "undefined" || !canSubscribeAlert) return;

    const shouldOpenFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const notifyParam = params.get("notify");
      return (
        notifyParam === "1" ||
        notifyParam === "true" ||
        window.location.hash === "#notify"
      );
    };

    let timerId = null;
    if (shouldOpenFromUrl()) {
      timerId = window.setTimeout(() => {
        setAlertOpen(true);
      }, 60);
    }

    const onHashChange = () => {
      if (window.location.hash === "#notify") {
        setAlertOpen(true);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    return () => {
      if (timerId) window.clearTimeout(timerId);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [canSubscribeAlert, product?.slug]);

  function handleAlertOpenChange(open) {
    setAlertOpen(open);
    if (open) {
      if (savedAlert && !alertSent && !alertAlreadyOnList) {
        setAlertEditingForm(false);
      }
      return;
    }
    if (!open) {
      setAlertSent(false);
      setAlertAlreadyOnList(false);
      setAlertDuplicateMessage("");
      setAlertEditingForm(false);
      setAlertError("");
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        let changed = false;
        if (url.searchParams.has("notify")) {
          url.searchParams.delete("notify");
          changed = true;
        }
        if (url.hash === "#notify") {
          url.hash = "";
          changed = true;
        }
        if (changed) {
          window.history.replaceState(
            null,
            "",
            `${url.pathname}${url.search}${url.hash}`
          );
        }
      }
    }
  }

  async function handleRestockSubmit(event) {
    event.preventDefault();
    setAlertError("");
    const cleanPhone = alertPhone.trim();
    const cleanEmail = alertEmail.trim();
    if (cleanPhone.replace(/\D/g, "").length < 7) {
      setAlertError("Enter a valid phone number.");
      return;
    }

    if (!isApiConfigured()) {
      markAlertSubscribed(product, { phone: cleanPhone, email: cleanEmail });
      setAlertAlreadyOnList(false);
      setAlertDuplicateMessage("");
      setAlertEditingForm(false);
      setAlertSent(true);
      toast.success("Restock alert saved (preview mode)");
      return;
    }

    setAlertSubmitting(true);
    try {
      const token =
        role !== "guest" ? await getValidAccessToken().catch(() => null) : null;
      const res = await commerceApi.subscribeProductAlert(
        product.id || product.slug,
        {
          phone: cleanPhone,
          email: cleanEmail,
          name: user?.name && user.name !== "Guest Visitor" ? user.name : "",
        },
        token || undefined
      );
      if (res?.alreadySubscribed) {
        setAlertAlreadyOnList(true);
        setAlertDuplicateMessage(
          res?.message ||
            "These details have already been registered for alerts on this product. Please check your details and try again."
        );
        setAlertSent(false);
        setAlertEditingForm(false);
        if (res?.duplicateField === "both") {
          markAlertSubscribed(product, { phone: cleanPhone, email: cleanEmail });
        }
        toast.info(
          res?.message ||
            "These details have already been registered. Please check and try again."
        );
      } else {
        markAlertSubscribed(product, { phone: cleanPhone, email: cleanEmail });
        setAlertAlreadyOnList(false);
        setAlertDuplicateMessage("");
        setAlertEditingForm(false);
        setAlertSent(true);
        toast.success(res?.message || "You're on the notify list!");
      }
    } catch (err) {
      setAlertError(err?.message || "Could not save your alert right now.");
    } finally {
      setAlertSubmitting(false);
    }
  }

  function handleAdd() {
    if (isOutOfStock) return;
    const payload = {
      productId: product.id,
      slug: product.slug,
      name: product.name,
      sku: product.sku,
      image: product.images[0],
      size: "",
      color: "",
      retailPrice: product.retailPrice,
      wholesalePrice: product.wholesalePrice,
      premiumWholesalePrice: product.premiumWholesalePrice ?? null,
      moq: product.moq,
      distributorMoq: getDistributorMinQty(product),
      premiumDistributorMoq: getPremiumDistributorMinQty(product),
      unitType: unitMeta.type,
      baleSizeLabel: unitMeta.baleSizeLabel,
      bundleSize,
      totalStock:
        product.totalStock !== undefined && product.totalStock !== null
          ? Number(product.totalStock)
          : null,
      stockStatus: effectiveStockStatus,
      tiers: product.tiers || [],
      quantity: bundleCount,
    };

    flyToCart({
      sourceEl: galleryRef.current,
      imageSrc: product.images[0],
      onArrive: () => {
        addItem(payload, { openDrawer: false });
        trackAddToCart(product, bundleCount, activeBundlePrice);
      },
      onFinish: () => {
        useCartStore.getState().openCart();
      },
    });
  }

  return (
    <div className="bg-gray-100 pb-24 lg:pb-0">
      {/* Subtle Navy-Tinted Breadcrumb Strip */}
      <div className="border-b border-gray-200 bg-white">
        <div className="site-container py-3.5">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Shop", href: "/shop" },
              {
                label: product.categoryName,
                href: `/categories/${product.categorySlug}`,
              },
              { label: product.name },
            ]}
          />
        </div>
      </div>

      <div className="site-container py-6 md:py-10 lg:py-12">
        <div className="grid gap-8 lg:grid-cols-[1.12fr_0.88fr] lg:items-start lg:gap-10 xl:gap-14">
          {/* Left: Elevated Gallery Showcase */}
          <div className="min-w-0 lg:sticky lg:top-24">
            <div
              ref={galleryRef}
              className="rounded-3xl border border-gray-200/80 bg-white p-2.5 shadow-sm shadow-primary-950/5 sm:p-4"
            >
              <ProductGalleryCarousel
                images={product.images}
                productName={product.name}
                badge={product.badge}
                isSaved={isSaved}
                onToggleWishlist={handleWishlist}
              />
            </div>

            {/* Role-Aware Banner Under Gallery */}
            {(() => {
              const isApprovedDist =
                role === "wholesale" || role === "premium_wholesale";
              const isPremiumDist = role === "premium_wholesale";
              const isPendingDist = role === "wholesale_applicant";
              const isRetailSignedIn = role === "retail";
              const isStaff = role === "admin" || role === "staff";
              const isAdmin = role === "admin";

              const BannerIcon = isPremiumDist
                ? Crown
                : isApprovedDist
                  ? BadgeCheck
                  : isPendingDist
                    ? Clock
                    : isStaff
                      ? ShieldCheck
                      : Store;

              const editProductHref = `/admin/products/${encodeURIComponent(
                product.slug || product.id || ""
              )}`;

              const bannerTitle = isPremiumDist
                ? "Premium Distributor Active"
                : isApprovedDist
                  ? "Distributor Account Active"
                  : isPendingDist
                    ? "Distributor Upgrade Pending"
                    : isAdmin
                      ? "Admin Workspace"
                      : isStaff
                        ? "Staff Account"
                        : isRetailSignedIn
                          ? "Upgrade to a Distributor"
                          : "Wholesale Rates. Go Distributor.";

              const bannerDesc = isApprovedDist
                ? unitMeta.type === "bundle"
                  ? `You're already enjoying distributor pricing on ${bundleSize}-piece packs. Manage bulk reorders in your dashboard.`
                  : unitMeta.type === "bale"
                    ? "You're already enjoying distributor pricing on whole bales. Manage bulk reorders in your dashboard."
                    : "You're already enjoying distributor pricing. Manage bulk reorders in your dashboard."
                : isPendingDist
                  ? "We're reviewing your distributor upgrade request. Check your status anytime from your dashboard."
                  : isStaff
                    ? "Quickly edit this product's prices, stock, photos, or waiting alerts in the admin console."
                    : isRetailSignedIn
                      ? `You're already signed in at wholesale pricing. Upgrade to a distributor account for extra volume discounts.`
                      : unitMeta.type === "bundle"
                        ? `All prices are wholesale (${bundleSize}-piece packs). Register as a distributor for extra volume discounts.`
                        : unitMeta.type === "bale"
                          ? "All prices are wholesale bale rates. Register as a distributor for extra volume discounts."
                          : "Register as a distributor for extra volume discounts on bulk orders.";

              const bannerHref = isApprovedDist || isPendingDist
                ? isPendingDist
                  ? "/dashboard/application"
                  : "/dashboard/quick-order"
                : isStaff
                  ? editProductHref
                  : "/distributor/apply";

              const bannerCta = isApprovedDist
                ? "Open Dashboard"
                : isPendingDist
                  ? "View Status"
                  : isStaff
                    ? "Edit Product"
                    : isRetailSignedIn
                      ? "Upgrade Now"
                      : "Register Now";

              return (
                <div
                  className={`mt-4 items-center justify-between gap-4 rounded-2xl bg-primary-900 px-5 py-4 text-white shadow-sm ${
                    isStaff ? "flex flex-col sm:flex-row sm:items-center" : "hidden sm:flex"
                  }`}
                >
                  <div className="flex w-full items-center gap-3 sm:w-auto">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-500/20 text-accent-300">
                      <BannerIcon className="size-4.5" strokeWidth={1.85} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-bold text-white">
                        {bannerTitle}
                      </p>
                      <p className="text-xs leading-relaxed text-white/78">
                        {bannerDesc}
                      </p>
                    </div>
                  </div>
                  <div className={`flex shrink-0 items-center gap-2 ${isStaff ? "w-full sm:w-auto" : ""}`}>
                    {isStaff && (
                      <Link
                        href="/admin"
                        className="inline-flex flex-1 items-center justify-center whitespace-nowrap rounded-full border border-white/25 bg-white/10 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-white transition-colors hover:bg-white/20 sm:flex-none"
                      >
                        Console
                      </Link>
                    )}
                    <Link
                      href={bannerHref}
                      className={`inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-accent-500 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-primary-950 transition-colors hover:bg-accent-400 ${
                        isStaff ? "flex-1 sm:flex-none" : ""
                      }`}
                    >
                      {isStaff && <Pencil className="size-3.5" aria-hidden="true" />}
                      <span>{bannerCta}</span>
                    </Link>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Right: Vibrant Clean White Details Column */}
          <div className="fade-up-soft min-w-0 rounded-3xl border border-gray-200/80 bg-white p-5 shadow-sm shadow-primary-950/5 sm:p-8">
            {/* Top Utility Row: Status + Bundle Pill + Quiet Save/Share Icons */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold ring-1 ${statusPillClass}`}
                >
                  <StatusIcon className="size-3.5 shrink-0" strokeWidth={2} />
                  <span>{displayStockStatus}</span>
                </span>
                {unitMeta.type === "piece" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200/90">
                    <Tag className="size-3.5 shrink-0 text-slate-500" strokeWidth={2} />
                    <span>Sold per Piece</span>
                  </span>
                )}
                {unitMeta.type === "bundle" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1 text-[11px] font-bold text-accent-900 ring-1 ring-accent-200">
                    <Layers className="size-3.5 shrink-0 text-accent-700" strokeWidth={2} />
                    <span>Sold in Bundles · {bundleSize} pcs</span>
                  </span>
                )}
                {unitMeta.type === "bale" && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-900 ring-1 ring-amber-200">
                    <Boxes className="size-3.5 shrink-0 text-amber-700" strokeWidth={2} />
                    <span>
                      {unitMeta.baleSizeLabel ? `Sold as a Bale · ${unitMeta.baleSizeLabel}` : "Sold as a Bale"}
                    </span>
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleWishlist}
                  aria-pressed={isSaved}
                  aria-label={
                    isSaved ? "Remove from favorites" : "Add to favorites"
                  }
                  title={isSaved ? "Saved to favorites" : "Add to favorites"}
                  className={`press-scale flex size-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                    isSaved
                      ? "border-secondary-200 bg-secondary-50 text-secondary-500 hover:bg-secondary-100"
                      : "border-gray-200 bg-gray-50 text-gray-600 hover:border-secondary-300 hover:bg-secondary-50 hover:text-secondary-500"
                  }`}
                >
                  <Heart
                    className={`size-4 ${isSaved ? "fill-current" : ""}`}
                    strokeWidth={1.75}
                  />
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  aria-label="Share product"
                  title="Share product"
                  className="press-scale flex size-9 items-center justify-center rounded-full border border-gray-200 bg-gray-50 text-gray-600 transition-colors hover:border-primary-300 hover:bg-primary-50 hover:text-primary-500 cursor-pointer"
                >
                  <Share2 className="size-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Eyebrow, Display Heading, Rating & SKU */}
            <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.16em] text-secondary-500">
              {product.categoryName} · {product.subcategory}
            </p>
            <h1 className="mt-2 font-display text-[clamp(1.85rem,3vw,2.5rem)] font-bold leading-[1.12] tracking-[-0.025em] text-primary-500">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-2.5 text-xs text-gray-600">
              <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-gray-800">
                <Star className="size-3.5 fill-accent-500 text-accent-500" />
                <strong className="font-bold text-gray-900 tabular-nums">
                  {Number(product.rating).toFixed(1)}
                </strong>
              </span>
              <span className="font-medium text-gray-600 tabular-nums">
                {product.reviewCount}{" "}
                {product.reviewCount === 1 ? "review" : "reviews"}
              </span>
            </div>

            {/* Price / Coming Soon Strip */}
            {isComingSoon && hidePrice ? (
              <div className="mt-6 rounded-2xl border border-[#DCE4F0] bg-gradient-to-br from-[#F4F6FC] to-[#EEF2F9] p-5">
                <div className="flex items-start gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
                    <Clock className="size-4.5" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold leading-snug text-[#0D1A3D]">
                      Coming Soon
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#526379]">
                      Price will be announced at launch. Tap below to get notified the moment this stock drops.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 rounded-2xl bg-primary-50/75 p-5 tabular-nums ring-1 ring-primary-100/80">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-sans text-[2rem] font-bold leading-none tracking-[-0.025em] text-primary-500 sm:text-[2.25rem]">
                    {hasPrice ? formatNaira(lineTotal) : "—"}
                  </span>
                  {compareAtLineTotal && (
                    <span className="font-sans text-base font-medium text-gray-400 line-through">
                      {formatNaira(compareAtLineTotal)}
                    </span>
                  )}
                  {discountPct > 0 && (
                    <span className="rounded-full bg-secondary-500 px-2.5 py-0.5 text-xs font-bold text-white">
                      -{discountPct}%
                    </span>
                  )}
                  {isComingSoon && (
                    <span className="rounded-full bg-[#0D1A3D] px-2.5 py-0.5 text-[10.5px] font-bold text-[#EAD08B]">
                      Launching soon
                    </span>
                  )}
                </div>

                {hasPrice && (
                  <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-gray-700">
                    <span className="font-sans font-semibold text-primary-700">
                      {unitMeta.type === "bundle"
                        ? `${formatNaira(activeBundlePrice)} per bundle (${bundleSize} pcs)`
                        : unitMeta.type === "bale"
                          ? `${formatNaira(activeBundlePrice)} per bale${unitMeta.baleSizeLabel ? ` (${unitMeta.baleSizeLabel})` : ""}`
                          : `${formatNaira(activeBundlePrice)} per piece`}
                    </span>
                    {unitMeta.showPerPiece && (
                      <>
                        <span aria-hidden="true" className="text-gray-400">
                          ·
                        </span>
                        <span className="font-sans font-medium text-gray-600">
                          {formatNaira(perPiecePrice)} / piece
                        </span>
                      </>
                    )}
                    {totalSavings > 0 && (
                      <span className="font-bold text-success-700">
                        · Save {formatNaira(totalSavings)}
                      </span>
                    )}
                  </div>
                )}

                {/* Smart Quantity-Unlocked Discount Status / Nudge */}
                {hasPrice && pricing.unlockedTier !== "none" && pricing.savingsPerUnit > 0 && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3 py-2 text-xs text-emerald-900">
                    <span className="inline-flex items-center rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.04em] text-white">
                      {pricing.discountLabel}
                    </span>
                    <span className="font-medium tabular-nums">
                      Unlocked! Saving <strong>{formatNaira(pricing.savingsPerUnit)}</strong> per {unitMeta.labelLower} ({pricing.savingsPct}% off)
                    </span>
                  </div>
                )}

                {hasPrice && !isOutOfStock && !isComingSoon && pricing.nextTier && (
                  pricing.isCloseToNextTier ? (
                    <div className="mt-3 space-y-2 rounded-xl border border-amber-200/90 bg-[#FFFBF2] px-3.5 py-2.5 text-xs text-[#6B4B10]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-medium tabular-nums">
                          Add{" "}
                          <strong className="text-[#0D1A3D]">
                            {pricing.nextTier.remainingQty}{" "}
                            {pricing.nextTier.remainingQty === 1 ? unitMeta.labelLower : unitMeta.pluralLower}
                          </strong>{" "}
                          more to unlock a{" "}
                          <strong className="text-emerald-700">
                            {pricing.nextTier.nextSavingsPct}% discount
                          </strong>{" "}
                          ({formatNaira(pricing.nextTier.nextUnitPrice)}/{unitMeta.shortLabel})
                        </p>
                        <button
                          type="button"
                          onClick={() => setBundleCount(pricing.nextTier.targetQty)}
                          className="inline-flex h-7 shrink-0 cursor-pointer items-center rounded-full border border-[#D4B46A] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] shadow-2xs transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
                        >
                          Set qty to {pricing.nextTier.targetQty}
                        </button>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-amber-200/60">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                          style={{ width: `${pricing.nextTier.progressPct}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2.5 text-[11.5px] font-medium text-[#526379] tabular-nums">
                      Buy {pricing.nextTier.targetQty}+{" "}
                      {pricing.nextTier.targetQty === 1 ? unitMeta.labelLower : unitMeta.pluralLower}{" "}
                      to unlock{" "}
                      <span className="font-semibold text-emerald-700">
                        {pricing.nextTier.nextSavingsPct}% off
                      </span>{" "}
                      ({formatNaira(pricing.nextTier.nextUnitPrice)}/{unitMeta.shortLabel}).
                    </p>
                  )
                )}
              </div>
            )}

            {/* Creative Selling Unit Card (Bale | Bundle | Piece) */}
            {unitMeta.type === "bale" ? (
              <div className="mt-5 flex items-start gap-3.5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-[#FFFBF2] to-orange-50/50 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-900 text-amber-100 shadow-2xs">
                  <Boxes className="size-4.5" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display text-[13.5px] font-bold text-amber-950">
                      Whole Bale Pack
                    </p>
                    <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-amber-800 ring-1 ring-inset ring-amber-200">
                      Bulk Bale
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-amber-900/80">
                    {unitMeta.baleSizeLabel
                      ? `Each sealed bale holds ${unitMeta.baleSizeLabel} - built for boutique owners and bulk resellers.`
                      : "Sealed whole wholesale bale packed for boutique restocking and high-margin resale."}
                  </p>
                </div>
              </div>
            ) : unitMeta.type === "bundle" ? (
              <div className="mt-5 flex items-start gap-3.5 rounded-2xl border border-[#DCE4F0] bg-gradient-to-br from-[#F4F6FC] via-[#FAFBFD] to-[#FEF8EA]/60 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B] shadow-2xs">
                  <Layers className="size-4.5" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-[13.5px] font-bold text-[#0D1A3D]">
                      Bundle of {bundleSize} {bundleSize === 1 ? "Piece" : "Pieces"}
                    </p>
                    {hasPrice && unitMeta.showPerPiece && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-[#DCE4F0] tabular-nums">
                        {formatNaira(perPiecePrice)} / pc
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1" aria-hidden="true">
                    {Array.from({ length: Math.min(bundleSize, 10) }).map((_, idx) => (
                      <span
                        key={idx}
                        className="h-1.5 w-3.5 rounded-full bg-[#0D1A3D]/20"
                      />
                    ))}
                    {bundleSize > 10 && (
                      <span className="ml-1 text-[10px] font-bold text-[#526379] tabular-nums">
                        +{bundleSize - 10}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#526379]">
                    Curated fixed-count pack ready to resell right out of the bag.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-5 flex items-start gap-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-white shadow-2xs">
                  <Tag className="size-4" strokeWidth={1.9} aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-[13.5px] font-bold text-slate-900">
                    Sold per Single Piece
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    Order the exact number of pieces you need - no fixed pack or bundle required.
                  </p>
                </div>
              </div>
            )}

            {/* Bundle Description & Contents */}
            <div className="mt-6 border-b border-gray-200 pb-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500">
                Product Description
              </p>
              {isRichHtml(product.description) ? (
                <div
                  className="mt-2 text-[14.5px] leading-[1.75] text-gray-700 [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:font-display [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-primary-950 [&_h4]:mt-2.5 [&_h4]:mb-1 [&_h4]:font-semibold [&_h4]:text-primary-900 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p+p]:mt-2.5 [&_strong]:font-semibold [&_strong]:text-gray-900 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichTextHtml(product.description),
                  }}
                />
              ) : (
                <p className="mt-2 whitespace-pre-line text-[14.5px] leading-[1.75] text-gray-700">
                  {product.description}
                </p>
              )}
            </div>

            {/* Quantity Stepper + CTA (hidden for Coming Soon, replaced by Launch Alert) */}
            {!isComingSoon && (
              <div className="mt-6 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary-500">
                    {unitMeta.type === "piece"
                      ? "Select Quantity"
                      : unitMeta.type === "bale"
                        ? "Select Bales"
                        : "Select Bundles"}
                  </p>
                  {(unitMeta.type === "bundle" || unitMeta.type === "bale" || usualMinQuantity > 1) && (
                    <span className="text-xs font-semibold text-accent-800">
                      {unitMeta.type === "bundle"
                        ? `1 bundle = ${bundleSize} pieces`
                        : unitMeta.type === "bale"
                          ? unitMeta.baleSizeLabel
                            ? `Whole bale · ${unitMeta.baleSizeLabel}`
                            : "Sold as whole bale"
                          : ""}
                      {moqWaived && remainingStock !== null
                        ? `${unitMeta.type !== "piece" ? " · " : ""}Usual min: ${usualMinQuantity} · Waived (${remainingStock} left)`
                        : minQuantity > 1
                          ? `${unitMeta.type !== "piece" ? " · " : ""}${
                              isDistributor ? "Distributor min" : "Min order"
                            }: ${minQuantity} ${minQuantity === 1 ? unitMeta.labelLower : unitMeta.pluralLower}`
                          : ""}
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <BagQuantity
                    value={bundleCount}
                    min={minQuantity}
                    max={moqWaived && remainingStock !== null ? remainingStock : undefined}
                    onChange={handleQuantityChange}
                    className="h-12 w-full shrink-0 justify-between rounded-xl border-gray-300 px-1 sm:w-auto sm:justify-center sm:px-0"
                  />
                  <Button
                    size="lg"
                    shape="rounded"
                    disabled={isOutOfStock || !hasPrice}
                    onClick={handleAdd}
                    className="press-scale h-12 min-h-12 w-full shrink-0 rounded-xl font-sans text-sm font-bold tracking-[0.02em] shadow-sm shadow-primary-950/15 sm:w-auto sm:flex-1"
                  >
                    {isOutOfStock ? (
                      <>
                        <XCircle className="size-4" />
                        <span>Out of Stock</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="size-4 shrink-0" strokeWidth={2} />
                        <span className="truncate tabular-nums">
                          Add {bundleCount}{" "}
                          {bundleCount === 1 ? unitMeta.labelLower : unitMeta.pluralLower} ·{" "}
                          {formatNaira(lineTotal)}
                        </span>
                      </>
                    )}
                  </Button>
                </div>

                {/* Live Order Summary Banner (only for bundle/bale or multi-qty) */}
                {moqWaived && remainingStock !== null && (
                  <p className="rounded-xl border border-sky-200 bg-sky-50/80 px-3.5 py-2.5 text-xs font-medium text-sky-900">
                    <span className="font-semibold">MOQ waived:</span> Only {remainingStock}{" "}
                    {remainingStock === 1 ? unitMeta.labelLower : unitMeta.pluralLower} left
                    (below your usual {usualMinQuantity} min). You can buy any amount up to{" "}
                    {remainingStock}.
                  </p>
                )}
                {isShortForMoq && (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                    Only {product.totalStock}{" "}
                    {Number(product.totalStock) === 1 ? unitMeta.labelLower : unitMeta.pluralLower}{" "}
                    left - below the minimum order of {minQuantity}{" "}
                    {minQuantity === 1 ? unitMeta.labelLower : unitMeta.pluralLower}.
                  </p>
                )}
                {!isShortForMoq && unitMeta.type !== "piece" && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-success-200/80 bg-success-50/65 px-4 py-3 text-xs tabular-nums">
                    <span className="inline-flex items-center gap-2 font-medium text-success-900">
                      <PackageCheck
                        className="size-4 shrink-0 text-success-700"
                        strokeWidth={1.85}
                      />
                      <span>
                        You&apos;ll receive{" "}
                        <strong className="font-bold text-success-900">
                          {bundleCount}{" "}
                          {bundleCount === 1 ? unitMeta.labelLower : unitMeta.pluralLower}
                        </strong>
                        {unitMeta.type === "bundle"
                          ? ` (${totalPieces} pieces total)`
                          : unitMeta.baleSizeLabel
                            ? ` (${unitMeta.baleSizeLabel} each)`
                            : " (whole bulk pack)"}
                      </span>
                    </span>
                    {unitMeta.showPerPiece && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 font-sans font-semibold text-success-800 ring-1 ring-success-200/80">
                        {formatNaira(perPiecePrice)} / pc
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Launch / Restock Alert Button (Coming Soon / Low / Out of Stock) */}
            {(isComingSoon || isOutOfStock || isLowStock) && (
              <DialogPrimitive.Root
                open={alertOpen}
                onOpenChange={handleAlertOpenChange}
              >
                <DialogPrimitive.Trigger asChild>
                  <Button
                    id="notify"
                    variant={isAlertSubscribed ? "outline" : isComingSoon ? "default" : "outline"}
                    size="lg"
                    shape="rounded"
                    className={`press-scale w-full rounded-xl ${
                      isAlertSubscribed
                        ? `${isComingSoon ? "mt-6 h-12 min-h-12" : "mt-3 h-11"} border-emerald-200 bg-[#EBFBF1] text-[#126B36] hover:border-emerald-300 hover:bg-[#DCFCE7]`
                        : isComingSoon
                          ? "mt-6 h-12 min-h-12 bg-[#0D1A3D] text-white hover:bg-[#162857]"
                          : "mt-3 h-11 border-primary-200"
                    }`}
                  >
                    {isAlertSubscribed ? (
                      <>
                        <CheckCircle2 className="size-4" />
                        <span>Alert set · We&apos;ll notify you</span>
                      </>
                    ) : (
                      <>
                        <Bell className="size-4" />
                        <span>
                          {isComingSoon
                            ? "Notify me when available"
                            : "Notify me when restocked"}
                        </span>
                      </>
                    )}
                  </Button>
                </DialogPrimitive.Trigger>

                <DialogPrimitive.Portal>
                  <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60 backdrop-blur-[3px]" />
                  <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-22px_60px_-15px_rgba(13,26,61,0.38)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[90dvh] sm:w-[min(94vw,460px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
                    {/* Midnight Navy Header */}
                    <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#0D1A3D] via-[#132556] to-[#0B1533] px-5 pb-5 pt-2.5 text-white sm:px-6 sm:py-5">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-[#EAD08B]/16 blur-2xl"
                      />
                      <span
                        aria-hidden="true"
                        className="mx-auto mb-3 block h-1 w-10 rounded-full bg-white/25 sm:hidden"
                      />
                      <div className="relative flex items-start gap-3.5 pr-9">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-[#EAD08B] ring-1 ring-inset ring-[#C9A24B]/45">
                          <Bell className="size-5" strokeWidth={1.8} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#EAD08B]">
                            {isComingSoon ? "Launch Alert" : "Restock Alert"}
                          </p>
                          <DialogPrimitive.Title className="mt-0.5 font-display text-lg font-semibold leading-snug text-white">
                            {isComingSoon
                              ? "Notify me when available"
                              : "Notify me when restocked"}
                          </DialogPrimitive.Title>
                          <DialogPrimitive.Description className="mt-1 text-xs leading-relaxed text-white/72">
                            {isComingSoon
                              ? "Be first to know as soon as this arrives in our Lagos shop."
                              : "Get a quick alert the moment fresh stock is ready to order."}
                          </DialogPrimitive.Description>
                        </div>
                      </div>
                      <DialogPrimitive.Close
                        aria-label="Close notify dialog"
                        className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/12 hover:text-white"
                      >
                        <X className="size-4" />
                      </DialogPrimitive.Close>
                    </div>

                    {/* Body */}
                    <div className="overflow-y-auto overscroll-contain p-5 sm:p-6">
                      {/* Compact Product Snapshot */}
                      <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#E6EBF3] bg-[#FAFBFD] p-3">
                        <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-xl bg-[#EEF2F7] ring-1 ring-black/6">
                          {product.images?.[0] ? (
                            <Image
                              src={getCloudinaryUrl(product.images[0], "thumb")}
                              alt={product.name}
                              fill
                              sizes="48px"
                              className="object-cover object-[50%_18%]"
                            />
                          ) : (
                            <Bell className="m-auto mt-5 size-4 text-[#94A3B8]" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-1 font-display text-sm font-semibold text-[#0D1A3D]">
                            {product.name}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[#64748B]">
                            {product.categoryName || unitMeta.label}
                            {product.sku ? ` · ${product.sku}` : ""}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[#8E6514] tabular-nums">
                            {isComingSoon && hidePrice
                              ? "Price announced at launch"
                              : hasPrice
                                ? formatNaira(activeBundlePrice)
                                : "Coming Soon"}
                          </p>
                        </div>
                      </div>

                      {alertAlreadyOnList && !alertEditingForm ? (
                        <div className="space-y-4">
                          <div className="rounded-2xl border border-amber-200 bg-amber-50/85 p-4">
                            <div className="flex items-start gap-3">
                              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                                <AlertTriangle className="size-4" aria-hidden="true" />
                              </span>
                              <div>
                                <p className="font-display text-sm font-semibold text-amber-950">
                                  Already registered
                                </p>
                                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                                  {alertDuplicateMessage ||
                                    "You've been registered before. Please check your details and try again."}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setAlertAlreadyOnList(false);
                                setAlertDuplicateMessage("");
                                setAlertEditingForm(true);
                              }}
                              className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
                            >
                              Check &amp; try again
                            </button>
                            <Button
                              type="button"
                              shape="pill"
                              onClick={() => handleAlertOpenChange(false)}
                              className="h-11 bg-[#0D1A3D] text-xs font-semibold text-white hover:bg-[#162857]"
                            >
                              Got it
                            </Button>
                          </div>
                        </div>
                      ) : (alertSent || (isAlertSubscribed && !alertEditingForm)) ? (
                        <div className="space-y-5 py-1 text-center">
                          <FormSuccessState
                            eyebrow="Alert Active"
                            title="You're on the list."
                            message={`We've saved ${(alertSent ? alertPhone : savedAlert?.phone) || "your number"}${(alertSent ? alertEmail.trim() : savedAlert?.email) ? ` and ${alertSent ? alertEmail.trim() : savedAlert?.email}` : ""}. We'll reach out as soon as ${product.name} is ready.`}
                            className="py-2"
                          />
                          <div className="flex flex-col gap-2">
                            <Button
                              type="button"
                              shape="pill"
                              onClick={() => handleAlertOpenChange(false)}
                              className="h-11 w-full bg-[#0D1A3D] text-xs font-semibold text-white hover:bg-[#162857]"
                            >
                              Done
                            </Button>
                            <button
                              type="button"
                              onClick={() => {
                                setAlertSent(false);
                                setAlertEditingForm(true);
                              }}
                              className="cursor-pointer py-1 text-xs font-medium text-[#64748B] underline-offset-4 hover:text-[#0D1A3D] hover:underline"
                            >
                              Add a different phone or email
                            </button>
                          </div>
                        </div>
                      ) : (
                        <form onSubmit={handleRestockSubmit} className="space-y-4">
                          {alertError && (
                            <FormAlert
                              variant="error"
                              message={alertError}
                              onClose={() => setAlertError("")}
                            />
                          )}

                          <FormField
                            id="restock-phone"
                            label="Phone / WhatsApp Number"
                            required
                          >
                            <PhoneInput
                              id="restock-phone"
                              required
                              placeholder="0803 000 0000"
                              value={alertPhone}
                              onChange={(val) =>
                                setAlertPhone(
                                  typeof val === "string"
                                    ? val
                                    : val?.target?.value || ""
                                )
                              }
                            />
                          </FormField>

                          <FormField
                            id="restock-email"
                            label="Email Address"
                            hint="Optional"
                          >
                            <Input
                              id="restock-email"
                              type="email"
                              autoComplete="email"
                              leftIcon={Mail}
                              placeholder="you@example.com"
                              value={alertEmail}
                              onChange={(e) => setAlertEmail(e.target.value)}
                            />
                          </FormField>

                          <button
                            type="submit"
                            disabled={alertSubmitting}
                            className="press-scale inline-flex h-12 w-full cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-full bg-[#0D1A3D] px-6 text-sm font-semibold text-white shadow-[0_8px_20px_-10px_rgba(13,26,61,0.55)] transition-colors hover:bg-[#162857] disabled:opacity-60"
                          >
                            <Bell className="size-4 text-[#EAD08B]" aria-hidden="true" />
                            <span>
                              {alertSubmitting ? "Saving alert..." : "Notify me"}
                            </span>
                          </button>

                          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-[#64748B]">
                            <ShieldCheck className="size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                            <span>No spam. We only message you once this item is ready.</span>
                          </p>
                        </form>
                      )}
                    </div>
                  </DialogPrimitive.Content>
                </DialogPrimitive.Portal>
              </DialogPrimitive.Root>
            )}

            {/* Quiet Brand Promise Strip (Toned Down) */}
            <div className="mt-6 grid grid-cols-1 gap-3 border-t border-gray-200 pt-6 sm:grid-cols-3 sm:gap-2.5">
              {PROMISES.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex items-center gap-3 rounded-xl border border-gray-200/70 bg-gray-50/70 p-3 sm:flex-col sm:items-start sm:gap-2"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-gray-600 ring-1 ring-gray-200">
                    <Icon className="size-4" strokeWidth={1.75} />
                  </span>
                  <div className="min-w-0">
                    <p className="font-display text-xs font-bold text-gray-900">
                      {title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-gray-600">
                      {desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Quiet Human Help WhatsApp Link */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-xs text-gray-600">
              <span>Need help?</span>
              <a
                href={`${STORE_INFO.whatsapp}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-success-700 underline decoration-whatsapp/50 underline-offset-4 transition-colors hover:text-success-800"
              >
                <WhatsAppIcon className="size-3.5 text-whatsapp" />
                <span>Ask us directly on WhatsApp</span>
              </a>
            </div>

            {/* Clean Editorial Accordions (Collapsible Wholesale Tiers) */}
            <Accordion
              type="multiple"
              value={openAccordions}
              onValueChange={setOpenAccordions}
              className="mt-6 border-t border-gray-200"
            >
              {product.tiers?.length > 0 && (
                <AccordionItem
                  value="wholesale"
                  className="border-b border-gray-200"
                >
                  <AccordionTrigger className="py-4 hover:no-underline">
                    <span className="flex flex-1 flex-wrap items-center justify-between gap-2 pr-3 text-left">
                      <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-primary-500">
                        <Tag
                          className="size-4 text-secondary-500"
                          strokeWidth={1.9}
                        />
                        <span>Distributor &amp; Wholesale Pricing</span>
                      </span>
                      {maxWholesaleDiscountPct > 0 && (
                        <span className="rounded-full bg-secondary-50 px-2.5 py-0.5 font-sans text-[11px] font-bold text-secondary-600 ring-1 ring-secondary-200">
                          From {formatNaira(lowestTierPrice)} · Save{" "}
                          {maxWholesaleDiscountPct}%
                        </span>
                      )}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-5">
                    <p className="text-xs leading-relaxed text-gray-600">
                      Click any tier below to set your bundle quantity and unlock
                      discounted per-bundle rates. Sample pricing shown.
                    </p>
                    <div className="mt-3 space-y-2 tabular-nums">
                      {product.tiers.map((tier) => {
                        const minBundles = Math.max(
                          1,
                          Math.ceil((tier.minQty || bundleSize) / bundleSize),
                        );
                        const maxBundles = tier.maxQty
                          ? Math.floor(tier.maxQty / bundleSize)
                          : null;
                        const isTierActive =
                          totalPieces >= tier.minQty &&
                          (!tier.maxQty || totalPieces <= tier.maxQty);
                        const tierDiscount =
                          product.retailPrice > tier.price
                            ? Math.round(
                                ((product.retailPrice - tier.price) /
                                  product.retailPrice) *
                                  100,
                              )
                            : 0;
                        const bundleRange = maxBundles
                          ? minBundles === maxBundles
                            ? `${minBundles} ${minBundles === 1 ? "bundle" : "bundles"}`
                            : `${minBundles} to ${maxBundles} bundles`
                          : `${minBundles}+ bundles`;
                        return (
                          <button
                            key={tier.label}
                            type="button"
                            onClick={() => selectTier(tier)}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                              isTierActive
                                ? "border-primary-500 bg-primary-50 text-primary-500 ring-1 ring-primary-500/20"
                                : "border-gray-200 bg-gray-50 text-gray-800 hover:border-primary-300 hover:bg-white"
                            }`}
                          >
                            <div>
                              <p className="text-xs font-bold text-primary-500">
                                {bundleRange}
                              </p>
                              <p className="text-[11px] text-gray-600">
                                {tier.label}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="font-sans text-sm font-bold text-primary-500">
                                {formatNaira(tier.price)}
                                <span className="text-[11px] font-medium text-gray-500">
                                  {" "}
                                  / bundle
                                </span>
                              </p>
                              {tierDiscount > 0 && (
                                <p className="text-[10.5px] font-bold text-secondary-600">
                                  Save {tierDiscount}% (
                                  {formatNaira(
                                    Math.round(tier.price / bundleSize),
                                  )}
                                  /pc)
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <Link
                      href={
                        role === "wholesale" || role === "premium_wholesale"
                          ? "/dashboard/quick-order"
                          : role === "wholesale_applicant"
                            ? "/dashboard/application"
                            : "/distributor/apply"
                      }
                      className="mt-3.5 inline-flex text-xs font-semibold text-primary-500 underline decoration-accent-500 underline-offset-4 hover:text-accent-600"
                    >
                      {role === "wholesale" || role === "premium_wholesale"
                        ? "Open your Distributor dashboard"
                        : role === "wholesale_applicant"
                          ? "Track your Distributor upgrade status"
                          : role === "retail"
                            ? "Upgrade to a Distributor for extra volume discounts"
                            : "Register as a Distributor for extra volume discounts"}
                    </Link>
                  </AccordionContent>
                </AccordionItem>
              )}

              <AccordionItem
                value="ordering"
                className="border-b border-gray-200"
              >
                <AccordionTrigger className="py-4 hover:no-underline">
                  <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-primary-500">
                    <PackageCheck
                      className="size-4 shrink-0 text-accent-700"
                      strokeWidth={1.9}
                    />
                    <span>How to Order</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-5 pt-1">
                  <div className="divide-y divide-gray-200/80 rounded-xl border border-gray-200/80 bg-gray-50/70">
                    {/* Selling Unit / Pack Size */}
                    <div className="flex items-start gap-3 p-3.5 sm:p-4">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-600 ring-1 ring-gray-200">
                        <PackageCheck className="size-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[13px] font-bold text-gray-900">
                          {unitMeta.type === "piece"
                            ? "Single Pieces"
                            : unitMeta.type === "bale"
                              ? "Whole Bale"
                              : "Bundle Size"}
                        </p>
                        <p className="mt-1 text-[13px] leading-[1.6] text-gray-600">
                          {unitMeta.type === "piece"
                            ? `Sold per piece. Minimum order is ${minQuantity} ${minQuantity === 1 ? "piece" : "pieces"}.`
                            : unitMeta.type === "bale"
                              ? `Sold as a complete bale${unitMeta.baleSizeLabel ? ` (${unitMeta.baleSizeLabel})` : ""}. Minimum order is ${minQuantity} ${minQuantity === 1 ? "bale" : "bales"}.`
                              : `Each bundle contains ${bundleSize} pieces. Minimum order is ${minQuantity} ${minQuantity === 1 ? "bundle" : "bundles"}.`}
                        </p>
                      </div>
                    </div>

                    {/* Bank Transfer Payment */}
                    <div className="flex items-start gap-3 p-3.5 sm:p-4">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-600 ring-1 ring-gray-200">
                        <Landmark className="size-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[13px] font-bold text-gray-900">
                          How to Pay
                        </p>
                        <p className="mt-1 text-[13px] leading-[1.6] text-gray-600">
                          Transfer to our official {STORE_INFO.bankAccount.bankName} account at checkout, then upload your receipt.
                        </p>
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2">
                          <div className="min-w-0">
                            <p className="font-sans text-[13px] font-bold tracking-[0.03em] text-primary-500 tabular-nums">
                              {STORE_INFO.bankAccount.accountNumber}
                            </p>
                            <p className="text-[11px] text-gray-500">
                              {STORE_INFO.bankAccount.accountName} · {STORE_INFO.bankAccount.bankName}
                            </p>
                          </div>
                          <CopyButton
                            value={STORE_INFO.bankAccount.accountNumber}
                            label="Copy"
                            variant="light"
                            className="min-h-8 shrink-0 px-2.5 text-[10.5px]"
                          />
                        </div>
                      </div>
                    </div>

                    {/* Quality Check */}
                    <div className="flex items-start gap-3 p-3.5 sm:p-4">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-600 ring-1 ring-gray-200">
                        <ShieldCheck className="size-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[13px] font-bold text-gray-900">
                          Quality Checked
                        </p>
                        <p className="mt-1 text-[13px] leading-[1.6] text-gray-600">
                          We inspect every bundle carefully before packing and sending out your order.
                        </p>
                      </div>
                    </div>

                    {/* Order Support */}
                    <div className="flex items-start gap-3 p-3.5 sm:p-4">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-600 ring-1 ring-gray-200">
                        <Phone className="size-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[13px] font-bold text-gray-900">
                          Need Help Ordering?
                        </p>
                        <p className="mt-1 text-[13px] leading-[1.6] text-gray-600">
                          Call or WhatsApp{" "}
                          <a
                            href={STORE_INFO.phoneHref}
                            className="font-semibold text-primary-500 underline decoration-gray-300 underline-offset-4 hover:decoration-primary-500 tabular-nums"
                          >
                            {STORE_INFO.phone}
                          </a>
                          . Open {STORE_INFO.hours}.
                        </p>
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem
                value="shipping"
                className="border-b border-gray-200"
              >
                <AccordionTrigger className="py-4 hover:no-underline">
                  <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-primary-500">
                    <Truck
                      className="size-4 shrink-0 text-primary-500"
                      strokeWidth={1.9}
                    />
                    <span>Delivery Information</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="pb-5 pt-1">
                  <div className="divide-y divide-gray-200/80 rounded-xl border border-gray-200/80 bg-gray-50/70">
                    {/* Shop Pickup */}
                    <div className="flex items-start gap-3 p-3.5 sm:p-4">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-600 ring-1 ring-gray-200">
                        <Store className="size-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-display text-[13px] font-bold text-gray-900">
                            Pickup in Shop
                          </p>
                          <span className="rounded-full bg-success-50 px-2 py-0.5 text-[10.5px] font-semibold text-success-700 ring-1 ring-success-200/80">
                            Free
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] leading-[1.6] text-gray-600">
                          {STORE_INFO.address}
                        </p>
                        <p className="mt-1 text-xs font-medium text-gray-500">
                          Open {STORE_INFO.hours}
                        </p>
                      </div>
                    </div>

                    {/* Lagos Dispatch */}
                    <div className="flex items-start gap-3 p-3.5 sm:p-4">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-600 ring-1 ring-gray-200">
                        <Truck className="size-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-display text-[13px] font-bold text-gray-900">
                            Dispatch Delivery (Lagos)
                          </p>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-gray-700 ring-1 ring-gray-200">
                            Set by app
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] leading-[1.6] text-gray-600">
                          Fee is determined by the delivery app used to book your rider.
                        </p>
                      </div>
                    </div>

                    {/* Park Delivery */}
                    <div className="flex items-start gap-3 p-3.5 sm:p-4">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-600 ring-1 ring-gray-200">
                        <MapPin className="size-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-display text-[13px] font-bold text-gray-900">
                            Park Delivery (Interstate)
                          </p>
                          <span className="rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-gray-700 ring-1 ring-gray-200">
                            With driver
                          </span>
                        </div>
                        <p className="mt-1 text-[13px] leading-[1.6] text-gray-600">
                          Sent to your nearest motor park across Nigeria on Tuesdays and Fridays only. Fee is agreed directly with the driver.
                        </p>
                      </div>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>
      </div>

      {/* Distinct Band 3: Editorial Buyer Reviews Section */}
      <ProductReviewsSection
        product={product}
        productReviews={productReviews}
      />

      {/* Distinct Band 4: Related Bundles Section */}
      {related.length > 0 && (
        <section className="border-t border-gray-200 bg-gray-100 py-16 md:py-24">
          <div className="site-container">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-secondary-500">
                  Complete Your Restock
                </p>
                <h2 className="display-heading mt-2 text-[clamp(1.9rem,3.4vw,2.75rem)] text-primary-500">
                  YOU MAY ALSO{" "}
                  <span className="display-italic text-accent-600">LIKE.</span>
                </h2>
              </div>
              <Link
                href="/shop"
                className="group inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-[#DCE2EE] bg-[#F5F6F8] px-5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
              >
                <span>View all products</span>
                <ArrowRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
              </Link>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4 lg:gap-6 2xl:gap-7">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Mobile Sticky Action Bar (unit-aware + Coming Soon safe) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-3">
          {isComingSoon ? (
            <>
              <div className="min-w-0 font-sans">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#0D1A3D]">
                  Coming Soon
                </p>
                <p className="truncate text-sm font-bold text-primary-700 tabular-nums">
                  {hasPrice ? formatNaira(activeBundlePrice) : "Price at launch"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAlertOpen(true)}
                className={`press-scale inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-5 font-sans text-xs font-bold ${
                  isAlertSubscribed
                    ? "border border-emerald-200 bg-[#EBFBF1] text-[#126B36]"
                    : "bg-[#0D1A3D] text-white"
                }`}
              >
                {isAlertSubscribed ? (
                  <>
                    <CheckCircle2 className="size-4" />
                    <span>Alert set</span>
                  </>
                ) : (
                  <>
                    <Bell className="size-4" />
                    <span>Notify me</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <div className="min-w-0 font-sans tabular-nums">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-accent-800">
                  {unitMeta.formatLineMeta(bundleCount)}
                </p>
                <p className="text-lg font-bold text-primary-500">
                  {hasPrice ? formatNaira(lineTotal) : "—"}
                </p>
              </div>
              <Button
                size="lg"
                shape="rounded"
                disabled={isOutOfStock || !hasPrice}
                onClick={handleAdd}
                className="press-scale h-11 shrink-0 rounded-xl px-5 font-sans text-xs font-bold"
              >
                <ShoppingBag className="size-4" />
                <span>{isOutOfStock ? "Sold out" : "Add to cart"}</span>
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
