"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";

export default function AdminPricingPage() {
  const mockProducts = useAdminStore((state) => state.products);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [products, setProducts] = useState(liveApi ? [] : mockProducts);
  const [loading, setLoading] = useState(liveApi);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        const res = token
          ? await adminApi.getProductsAdmin(token)
          : await adminApi.getProducts();
        if (active) setProducts(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load pricing.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pricing & Tiers"
        description="Compare bundle base prices, wholesale unit prices, premium trade rates (-8%), and MOQ across the live catalog."
      />
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading pricing…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-sm tabular-nums">
              <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
                <tr>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Bundle Base</th>
                  <th className="px-5 py-3">Wholesale</th>
                  <th className="px-5 py-3">Premium Trade (-8%)</th>
                  <th className="px-5 py-3">MOQ</th>
                  <th className="px-5 py-3">Margin Gap</th>
                  <th className="px-5 py-3 text-right">Edit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {products.map((p) => {
                  const base = Number(p.retailPrice) || 0;
                  const ws = Number(p.wholesalePrice) || 0;
                  const prem = Math.round(ws * 0.92);
                  const gap = base > 0 ? Math.round(((base - ws) / base) * 100) : 0;
                  return (
                    <tr key={p._id || p.id || p.slug} className="hover:bg-primary-50/30">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-primary-950">{p.name}</p>
                        <p className="text-xs text-gray-500">{p.bundleSize || 10} pcs / bundle</p>
                      </td>
                      <td className="px-5 py-3.5 text-gray-700">{formatNaira(base)}</td>
                      <td className="px-5 py-3.5 font-semibold text-primary-950">{formatNaira(ws)}</td>
                      <td className="px-5 py-3.5 font-semibold text-accent-800">{formatNaira(prem)}</td>
                      <td className="px-5 py-3.5 text-gray-700">{p.moq || 1} {p.moq === 1 ? "bundle" : "bundles"}</td>
                      <td className="px-5 py-3.5 font-semibold text-success-700">{gap}%</td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/admin/products/${p.slug || p.id}`}
                          className="text-xs font-semibold text-primary-500 underline underline-offset-4 hover:text-primary-700"
                        >
                          Edit
                        </Link>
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
