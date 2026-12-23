"use client";

import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";

export default function AdminPricingPage() {
  const products = useAdminStore((state) => state.products);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Pricing & Tiers"
        description="Compare base bundle prices, wholesale unit prices, and minimum order quantities (MOQ)."
      />
      <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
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
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {products.map((p) => {
                const prem = Math.round(p.wholesalePrice * 0.92);
                const gap = Math.round(((p.retailPrice - p.wholesalePrice) / p.retailPrice) * 100);
                return (
                  <tr key={p.id}>
                    <td className="px-5 py-3.5 font-semibold text-primary-500">{p.name}</td>
                    <td className="px-5 py-3.5">{formatNaira(p.retailPrice)}</td>
                    <td className="px-5 py-3.5 font-semibold">{formatNaira(p.wholesalePrice)}</td>
                    <td className="px-5 py-3.5 text-accent-800 font-semibold">{formatNaira(prem)}</td>
                    <td className="px-5 py-3.5">{p.moq} pcs</td>
                    <td className="px-5 py-3.5 text-success-700 font-semibold">{gap}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
