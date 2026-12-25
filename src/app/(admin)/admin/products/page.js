"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminProductsPage() {
  const { products: mockProducts, categories: mockCategories } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [products, setProducts] = useState(liveApi ? [] : mockProducts);
  const [categories, setCategories] = useState(liveApi ? [] : mockCategories);
  const [loading, setLoading] = useState(liveApi);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        const [prodRes, catRes] = await Promise.all([
          token ? adminApi.getProductsAdmin(token) : adminApi.getProducts(),
          adminApi.getCategories(),
        ]);
        if (active) {
          setProducts(prodRes?.data || []);
          setCategories(catRes?.data || []);
        }
      } catch (err) {
        if (active) toast.error(err.message || "Could not load products.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function handleDelete(product) {
    if (!window.confirm(`Delete "${product.name}"?`)) return;
    if (!liveApi) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      toast.success("Product deleted");
      return;
    }
    try {
      const token = await getValidAccessToken();
      await adminApi.deleteProduct(product.id || product._id, token);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      toast.success("Product deleted & storefront cache refreshed");
    } catch (err) {
      toast.error(err.message || "Could not delete product.");
    }
  }

  const filtered = products.filter((p) => {
    if (categoryFilter !== "all" && p.categorySlug !== categoryFilter) return false;
    if (query && !`${p.name} ${p.sku}`.toLowerCase().includes(query.toLowerCase())) return false;
    return true;
  });

  return (
    <div>
      <AdminPageHeader
        title="Products"
        description="Manage wholesale bundle catalog, pricing tiers, variants, and publishing."
        actions={
          <Button asChild size="sm" shape="rounded">
            <Link href="/admin/products/new">
              <Plus className="h-4 w-4" />
              <span>Add Product</span>
            </Link>
          </Button>
        }
      />

      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 p-4">
          <div className="relative min-w-[200px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or SKU..."
              className="h-9 rounded-lg pl-9 text-xs"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id || cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading products…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm tabular-nums">
              <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Bundle Base</th>
                  <th className="px-5 py-3">Wholesale</th>
                  <th className="px-5 py-3">Stock</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filtered.map((p) => (
                  <tr key={p.id || p.slug} className="hover:bg-primary-50/40">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-12 w-10 shrink-0 overflow-hidden rounded bg-gray-200">
                          {p.images?.[0] && (
                            <Image
                              src={p.images[0]}
                              alt={p.name}
                              fill
                              sizes="48px"
                              className="object-cover object-[50%_18%]"
                            />
                          )}
                        </div>
                        <div>
                          <Link
                            href={`/admin/products/${p.slug || p.id}`}
                            className="font-semibold text-primary-500 hover:underline"
                          >
                            {p.name}
                          </Link>
                          <p className="text-xs text-gray-500">{p.sku}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-gray-600">{p.categoryName}</td>
                    <td className="px-5 py-3">{formatNaira(p.retailPrice)}</td>
                    <td className="px-5 py-3 font-semibold text-primary-950">
                      {formatNaira(p.wholesalePrice)}
                    </td>
                    <td className="px-5 py-3">{p.totalStock ?? 0}</td>
                    <td className="px-5 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={p.stockStatus || p.status} />
                        {p.status && p.status !== "Active" && (
                          <span className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-gray-500">
                            {p.status}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        aria-label={`Delete ${p.name}`}
                        className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-secondary-50 hover:text-secondary-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
