"use client";

import Link from "next/link";
import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

export default function AdminCustomersPage() {
  const customers = useAdminStore((state) => state.customers);

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        description="Retail customers, approved wholesale buyers, and pending trade applicants."
      />
      <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm tabular-nums">
            <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
              <tr>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Group</th>
                <th className="px-5 py-3">Location</th>
                <th className="px-5 py-3">Orders</th>
                <th className="px-5 py-3">Total Spend</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {customers.map((c) => (
                <tr key={c.id} className="hover:bg-primary-50/50">
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-primary-500">{c.name}</p>
                    <p className="text-xs text-gray-600">{c.businessName || c.email}</p>
                  </td>
                  <td className="px-5 py-3.5 text-gray-600">{c.group}</td>
                  <td className="px-5 py-3.5 text-gray-600">{c.city}, {c.state}</td>
                  <td className="px-5 py-3.5">{c.ordersCount}</td>
                  <td className="px-5 py-3.5 font-semibold">{formatNaira(c.totalSpend)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={c.status} /></td>
                  <td className="px-5 py-3.5 text-right">
                    <Link href={`/admin/customers/${c.id}`} className="text-xs font-bold text-primary-500 underline">Profile</Link>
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
