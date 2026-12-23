"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";
import { useCartStore } from "@/store/useCartStore";
import { catalogService, getUnitPriceForRole } from "@/services";
import { formatNaira } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AccountWholesalePage() {
  const role = useSessionStore((state) => state.role);
  const addItem = useCartStore((state) => state.addItem);
  const canTrade = role === "wholesale" || role === "premium_wholesale";
  const products = catalogService.getProductsByCollection("wholesale-collections");
  const [quantities, setQuantities] = useState({});

  if (!canTrade) {
    return (
      <div className="border border-gray-300 bg-white p-8">
        <Badge variant="warning">
          {role === "wholesale_applicant" ? "Application Under Review" : "Trade Access Locked"}
        </Badge>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-primary-500">
          Wholesale Portal
        </h1>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-gray-600">
          Switch the demo role switcher above to <strong>Wholesale</strong> or{" "}
          <strong>Premium Trade</strong> to preview bulk ordering, or submit a trade application.
        </p>
        <Button asChild className="mt-6">
          <Link href="/wholesale/apply">Apply for Wholesale</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border border-accent-500/40 bg-primary-900 p-7 text-white">
        <Badge variant="accent">
          {role === "premium_wholesale" ? "Premium Wholesale" : "Approved Wholesale"}
        </Badge>
        <h1 className="mt-3 font-display text-2xl font-extrabold">
          Bulk Ordering Matrix
        </h1>
        <p className="mt-1.5 text-sm text-white/78">
          Sample wholesale pricing shown below. Quantities respect each item&apos;s MOQ.
        </p>
      </div>

      <div className="overflow-x-auto border border-gray-300 bg-white">
        <table className="w-full min-w-[680px] text-left text-sm tabular-nums">
          <thead className="border-b border-gray-300 bg-gray-100 text-[11px] uppercase tracking-[0.1em] text-gray-600">
            <tr>
              <th className="px-5 py-3">Product</th>
              <th className="px-5 py-3">MOQ</th>
              <th className="px-5 py-3">Trade Unit</th>
              <th className="px-5 py-3">Qty</th>
              <th className="px-5 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-300">
            {products.map((p) => {
              const tradePrice = getUnitPriceForRole(p, role);
              const qty = quantities[p.id] ?? p.moq;
              return (
                <tr key={p.id}>
                  <td className="px-5 py-4 font-semibold text-primary-500">{p.name}</td>
                  <td className="px-5 py-4 text-gray-600">{p.moq} pcs</td>
                  <td className="px-5 py-4 font-bold text-primary-500">{formatNaira(tradePrice)}</td>
                  <td className="px-5 py-4">
                    <input
                      type="number"
                      min={p.moq}
                      value={qty}
                      onChange={(e) =>
                        setQuantities((prev) => ({
                          ...prev,
                          [p.id]: Math.max(p.moq, Number(e.target.value) || p.moq),
                        }))
                      }
                      className="h-9 w-20 border border-gray-300 px-2 text-center text-xs font-semibold"
                    />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Button
                      size="sm"
                      onClick={() => {
                        addItem({
                          productId: p.id,
                          slug: p.slug,
                          name: p.name,
                          sku: p.sku,
                          image: p.images[0],
                          size: p.sizes[0],
                          color: p.colors[0]?.name || "Default",
                          retailPrice: p.retailPrice,
                          wholesalePrice: p.wholesalePrice,
                          moq: p.moq,
                          quantity: qty,
                        });
                        toast.success(`Added ${qty} × ${p.name}`);
                      }}
                    >
                      Add Bulk
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
