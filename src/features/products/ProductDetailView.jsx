"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BadgeCheck,
  Bell,
  CheckCircle2,
  Heart,
  Mail,
  PackageCheck,
  Quote,
  Ruler,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag,
  Truck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getUnitPriceForRole } from "@/services";
import { formatNaira } from "@/lib/format";
import { STORE_INFO } from "@/lib/constants";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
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
    title: "Retail & Wholesale",
    desc: "Single & bulk orders welcome",
  },
];

const purchaseButtonClass =
  "h-auto min-h-12 min-w-0 gap-2 px-3 py-3 font-sans text-sm leading-5 font-semibold tracking-normal whitespace-normal normal-case";

export function ProductDetailView({
  product,
  related = [],
  productReviews = [],
}) {
  const moq = Math.max(1, product.moq || 6);
  const isMoqOnly = Boolean(product.moqOnly && moq > 1);
  const minQuantity = isMoqOnly ? moq : 1;

  const [selectedColor, setSelectedColor] = useState(
    product.colors?.[0]?.name || "Default",
  );
  const [selectedSize, setSelectedSize] = useState(
    product.sizes?.[0] || "One Size",
  );
  const [quantity, setQuantity] = useState(minQuantity);
  const [openAccordions, setOpenAccordions] = useState([]);
  const [alertEmail, setAlertEmail] = useState("");
  const [alertSent, setAlertSent] = useState(false);

  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);

  const isSaved = wishlistIds.includes(product.id);
  const isOutOfStock = product.stockStatus === "Out of Stock";
  const isLowStock = product.stockStatus === "Low Stock";

  const activeUnitPrice = getUnitPriceForRole({ ...product, quantity }, role);
  const lineTotal = activeUnitPrice * quantity;
  const compareAtUnit =
    quantity >= moq || isMoqOnly
      ? product.retailPrice > activeUnitPrice
        ? product.retailPrice
        : null
      : product.compareAtPrice && product.compareAtPrice > activeUnitPrice
        ? product.compareAtPrice
        : null;
  const compareAtLineTotal = compareAtUnit ? compareAtUnit * quantity : null;
  const discountPct =
    compareAtUnit && compareAtUnit > activeUnitPrice
      ? Math.round(((compareAtUnit - activeUnitPrice) / compareAtUnit) * 100)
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
    ? "bg-error-50 text-error-700"
    : isLowStock
      ? "bg-warning-50 text-warning-800"
      : "bg-success-50 text-success-700";

  const whatsappText = encodeURIComponent(
    `Hello Humaiddan Stores, I'd like to enquire or order:\n- ${product.name} (SKU: ${product.sku})\n- Colour: ${selectedColor}\n- Size: ${selectedSize}\n- Quantity: ${quantity} ${quantity === 1 ? "pc" : "pcs"} (${formatNaira(lineTotal)})`,
  );

  function handleQuantityChange(nextQty) {
    setQuantity(Math.max(minQuantity, nextQty));
  }

  function selectTier(tier) {
    setQuantity(Math.max(minQuantity, tier.minQty));
    toast.success(`Quantity updated to ${Math.max(minQuantity, tier.minQty)} pcs`);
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
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        image: product.images[0],
        size: selectedSize,
        color: selectedColor,
        retailPrice: product.retailPrice,
        wholesalePrice: product.wholesalePrice,
        moq: product.moq,
        tiers: product.tiers || [],
        quantity,
      },
      { openDrawer: true },
    );
  }

  return (
    <div className="bg-white pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <div className="site-container py-4 md:py-10 lg:py-12">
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

        <div className="mt-4 grid gap-6 lg:mt-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 xl:gap-20">
          {/* Editorial Swipeable Gallery */}
          <div className="min-w-0">
            <ProductGalleryCarousel
              images={product.images}
              productName={product.name}
              badge={product.badge}
              isSaved={isSaved}
              onToggleWishlist={handleWishlist}
            />
          </div>

          {/* Calm Frameless Editorial Product Column */}
          <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">
            {/* Top Meta Row: Status Pill + Subtle Share / Save Icons */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold ${statusPillClass}`}
                >
                  <StatusIcon className="size-3.5 shrink-0" strokeWidth={2} />
                  <span>{product.stockStatus}</span>
                </span>
                {isMoqOnly && (
                  <span className="inline-flex items-center rounded-full bg-primary-50 px-3 py-1 text-[11px] font-bold text-primary-500">
                    MOQ {moq} pcs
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
                      : "border-gray-200 bg-white text-gray-600 hover:border-primary-300 hover:text-primary-500"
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
                  className="press-scale flex size-9 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition-colors hover:border-primary-300 hover:text-primary-500 cursor-pointer"
                >
                  <Share2 className="size-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {/* Category Eyebrow & Display Title */}
            <p className="mt-3 text-xs font-medium text-accent-800">
              {product.categoryName} · {product.subcategory}
            </p>
            <h1 className="mt-2 font-display text-[clamp(1.875rem,4vw,2.875rem)] font-semibold leading-[1.1] tracking-[-0.035em] text-primary-950">
              {product.name}
            </h1>

            {/* Rating & SKU */}
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-gray-600">
              <span className="inline-flex items-center gap-1 text-accent-800">
                <Star className="size-3.5 fill-current" />
                <strong className="font-bold text-gray-900 tabular-nums">
                  {product.rating}
                </strong>
                <span>({product.reviewCount} reviews)</span>
              </span>
              <span aria-hidden="true" className="text-gray-300">
                ·
              </span>
              <span className="font-medium text-gray-600 tabular-nums">
                SKU {product.sku}
              </span>
            </div>

            {/* Crisp Editorial Price Block (Zero Box / Zero Top Border) */}
            <div className="mt-5 border-y border-gray-300 py-4 tabular-nums sm:py-5">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-sans text-3xl font-semibold leading-none text-primary-900 sm:text-4xl">
                  {formatNaira(lineTotal)}
                </span>
                {compareAtLineTotal && (
                  <span className="font-sans text-base text-gray-600 line-through">
                    {formatNaira(compareAtLineTotal)}
                  </span>
                )}
                {discountPct > 0 && (
                  <span className="rounded-full bg-secondary-50 px-2.5 py-0.5 text-xs font-bold text-secondary-600">
                    -{discountPct}%
                  </span>
                )}
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-600">
                <span className="font-sans font-semibold text-gray-800">
                  {formatNaira(activeUnitPrice)} per piece
                </span>
                {quantity > 1 && (
                  <span>
                    · {quantity} pcs total
                  </span>
                )}
                {totalSavings > 0 && (
                  <span className="font-semibold text-success-700">
                    · You save {formatNaira(totalSavings)}
                  </span>
                )}
              </div>

              {isMoqOnly && (
                <p className="mt-2.5 text-xs font-medium text-primary-700">
                  Sold with a minimum order of{" "}
                  <strong className="font-bold">{moq} pieces</strong>. Quantity
                  cannot go below {moq}.
                </p>
              )}
            </div>

            {/* Short Product Description */}
            <p className="mt-5 max-w-prose text-sm leading-relaxed text-gray-600 sm:text-base">
              {product.description}
            </p>

            {/* Colour Selector */}
            <div className="mt-6">
              <p className="text-sm font-semibold text-gray-900">
                Colour{" "}
                <span className="ml-1.5 font-normal normal-case tracking-normal text-gray-600">
                  {selectedColor}
                </span>
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {product.colors.map((color) => (
                  <button
                    key={color.name}
                    type="button"
                    onClick={() => setSelectedColor(color.name)}
                    aria-label={`Select color ${color.name}`}
                    aria-pressed={selectedColor === color.name}
                    className={`flex size-11 items-center justify-center rounded-full border-2 transition-colors cursor-pointer ${
                      selectedColor === color.name
                        ? "border-primary-500"
                        : "border-gray-200 hover:border-gray-400"
                    }`}
                  >
                    <span
                      className="size-7 rounded-full border border-black/15"
                      style={{ backgroundColor: color.hex }}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Size Selector + Size Guide */}
            <div className="mt-6">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-gray-900">
                  Size{" "}
                  <span className="ml-1.5 font-normal normal-case tracking-normal text-gray-600">
                    {selectedSize}
                  </span>
                </p>
                <Dialog>
                  <DialogTrigger className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-500 underline decoration-gray-300 underline-offset-4 transition-colors hover:decoration-primary-500 cursor-pointer">
                    <Ruler className="size-3.5" strokeWidth={1.75} />
                    <span>Size guide</span>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogTitle>Size Guide</DialogTitle>
                    <DialogDescription>
                      Standard Nigerian &amp; international sizing reference
                      (sample data).
                    </DialogDescription>
                    <table className="mt-5 w-full text-left text-sm tabular-nums">
                      <thead className="border-b border-gray-300 text-xs uppercase text-gray-600">
                        <tr>
                          <th className="py-2">Size</th>
                          <th className="py-2">Chest (in)</th>
                          <th className="py-2">Waist (in)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        <tr>
                          <td className="py-2.5 font-semibold">4Y - 6Y</td>
                          <td>22 - 24</td>
                          <td>20 - 21</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-semibold">8Y - 12Y</td>
                          <td>26 - 30</td>
                          <td>23 - 26</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-semibold">S / M</td>
                          <td>34 - 38</td>
                          <td>27 - 31</td>
                        </tr>
                        <tr>
                          <td className="py-2.5 font-semibold">L / XL</td>
                          <td>40 - 44</td>
                          <td>33 - 38</td>
                        </tr>
                      </tbody>
                    </table>
                  </DialogContent>
                </Dialog>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {product.sizes.map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    aria-pressed={selectedSize === size}
                    className={`min-h-11 min-w-13 rounded-md border px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                      selectedSize === size
                        ? "border-primary-500 bg-primary-50 text-primary-900"
                        : "border-gray-200 bg-white text-gray-900 hover:border-primary-400"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity + Single Primary CTA Row */}
            <div className="mt-6 flex flex-wrap items-end gap-3">
              <div>
                <p className="mb-2 text-sm font-semibold text-gray-900">Quantity</p>
                <BagQuantity
                  value={quantity}
                  min={minQuantity}
                  onChange={handleQuantityChange}
                  className="min-h-12 rounded-lg border-gray-300"
                />
              </div>
              <Button
                size="lg"
                shape="rounded"
                disabled={isOutOfStock}
                onClick={handleAdd}
                className={`${purchaseButtonClass} hidden flex-1 lg:inline-flex`}
              >
                {isOutOfStock ? (
                  <>
                    <XCircle className="size-4" />
                    <span>Out of Stock</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="size-4" strokeWidth={2} />
                    <span className="tabular-nums">
                      Add to cart · {formatNaira(lineTotal)}
                    </span>
                  </>
                )}
              </Button>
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
                    className="press-scale mt-3 h-11 w-full rounded-xl"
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

            {/* Elevated Brand Promise Strip */}
            <div className="mt-6 grid grid-cols-1 gap-3 rounded-lg border border-gray-300 bg-gray-50 p-4 sm:grid-cols-3 sm:gap-2">
              {PROMISES.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-2 sm:p-1"
                >
                  <Icon aria-hidden="true" className="size-[18px] shrink-0 text-primary-500" strokeWidth={1.5} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-primary-900">
                      {title}
                    </p>
                    <p className="mt-0.5 text-xs leading-snug text-gray-600">
                      {desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Quiet WhatsApp Order Link */}
            <div className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gray-600">
              <span>Questions or bulk order?</span>
              <a
                href={`${STORE_INFO.whatsapp}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-semibold text-success-700 underline decoration-whatsapp/50 underline-offset-4 transition-colors hover:text-success-800"
              >
                <WhatsAppIcon className="size-3.5 text-whatsapp" />
                <span>Order on WhatsApp</span>
              </a>
            </div>

            {/* Clean Editorial Accordion (Includes Collapsible Wholesale Pricing) */}
            <Accordion
              type="multiple"
              value={openAccordions}
              onValueChange={setOpenAccordions}
              className="mt-6 border-t border-gray-200"
            >
              {product.tiers?.length > 0 && (
                <AccordionItem value="wholesale" className="border-b border-gray-200">
                  <AccordionTrigger className="py-4 hover:no-underline">
                    <span className="flex flex-1 flex-wrap items-center justify-between gap-2 pr-3 text-left">
                      <span className="inline-flex items-center gap-2 font-display text-sm font-bold text-primary-500">
                        <Tag className="size-4 text-accent-700" strokeWidth={1.8} />
                        <span>Wholesale &amp; Bulk Pricing</span>
                      </span>
                      {maxWholesaleDiscountPct > 0 && (
                        <span className="rounded-full bg-accent-50 px-2.5 py-0.5 font-sans text-[11px] font-bold text-accent-900 ring-1 ring-accent-200">
                          From {formatNaira(lowestTierPrice)} · Save{" "}
                          {maxWholesaleDiscountPct}%
                        </span>
                      )}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-5">
                    <p className="text-xs leading-relaxed text-gray-600">
                      Select any tier below to automatically apply the wholesale
                      unit rate. Prices shown are sample figures.
                    </p>
                    <div className="mt-3 space-y-2 tabular-nums">
                      {product.tiers.map((tier) => {
                        const isTierActive =
                          quantity >= tier.minQty &&
                          (!tier.maxQty || quantity <= tier.maxQty);
                        const tierDiscount =
                          product.retailPrice > tier.price
                            ? Math.round(
                                ((product.retailPrice - tier.price) /
                                  product.retailPrice) *
                                  100,
                              )
                            : 0;
                        return (
                          <button
                            key={tier.label}
                            type="button"
                            onClick={() => selectTier(tier)}
                            className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors cursor-pointer ${
                              isTierActive
                                ? "border-primary-500 bg-primary-50/70 text-primary-500"
                                : "border-gray-200 bg-gray-50 text-gray-800 hover:border-primary-300 hover:bg-white"
                            }`}
                          >
                            <div>
                              <p className="text-xs font-bold text-primary-500">
                                {tier.minQty}
                                {tier.maxQty ? ` to ${tier.maxQty}` : "+"} pcs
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
                                  / pc
                                </span>
                              </p>
                              {tierDiscount > 0 && (
                                <p className="text-[10.5px] font-bold text-secondary-600">
                                  Save {tierDiscount}%
                                </p>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <Link
                      href="/wholesale/apply"
                      className="mt-3.5 inline-flex text-xs font-semibold text-primary-500 underline decoration-accent-500 underline-offset-4 hover:text-accent-800"
                    >
                      Register as a Distributor for priority rates
                    </Link>
                  </AccordionContent>
                </AccordionItem>
              )}

              <AccordionItem value="fabric" className="border-b border-gray-200">
                <AccordionTrigger className="py-4 font-display text-sm font-bold text-primary-500 hover:no-underline">
                  Fabric &amp; Care
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-sm leading-relaxed text-gray-600">
                  <p>
                    <strong className="text-gray-900">Material:</strong>{" "}
                    {product.fabric}
                  </p>
                  <p className="mt-1.5">
                    <strong className="text-gray-900">Care:</strong>{" "}
                    {product.care}
                  </p>
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="shipping" className="border-b border-gray-200">
                <AccordionTrigger className="py-4 font-display text-sm font-bold text-primary-500 hover:no-underline">
                  Delivery Information
                </AccordionTrigger>
                <AccordionContent className="pb-5 text-sm leading-relaxed text-gray-600">
                  Lagos deliveries take 1 to 2 business days; interstate orders
                  take 3 to 6 business days. Delivery fee is confirmed on
                  WhatsApp when ordering.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </div>

        {/* Reviews */}
        {productReviews.length > 0 && (
          <section className="mt-16 border-t border-gray-200 pt-12 md:mt-20 md:pt-14">
            <h2 className="display-heading text-2xl text-primary-500 sm:text-3xl">
              CUSTOMER{" "}
              <span className="display-italic text-accent-800">REVIEWS.</span>
            </h2>
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              {productReviews.map((review) => {
                const initials = review.customerName
                  .split(" ")
                  .map((part) => part[0])
                  .join("")
                  .replace(/[^A-Za-z]/g, "")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <figure
                    key={review.id}
                    className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-gray-200 bg-gray-50 p-6"
                  >
                    <Quote
                      aria-hidden="true"
                      className="pointer-events-none absolute right-5 top-5 size-9 text-primary-500/8"
                      strokeWidth={1.5}
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <div className="flex gap-0.5 text-accent-600">
                          {Array.from({ length: review.rating }).map((_, idx) => (
                            <Star key={idx} className="size-3.5 fill-current" />
                          ))}
                        </div>
                        <span className="text-xs font-bold text-gray-900 tabular-nums">
                          {review.rating}.0
                        </span>
                      </div>
                      <p className="mt-4 font-display text-base font-extrabold text-primary-500">
                        {review.title}
                      </p>
                      <blockquote className="mt-2 text-sm leading-relaxed text-gray-700">
                        &ldquo;{review.comment}&rdquo;
                      </blockquote>
                    </div>
                    <figcaption className="mt-5 flex items-center justify-between border-t border-gray-200 pt-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-9 items-center justify-center rounded-full bg-primary-500 font-display text-xs font-bold text-white">
                          {initials}
                        </span>
                        <div>
                          <p className="font-display text-sm font-bold text-gray-900">
                            {review.customerName}
                          </p>
                          <p className="text-xs text-gray-600">
                            {review.location}
                          </p>
                        </div>
                      </div>
                      {review.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-[10px] font-bold text-success-700">
                          <BadgeCheck className="size-3" />
                          <span>Verified</span>
                        </span>
                      )}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </section>
        )}

        {/* Related */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-gray-200 pt-12 md:mt-20 md:pt-14">
            <h2 className="display-heading text-2xl text-primary-500 sm:text-3xl">
              YOU MAY ALSO{" "}
              <span className="display-italic text-accent-800">LIKE.</span>
            </h2>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-4 lg:grid-cols-4 lg:gap-6">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Add to Cart Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-300 bg-white pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
        <div className="site-container grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-center gap-3">
          <div className="min-w-0 font-sans tabular-nums">
            <p className="text-xs leading-4 text-gray-600">
              Total · {quantity} {quantity === 1 ? "piece" : "pieces"}
            </p>
            <p className="text-lg leading-6 font-semibold text-primary-950 wrap-anywhere">
              {formatNaira(lineTotal)}
            </p>
          </div>
          <Button
            size="lg"
            shape="rounded"
            disabled={isOutOfStock}
            onClick={handleAdd}
            className={purchaseButtonClass}
          >
            <ShoppingBag aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.5} />
            <span>{isOutOfStock ? "Sold out" : "Add to cart"}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
