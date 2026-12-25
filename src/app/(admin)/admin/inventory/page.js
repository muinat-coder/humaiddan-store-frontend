"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, KpiCard, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function deriveStockStatus(stock) {
  if (stock <= 0) return "Out of Stock";
  if (stock <= 10) return "Low Stock";
  return "In Stock";
}

export default function AdminInventoryPage() {
  const { products: mockProducts, inventory: mockInventory, adjustInventory } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [items, setItems] = useState(liveApi ? [] : mockProducts.length ? mockProducts : mockInventory);
  const [loading, setLoading] = useState(liveApi);
  const [busyId, setBusyId] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getProductsAdmin(token);
        if (active) setItems(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load inventory.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function handleAdjust(product, delta) {
    const key = product._id || product.id;
    const currentStock = Number(product.totalStock ?? product.onHand ?? 0);
    const nextStock = Math.max(0, currentStock + delta);
    const nextStatus = deriveStockStatus(nextStock);

    if (!liveApi) {
      adjustInventory(key, delta, `Manual adjustment (${delta > 0 ? `+${delta}` : delta})`);
      setItems((prev) =>
        prev.map((p) =>
          (p._id || p.id) === key
            ? { ...p, totalStock: nextStock, onHand: nextStock, stockStatus: nextStatus }
            : p
        )
      );
      toast.success(`Updated stock to ${nextStock}`);
      return;
    }

    setBusyId(key);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateProduct(key, { totalStock: nextStock, stockStatus: nextStatus }, token);
      setItems((prev) =>
        prev.map((p) =>
          (p._id || p.id) === key
            ? { ...p, totalStock: nextStock, stockStatus: nextStatus }
            : p
        )
      );
      toast.success(`${product.name}: ${nextStock} bundles (${nextStatus})`);
    } catch (err) {
      toast.error(err.message || "Could not update stock.");
    } finally {
      setBusyId("");
    }
  }

  const outCount = items.filter((p) => (p.totalStock ?? p.onHand ?? 0) <= 0).length;
  const lowCount = items.filter((p) => {
    const s = p.totalStock ?? p.onHand ?? 0;
    return s > 0 && s <= 10;
  }).length;
  const inStockCount = items.length - outCount - lowCount;

  const filtered = items.filter((p) => {
    const stock = p.totalStock ?? p.onHand ?? 0;
    const status = deriveStockStatus(stock);
    if (filter !== "all" && status !== filter) return false;
    const label = `${p.name || p.productName || ""} ${p.sku || ""} ${p.categoryName || ""}`.toLowerCase();
    if (query && !label.includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Inventory Management"
        description="Live bundle stock levels synced directly to MongoDB and storefront availability badges."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="In Stock" value={inStockCount} />
        <KpiCard label="Low Stock (≤10)" value={lowCount} />
        <KpiCard label="Out of Stock" value={outCount} />
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-4">
          <div className="relative min-w-[200px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search product or SKU..."
              className="h-9 rounded-lg pl-9 text-xs"
            />
          </div>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold"
          >
            <option value="all">All Stock Levels</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading inventory…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm tabular-nums">
              <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
                <tr>
                  <th className="px-5 py-3">Product / SKU</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Bundle Size</th>
                  <th className="px-5 py-3">Bundles On Hand</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Quick Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((item) => {
                  const key = item._id || item.id;
                  const stock = Number(item.totalStock ?? item.onHand ?? 0);
                  const status = deriveStockStatus(stock);
                  const isBusy = busyId === key;
                  return (
                    <tr key={key} className="hover:bg-primary-50/30">
                      <td className="px-5 py-3">
                        <Link
                          href={`/admin/products/${item.slug || item.id}`}
                          className="font-semibold text-primary-500 hover:underline"
                        >
                          {item.name || item.productName}
                        </Link>
                        <p className="text-xs text-gray-500">{item.sku}</p>
                      </td>
                      <td className="px-5 py-3 text-gray-600">{item.categoryName || "—"}</td>
                      <td className="px-5 py-3 text-gray-600">{item.bundleSize || 10} pcs</td>
                      <td className="px-5 py-3 font-bold text-primary-950">{stock}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={status} />
                      </td>
                      <td className="space-x-1.5 px-5 py-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          shape="rounded"
                          disabled={isBusy || stock <= 0}
                          onClick={() => handleAdjust(item, -1)}
                        >
                          -1
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          shape="rounded"
                          disabled={isBusy}
                          onClick={() => handleAdjust(item, 5)}
                        >
                          +5
                        </Button>
                        <Button
                          size="sm"
                          shape="rounded"
                          disabled={isBusy}
                          onClick={() => handleAdjust(item, 10)}
                        >
                          +10
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
