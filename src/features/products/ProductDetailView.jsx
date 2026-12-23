"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Minus, Plus, Ruler, ShoppingBag, Star, Truck } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { useSessionStore } from "@/store/useSessionStore";
import { getUnitPriceForRole } from "@/services";
import { formatNaira } from "@/lib/format";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export function ProductDetailView({ product, related = [], productReviews = [] }) {
  const [activeImage, setActiveImage] = useState(0);
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0]?.name || "Default");
  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || "One Size");
  const [quantity, setQuantity] = useState(1);

  const addItem = useCartStore((state) => state.addItem);
  const toggleWishlist = useWishlistStore((state) => state.toggleWishlist);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const role = useSessionStore((state) => state.role);

  const isSaved = wishlistIds.includes(product.id);
  const isTrade = role === "wholesale" || role === "premium_wholesale";
  const unitPrice = getUnitPriceForRole(product, role);

  function handleAdd() {
    addItem({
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
      quantity,
    });
    toast.success(`${quantity} × ${product.name} added to bag`);
  }

  return (
    <div className="site-container py-10 md:py-14">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/home" },
          { label: product.categoryName, href: `/categories/${product.categorySlug}` },
          { label: product.name },
        ]}
      />

      <div className="mt-8 grid gap-10 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
        {/* Image Gallery */}
        <div className="space-y-4">
          <div className="relative aspect-[3/4] overflow-hidden bg-gray-200">
            <Image
              src={product.images[activeImage] || product.images[0]}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 52vw"
              className="object-cover object-center"
            />
            {product.badge && (
              <div className="absolute left-5 top-5">
                <Badge variant={product.badge === "Sale" ? "secondary" : "default"}>
                  {product.badge}
                </Badge>
              </div>
            )}
          </div>
          {product.images.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {product.images.map((src, idx) => (
                <button
                  key={src + idx}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={`relative aspect-[3/4] overflow-hidden border-2 bg-gray-200 cursor-pointer ${
                    activeImage === idx ? "border-primary-500" : "border-transparent"
                  }`}
                >
                  <Image src={src} alt={`${product.name} view ${idx + 1}`} fill className="object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-800">
            {product.categoryName} · {product.subcategory}
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.025em] text-primary-500 sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-gray-600">
            <span className="tabular-nums">SKU: {product.sku}</span>
            <span className="inline-flex items-center gap-1 text-accent-800">
              <Star className="h-3.5 w-3.5 fill-current" />
              <strong className="text-gray-900">{product.rating}</strong> ({product.reviewCount} reviews)
            </span>
            <Badge
              variant={
                product.stockStatus === "In Stock"
                  ? "success"
                  : product.stockStatus === "Low Stock"
                    ? "warning"
                    : "error"
              }
            >
              {product.stockStatus}
            </Badge>
          </div>

          <div className="mt-6 flex flex-wrap items-baseline gap-3 tabular-nums">
            <span className="font-display text-3xl font-extrabold text-primary-500">
              {formatNaira(unitPrice)}
            </span>
            {(isTrade || product.compareAtPrice) && (
              <span className="text-base text-gray-600 line-through">
                {formatNaira(isTrade ? product.retailPrice : product.compareAtPrice)}
              </span>
            )}
            {isTrade && (
              <Badge variant="accent">
                {role === "premium_wholesale" ? "Premium Trade Rate" : "Wholesale Rate"}
              </Badge>
            )}
          </div>

          <p className="mt-5 text-sm leading-relaxed text-gray-600 sm:text-base">
            {product.description}
          </p>

          {/* Color Selector */}
          <div className="mt-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-900">
              Color: <span className="font-normal text-gray-600">{selectedColor}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {product.colors.map((color) => (
                <button
                  key={color.name}
                  type="button"
                  onClick={() => setSelectedColor(color.name)}
                  aria-label={`Select color ${color.name}`}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 cursor-pointer ${
                    selectedColor === color.name ? "border-primary-500" : "border-transparent"
                  }`}
                >
                  <span
                    className="h-6.5 w-6.5 rounded-full border border-black/15"
                    style={{ backgroundColor: color.hex }}
                  />
                </button>
              ))}
            </div>
          </div>

          {/* Size Selector + Guide */}
          <div className="mt-7">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-gray-900">
                Size: <span className="font-normal text-gray-600">{selectedSize}</span>
              </p>
              <Dialog>
                <DialogTrigger className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-500 underline underline-offset-4 hover:text-accent-800 cursor-pointer">
                  <Ruler className="h-3.5 w-3.5" />
                  <span>Size guide</span>
                </DialogTrigger>
                <DialogContent>
                  <DialogTitle>Size Guide</DialogTitle>
                  <DialogDescription>
                    Standard Nigerian &amp; international sizing reference (illustrative).
                  </DialogDescription>
                  <table className="mt-5 w-full text-left text-sm tabular-nums">
                    <thead className="border-b border-gray-300 text-xs uppercase text-gray-600">
                      <tr>
                        <th className="py-2">Size</th>
                        <th className="py-2">Chest (in)</th>
                        <th className="py-2">Waist (in)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-300">
                      <tr><td className="py-2.5 font-semibold">4Y - 6Y</td><td>22 - 24</td><td>20 - 21</td></tr>
                      <tr><td className="py-2.5 font-semibold">8Y - 12Y</td><td>26 - 30</td><td>23 - 26</td></tr>
                      <tr><td className="py-2.5 font-semibold">S / M</td><td>34 - 38</td><td>27 - 31</td></tr>
                      <tr><td className="py-2.5 font-semibold">L / XL</td><td>40 - 44</td><td>33 - 38</td></tr>
                    </tbody>
                  </table>
                </DialogContent>
              </Dialog>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {product.sizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  className={`min-w-[52px] border px-3.5 py-2.5 text-xs font-bold uppercase transition-colors cursor-pointer ${
                    selectedSize === size
                      ? "border-primary-500 bg-primary-500 text-white"
                      : "border-gray-300 bg-white text-gray-900 hover:border-primary-500"
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity + Add to Bag */}
          <div className="mt-8 flex flex-wrap gap-3">
            <div className="inline-flex h-13 items-center border border-gray-300 bg-white">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                className="flex h-full w-11 items-center justify-center hover:bg-gray-200 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-11 text-center text-sm font-bold tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Increase quantity"
                className="flex h-full w-11 items-center justify-center hover:bg-gray-200 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <Button
              size="lg"
              disabled={product.stockStatus === "Out of Stock"}
              onClick={handleAdd}
              className="flex-1"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>
                {product.stockStatus === "Out of Stock" ? "Out of Stock" : "Add to Bag"}
              </span>
            </Button>

            <Button
              variant="outline"
              size="icon"
              className="h-13 w-13"
              aria-label="Toggle wishlist"
              onClick={() => {
                const added = toggleWishlist(product.id);
                toast.success(added ? "Saved to wishlist" : "Removed from wishlist");
              }}
            >
              <Heart className={`h-4.5 w-4.5 ${isSaved ? "fill-crimson text-secondary-500" : ""}`} />
            </Button>
          </div>

          {/* Wholesale Tier Preview */}
          {product.tiers?.length > 0 && (
            <div className="mt-8 border border-accent-500/40 bg-gray-100 p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary-500">
                  Wholesale Pricing Tiers (Sample)
                </h2>
                <Link href="/wholesale" className="shrink-0 whitespace-nowrap text-[11px] font-bold text-accent-800 underline underline-offset-4">
                  Trade Info
                </Link>
              </div>
              <div className="mt-4 divide-y divide-gray-300 text-xs tabular-nums">
                {product.tiers.map((tier) => (
                  <div key={tier.label} className="flex items-center justify-between py-2">
                    <span className="text-gray-600">
                      {tier.minQty}
                      {tier.maxQty ? ` to ${tier.maxQty}` : "+"} pcs ({tier.label})
                    </span>
                    <span className="font-bold text-primary-500">{formatNaira(tier.price)} / pc</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center gap-2.5 text-xs text-gray-600">
            <Truck className="h-4 w-4 text-primary-500" />
            <span>Delivery across Lagos, Abuja, and all Nigerian states.</span>
          </div>

          <Accordion type="single" collapsible className="mt-6 border-t border-gray-300">
            <AccordionItem value="fabric">
              <AccordionTrigger>Fabric &amp; Care</AccordionTrigger>
              <AccordionContent>
                <p><strong>Material:</strong> {product.fabric}</p>
                <p className="mt-1"><strong>Care:</strong> {product.care}</p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="shipping">
              <AccordionTrigger>Delivery &amp; Returns</AccordionTrigger>
              <AccordionContent>
                Lagos deliveries take 1 to 2 business days; interstate orders take 3 to 6 business days. Exchanges are accepted within 7 days of delivery for unworn pieces.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      {/* Reviews */}
      {productReviews.length > 0 && (
        <section className="mt-20 border-t border-gray-300 pt-14">
          <h2 className="display-heading text-2xl text-primary-500 sm:text-3xl">
            CUSTOMER <span className="display-italic text-accent-800">REVIEWS.</span>
          </h2>
          <div className="mt-8 grid gap-5 md:grid-cols-2">
            {productReviews.map((review) => (
              <div key={review.id} className="border border-gray-300 bg-gray-100 p-6">
                <div className="flex items-center justify-between text-xs text-gray-600">
                  <span className="font-bold text-gray-900">{review.customerName} · {review.location}</span>
                  <span>{review.date}</span>
                </div>
                <p className="mt-2 font-semibold text-primary-500">{review.title}</p>
                <p className="mt-1.5 text-sm leading-relaxed text-gray-600">{review.comment}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-20 border-t border-gray-300 pt-14">
          <h2 className="display-heading text-2xl text-primary-500 sm:text-3xl">
            YOU MAY ALSO <span className="display-italic text-accent-800">LIKE.</span>
          </h2>
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
