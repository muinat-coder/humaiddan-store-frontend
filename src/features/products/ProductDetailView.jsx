"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Bell,
  CheckCircle2,
  Heart,
  Landmark,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Tag,
  Truck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useRecentlyViewedStore } from "@/store/useRecentlyViewedStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getBundleSize, getUnitPriceForRole } from "@/services";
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
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { FormSuccessState } from "@/components/ui/form-success-state";
import { Input } from "@/components/ui/input";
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
    desc: "10-piece bundles & cartons",
  },
];

export function ProductDetailView({
  product,
  related = [],
  productReviews = [],
}) {
  const bundleSize = getBundleSize(product);
  const minQuantity = 1;

  const [bundleCount, setBundleCount] = useState(minQuantity);
  const [openAccordions, setOpenAccordions] = useState([]);
  const [alertEmail, setAlertEmail] = useState("");
  const [alertSent, setAlertSent] = useState(false);
  const galleryRef = useRef(null);

  const addItem = useCartStore((state) => state.addItem);
  const recordView = useRecentlyViewedStore((state) => state.recordView);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);

  useEffect(() => {
    if (product?.slug) {
      recordView(product.slug);
      trackViewItem(product);
    }
  }, [product, recordView]);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);

  const isSaved = wishlistIds.includes(product.id);
  const isOutOfStock = product.stockStatus === "Out of Stock";
  const isLowStock = product.stockStatus === "Low Stock";

  const totalPieces = bundleCount * bundleSize;
  const activeBundlePrice = getUnitPriceForRole(
    { ...product, quantity: bundleCount },
    role,
  );
  const perPiecePrice = Math.round(activeBundlePrice / bundleSize);
  const lineTotal = activeBundlePrice * bundleCount;
  const compareAtBundle =
    bundleCount > 1 || role === "wholesale" || role === "premium_wholesale"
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
    : isLowStock
      ? AlertTriangle
      : CheckCircle2;
  const statusPillClass = isOutOfStock
    ? "bg-error-50 text-error-700 ring-error-200"
    : isLowStock
      ? "bg-warning-50 text-warning-800 ring-warning-200"
      : "bg-success-50 text-success-700 ring-success-200";

  const whatsappText = encodeURIComponent(
    `Hello Humaiddan Stores, I'd like to enquire or order:\n- ${product.name} (SKU: ${product.sku})\n- Quantity: ${bundleCount} ${bundleCount === 1 ? "bundle" : "bundles"} (${totalPieces} pcs total)\n- Total: ${formatNaira(lineTotal)}`,
  );

  function handleQuantityChange(nextBundles) {
    setBundleCount(Math.max(minQuantity, nextBundles));
  }

  function selectTier(tier) {
    const targetBundles = Math.max(
      minQuantity,
      Math.ceil((tier.minQty || bundleSize) / bundleSize),
    );
    setBundleCount(targetBundles);
    toast.success(
      `Updated to ${targetBundles} ${targetBundles === 1 ? "bundle" : "bundles"} (${targetBundles * bundleSize} pcs)`,
    );
  }

  function handleWishlist() {
    const added = toggleWishlist(product.id);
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

  function handleRestockSubmit(event) {
    event.preventDefault();
    if (!alertEmail.trim()) return;
    setAlertSent(true);
    toast.success("Restock alert saved (simulated)");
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
      moq: product.moq,
      bundleSize,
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
              { label: "Home", href: "/home" },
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

            {/* Role-Aware Distributor Banner Under Gallery (Desktop) */}
            {(() => {
              const isApprovedDist =
                role === "wholesale" || role === "premium_wholesale";
              const isPendingDist = role === "wholesale_applicant";
              const isRetailSignedIn = role === "retail";
              const isStaff = role === "admin" || role === "content_editor";

              const bannerTitle = isApprovedDist
                ? "Distributor Account Active"
                : isPendingDist
                  ? "Distributor Upgrade Pending"
                  : isStaff
                    ? "Staff Account"
                    : isRetailSignedIn
                      ? "Upgrade to a Distributor"
                      : "Wholesale Rates. Go Distributor.";

              const bannerDesc = isApprovedDist
                ? `You're already enjoying distributor pricing on ${bundleSize}-piece packs. Manage bulk reorders in your dashboard.`
                : isPendingDist
                  ? "We're reviewing your distributor upgrade request. Check your status anytime from your dashboard."
                  : isStaff
                    ? "Manage product catalog, categories, and distributor applications from the admin workspace."
                    : isRetailSignedIn
                      ? `You're already signed in at wholesale pricing. Upgrade to a distributor account for extra volume discounts.`
                      : `All prices are wholesale (${bundleSize}-piece packs). Register as a distributor for extra volume discounts.`;

              const bannerHref = isApprovedDist || isPendingDist
                ? "/wholesale/dashboard"
                : isStaff
                  ? "/admin"
                  : "/distributor/apply";

              const bannerCta = isApprovedDist
                ? "Open Dashboard"
                : isPendingDist
                  ? "View Status"
                  : isStaff
                    ? "Open Admin"
                    : isRetailSignedIn
                      ? "Upgrade Now"
                      : "Register Now";

              return (
                <div className="mt-4 hidden items-center justify-between gap-4 rounded-2xl bg-primary-900 px-5 py-4 text-white shadow-sm sm:flex">
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-500/20 text-accent-300">
                      <Sparkles className="size-4.5" strokeWidth={1.85} />
                    </span>
                    <div>
                      <p className="font-display text-sm font-bold text-white">
                        {bannerTitle}
                      </p>
                      <p className="text-xs leading-relaxed text-white/78">
                        {bannerDesc}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={bannerHref}
                    className="shrink-0 whitespace-nowrap rounded-full bg-accent-500 px-4 py-2 text-[11px] font-bold uppercase tracking-[0.08em] text-primary-950 transition-colors hover:bg-accent-400"
                  >
                    {bannerCta}
                  </Link>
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
                  <span>{product.stockStatus}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-50 px-3 py-1 text-[11px] font-bold text-accent-900 ring-1 ring-accent-200">
                  <PackageCheck
                    className="size-3.5 shrink-0 text-accent-700"
                    strokeWidth={2}
                  />
                  <span>Bundle of {bundleSize} pcs</span>
                </span>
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

            {/* Soft Navy-Tinted Price Strip (Colorful, Clean, Zero Top Border) */}
            <div className="mt-6 rounded-2xl bg-primary-50/75 p-5 tabular-nums ring-1 ring-primary-100/80">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-sans text-[2rem] font-bold leading-none tracking-[-0.025em] text-primary-500 sm:text-[2.25rem]">
                  {formatNaira(lineTotal)}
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
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-gray-700">
                <span className="font-sans font-semibold text-primary-700">
                  {formatNaira(activeBundlePrice)} per bundle ({bundleSize} pcs)
                </span>
                <span aria-hidden="true" className="text-gray-400">
                  ·
                </span>
                <span className="font-sans font-medium text-gray-600">
                  {formatNaira(perPiecePrice)} / piece
                </span>
                {totalSavings > 0 && (
                  <span className="font-bold text-success-700">
                    · Save {formatNaira(totalSavings)}
                  </span>
                )}
              </div>
            </div>

            {/* Bundle Description & Contents */}
            <div className="mt-6 border-b border-gray-200 pb-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500">
                Bundle Description
              </p>
              <p className="mt-2 text-[14.5px] leading-[1.75] text-gray-700">
                {product.description}
              </p>
            </div>

            {/* Bundle Quantity Stepper + Live Piece Summary + Primary CTA */}
            <div className="mt-6 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-primary-500">
                  Select Bundles
                </p>
                <span className="text-xs font-semibold text-accent-800">
                  1 bundle = {bundleSize} pieces
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <BagQuantity
                  value={bundleCount}
                  min={minQuantity}
                  onChange={handleQuantityChange}
                  className="h-12 w-full shrink-0 justify-between rounded-xl border-gray-300 px-1 sm:w-auto sm:justify-center sm:px-0"
                />
                <Button
                  size="lg"
                  shape="rounded"
                  disabled={isOutOfStock}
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
                        {bundleCount === 1 ? "bundle" : "bundles"} ·{" "}
                        {formatNaira(lineTotal)}
                      </span>
                    </>
                  )}
                </Button>
              </div>

              {/* Live Bundle Summary Banner (Subtle Sage Tone - Distinct from Stepper & Price Box) */}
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
                      {bundleCount === 1 ? "bundle" : "bundles"}
                    </strong>{" "}
                    ({totalPieces} pieces total)
                  </span>
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 font-sans font-semibold text-success-800 ring-1 ring-success-200/80">
                  {formatNaira(perPiecePrice)} / pc
                </span>
              </div>
            </div>

            {/* Restock Alert Button (Low / Out of Stock only) */}
            {(isOutOfStock || isLowStock) && (
              <Dialog
                onOpenChange={(open) => {
                  if (!open) setAlertSent(false);
                }}
              >
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="lg"
                    shape="rounded"
                    className="press-scale mt-3 h-11 w-full rounded-xl border-primary-200"
                  >
                    <Bell className="size-4" />
                    <span>Notify me when restocked</span>
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  {alertSent ? (
                    <FormSuccessState
                      eyebrow="Alert Saved"
                      title="You're on the list."
                      message={`We'll notify ${alertEmail} when ${product.name} is restocked. (Stage 1 simulation)`}
                      className="py-4 sm:py-6"
                    />
                  ) : (
                    <>
                      <DialogTitle>Restock Alert</DialogTitle>
                      <DialogDescription>
                        Enter your email to be notified as soon as{" "}
                        <strong className="text-gray-900">
                          {product.name}
                        </strong>{" "}
                        is back in stock.
                      </DialogDescription>
                      <form
                        onSubmit={handleRestockSubmit}
                        className="mt-5 space-y-4"
                      >
                        <FormField
                          id="restock-email"
                          label="Email Address"
                          required
                        >
                          <Input
                            id="restock-email"
                            type="email"
                            required
                            leftIcon={Mail}
                            placeholder="you@example.com"
                            value={alertEmail}
                            onChange={(e) => setAlertEmail(e.target.value)}
                          />
                        </FormField>
                        <Button
                          type="submit"
                          shape="rounded"
                          className="w-full rounded-xl"
                        >
                          <Bell className="size-4" />
                          <span>Save Restock Alert</span>
                        </Button>
                      </form>
                    </>
                  )}
                </DialogContent>
              </Dialog>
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
                        role === "wholesale" ||
                        role === "premium_wholesale" ||
                        role === "wholesale_applicant"
                          ? "/wholesale/dashboard"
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
                    {/* Bundle Size */}
                    <div className="flex items-start gap-3 p-3.5 sm:p-4">
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-gray-600 ring-1 ring-gray-200">
                        <PackageCheck className="size-4" strokeWidth={1.75} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-display text-[13px] font-bold text-gray-900">
                          Bundle Size
                        </p>
                        <p className="mt-1 text-[13px] leading-[1.6] text-gray-600">
                          Each bundle contains {bundleSize} pieces. Minimum order is 1 bundle.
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
      {productReviews.length > 0 && (() => {
        const starCounts = [5, 4, 3, 2, 1].map((stars) => {
          const count = productReviews.filter((r) => Math.round(r.rating) === stars).length;
          const pct = Math.round((count / productReviews.length) * 100);
          return { stars, count, pct };
        });

        return (
          <section className="border-t border-gray-200 bg-gray-50 py-16 md:py-24">
            <div className="site-container">
              <div className="max-w-xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-secondary-500">
                  Verified Feedback
                </p>
                <h2 className="display-heading mt-2 text-[clamp(2rem,3.6vw,3rem)] text-primary-500">
                  BUYER{" "}
                  <span className="display-italic text-accent-600">
                    REVIEWS.
                  </span>
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-[15px]">
                  Real notes from boutique owners, resellers, and wholesale buyers ordering this bundle.
                </p>
              </div>

              <div className="mt-10 grid items-start gap-6 lg:grid-cols-[0.72fr_1.48fr] lg:gap-8 xl:gap-10">
                {/* Left: Calm White Rating Summary Card */}
                <aside className="rounded-2xl border border-gray-200/90 bg-white p-6 shadow-xs sm:p-7 lg:sticky lg:top-28">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gray-500">
                    Overall Rating
                  </p>

                  <div className="mt-4 flex items-end gap-4">
                    <span className="font-sans text-[3.5rem] font-bold leading-none tracking-[-0.04em] text-gray-900 tabular-nums">
                      {Number(product.rating).toFixed(1)}
                    </span>
                    <div className="pb-1">
                      <div className="flex gap-0.5 text-accent-500">
                        {Array.from({ length: 5 }).map((_, idx) => (
                          <Star
                            key={idx}
                            className={`size-4 ${
                              idx < Math.round(product.rating)
                                ? "fill-current"
                                : "text-gray-300"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="mt-1.5 text-xs text-gray-600 tabular-nums">
                        Based on {product.reviewCount} buyer ratings
                      </p>
                    </div>
                  </div>

                  {/* Subtle Star Breakdown Bars */}
                  <div className="mt-6 space-y-2.5 border-t border-gray-100 pt-5">
                    {starCounts.map(({ stars, count, pct }) => (
                      <div
                        key={stars}
                        className="flex items-center gap-3 text-xs tabular-nums"
                      >
                        <span className="flex w-8 shrink-0 items-center gap-1 font-medium text-gray-700">
                          <span>{stars}</span>
                          <Star className="size-3 fill-accent-500 text-accent-500" />
                        </span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-gray-100">
                          <div
                            className="h-full rounded-full bg-primary-500/75 transition-all duration-500"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-6 shrink-0 text-right text-gray-500">
                          {count}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-gray-100 pt-4 text-xs text-gray-600">
                    <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
                      <BadgeCheck
                        className="size-4 shrink-0 text-success-600"
                        strokeWidth={1.85}
                      />
                      <span>Verified feedback</span>
                    </span>
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 font-semibold text-gray-700 tabular-nums">
                      {productReviews.length}{" "}
                      {productReviews.length === 1 ? "review" : "reviews"}
                    </span>
                  </div>
                </aside>

                {/* Right: Each Review in Its Own Elevated White Card */}
                <div
                  className={`grid gap-4 sm:gap-5 ${
                    productReviews.length > 1 ? "sm:grid-cols-2" : "grid-cols-1"
                  }`}
                >
                  {productReviews.map((review) => {
                    const initials = review.customerName
                      .split(" ")
                      .map((part) => part[0])
                      .join("")
                      .replace(/[^A-Za-z]/g, "")
                      .slice(0, 2)
                      .toUpperCase();
                    const formattedDate = review.date
                      ? new Date(`${review.date}T00:00:00`).toLocaleDateString(
                          "en-NG",
                          { month: "short", day: "numeric", year: "numeric" },
                        )
                      : null;

                    return (
                      <figure
                        key={review.id}
                        className="flex h-full flex-col justify-between rounded-2xl border border-gray-200/90 bg-white p-6 shadow-xs transition-all duration-200 hover:border-primary-200 hover:shadow-md hover:shadow-primary-950/5 sm:p-7"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex gap-0.5 text-accent-500">
                              {Array.from({ length: 5 }).map((_, idx) => (
                                <Star
                                  key={idx}
                                  className={`size-3.5 ${
                                    idx < review.rating
                                      ? "fill-current"
                                      : "text-gray-300"
                                  }`}
                                />
                              ))}
                            </div>
                            {formattedDate && (
                              <span className="text-[11.5px] font-medium text-gray-500 tabular-nums">
                                {formattedDate}
                              </span>
                            )}
                          </div>

                          <h3 className="mt-4 font-display text-[17px] font-bold leading-snug tracking-[-0.015em] text-gray-900">
                            {review.title}
                          </h3>
                          <blockquote className="mt-2 text-[14.5px] leading-[1.72] text-gray-600">
                            &ldquo;{review.comment}&rdquo;
                          </blockquote>
                        </div>

                        <figcaption className="mt-6 flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-50 font-display text-[11px] font-bold text-primary-700 ring-1 ring-primary-100">
                              {initials}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-gray-900">
                                {review.customerName}
                              </p>
                              {review.location && (
                                <p className="truncate text-[11.5px] text-gray-500">
                                  {review.location}
                                </p>
                              )}
                            </div>
                          </div>
                          {review.verified && (
                            <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-success-700">
                              <BadgeCheck
                                className="size-3.5 shrink-0"
                                strokeWidth={1.9}
                              />
                              <span>Verified</span>
                            </span>
                          )}
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        );
      })()}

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
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Mobile Sticky Add to Cart Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-200 bg-white/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 font-sans tabular-nums">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-accent-800">
              {bundleCount} {bundleCount === 1 ? "bundle" : "bundles"} ·{" "}
              {totalPieces} pcs
            </p>
            <p className="text-lg font-bold text-primary-500">
              {formatNaira(lineTotal)}
            </p>
          </div>
          <Button
            size="lg"
            shape="rounded"
            disabled={isOutOfStock}
            onClick={handleAdd}
            className="press-scale h-11 shrink-0 rounded-xl px-5 font-sans text-xs font-bold"
          >
            <ShoppingBag className="size-4" />
            <span>{isOutOfStock ? "Sold out" : "Add to cart"}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
