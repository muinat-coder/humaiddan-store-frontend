"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function AdminProductsPage() {
  const { products, updateProduct } = useAdminStore();
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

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
            <Link href="/admin/products/new"><Plus className="h-4 w-4" />Add Product</Link>
          </Button>
        }
      />

      <div className="rounded-xl border border-gray-300 bg-white">
        <div className="flex flex-wrap items-center gap-3 border-b border-gray-300 p-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-600" />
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
            <option value="kids">Kids&apos; Wear</option>
            <option value="women">Women&apos;s Wear</option>
            <option value="men">Men&apos;s Wear</option>
            <option value="shoes">Shoes</option>
            <option value="bags">Bags</option>
            <option value="accessories">Accessories</option>
          </select>
        </div>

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
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-primary-50/50">
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-10 overflow-hidden rounded bg-gray-200">
                        <Image
                          src={p.images[0]}
                          alt={p.name}
                          fill
                          sizes="48px"
                          className="object-cover object-[50%_18%]"
                        />
                      </div>
                      <div>
                        <Link href={`/admin/products/${p.id}`} className="font-semibold text-primary-500 hover:underline">{p.name}</Link>
                        <p className="text-xs text-gray-600">{p.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3 text-gray-600">{p.categoryName}</td>
                  <td className="px-5 py-3 font-medium">{formatNaira(p.retailPrice)}</td>
                  <td className="px-5 py-3 font-medium text-primary-500">{formatNaira(p.wholesalePrice)}</td>
                  <td className="px-5 py-3"><StatusBadge status={p.stockStatus} /></td>
                  <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
                  <td className="px-5 py-3 text-right space-x-3">
                    <Link href={`/admin/products/${p.id}`} className="text-xs font-bold text-primary-500 underline">Edit</Link>
                    <button
                      type="button"
                      onClick={() => {
                        const next = p.status === "Active" ? "Archived" : "Active";
                        updateProduct(p.id, { status: next });
                        toast.success(`Product set to ${next}`);
                      }}
                      className="text-xs font-semibold text-gray-600 hover:text-secondary-500 cursor-pointer"
                    >
                      {p.status === "Active" ? "Archive" : "Publish"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
