"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, ShoppingCart } from "lucide-react";
import { useCartStore } from "@/store/useCartStore";
import { getDistributorMinQty, getPremiumDistributorMinQty } from "@/services";
import { formatNaira } from "@/lib/format";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { BagQuantity } from "@/components/storefront/BagQuantity";

export function WholesaleBulkOrder({ products = [] }) {
  const addItem = useCartStore((state) => state.addItem);

  const [quantities, setQuantities] = useState(() =>
    Object.fromEntries(products.map((p) => [p.id, getDistributorMinQty(p)])),
  );
  const [addedId, setAddedId] = useState(null);

  function handleAddBulk(product) {
    const qty = quantities[product.id] || getDistributorMinQty(product);
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: product.name,
        sku: product.sku,
        image: product.images[0],
        size: product.sizes?.[0] || "Assorted",
        color: product.colors?.[0]?.name || "Assorted",
        retailPrice: product.retailPrice,
        wholesalePrice: product.wholesalePrice,
        premiumWholesalePrice: product.premiumWholesalePrice ?? null,
        moq: product.moq,
        distributorMoq: getDistributorMinQty(product),
        premiumDistributorMoq: getPremiumDistributorMinQty(product),
        quantity: qty,
      },
      { openDrawer: true },
    );
    setAddedId(product.id);
    setTimeout(() => setAddedId((curr) => (curr === product.id ? null : curr)), 1500);
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {products.map((product) => {
        const minQty = getDistributorMinQty(product);
        const qty = quantities[product.id] || minQty;
        const unitSavings = Math.max(0, product.retailPrice - product.wholesalePrice);
        const pct = product.retailPrice
          ? Math.round((unitSavings / product.retailPrice) * 100)
          : 0;
        const isAdded = addedId === product.id;

        return (
          <article
            key={product.id}
            className="flex flex-col overflow-hidden rounded-xl border border-gray-300 bg-white transition-shadow hover:shadow-md"
          >
            <div className="flex gap-4 p-4">
              <Link
                href={`/products/${product.slug}`}
                className="relative aspect-[3/4] w-20 shrink-0 overflow-hidden rounded-lg bg-gray-200"
              >
                <Image
                  src={getCloudinaryUrl(product.images[0], "thumb")}
                  alt={product.name}
                  fill
                  sizes="80px"
                  className="object-cover object-[50%_18%]"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-gray-600">
                  {product.categoryName} · MOQ {minQty} pcs
                </p>
                <Link
                  href={`/products/${product.slug}`}
                  className="mt-1 line-clamp-2 font-display text-sm font-bold text-primary-500 hover:underline"
                >
                  {product.name}
                </Link>
                <div className="mt-2 flex flex-wrap items-baseline gap-2 tabular-nums">
                  <span className="font-display text-base font-extrabold text-primary-500">
                    {formatNaira(product.wholesalePrice)}
                  </span>
                  <span className="text-xs text-gray-500 line-through">
                    {formatNaira(product.retailPrice)}
                  </span>
                </div>
                {pct > 0 && (
                  <span className="mt-1.5 inline-flex rounded bg-success-50 px-2 py-0.5 text-[10px] font-bold text-success-700">
                    Save {pct}% / unit
                  </span>
                )}
              </div>
            </div>

            <div className="mt-auto flex items-center justify-between gap-3 border-t border-gray-200 bg-gray-50 p-3.5">
              <BagQuantity
                size="sm"
                min={minQty}
                value={qty}
                onChange={(next) =>
                  setQuantities((prev) => ({ ...prev, [product.id]: next }))
                }
              />
              <button
                type="button"
                onClick={() => handleAddBulk(product)}
                className={`press-scale inline-flex h-9 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-[11px] font-bold uppercase tracking-[0.07em] cursor-pointer ${
                  isAdded
                    ? "bg-success-600 text-white"
                    : "bg-primary-500 text-white hover:bg-primary-900"
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="size-3.5" strokeWidth={2.5} />
                    <span>Added</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="size-3.5" />
                    <span>Add {qty} to Cart</span>
                  </>
                )}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
