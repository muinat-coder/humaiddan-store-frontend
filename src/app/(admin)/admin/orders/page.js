"use client";

import { useState } from "react";
import Link from "next/link";
import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

export default function AdminOrdersPage() {
  const orders = useAdminStore((state) => state.orders);
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered =
    statusFilter === "All"
      ? orders
      : orders.filter((o) => o.status === statusFilter);

  return (
    <div>
      <AdminPageHeader
        title="Orders"
        description="Manage wholesale and distributor orders, payment statuses, and fulfillment."
      />
      <div className="mb-4 flex flex-wrap gap-2">
        {["All", "Pending", "Processing", "Shipped", "Delivered", "Cancelled"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-full border px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.1em] cursor-pointer ${
              statusFilter === st
                ? "border-primary-500 bg-primary-500 text-white"
                : "border-gray-300 bg-white text-gray-600 hover:text-primary-500"
            }`}
          >
            {st}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left text-sm tabular-nums">
            <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
              <tr>
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Date</th>
                <th className="px-5 py-3">Payment</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Total</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-primary-50/50">
                  <td className="px-5 py-3.5 font-semibold text-primary-500">{o.id}</td>
                  <td className="px-5 py-3.5">{o.customerName}</td>
                  <td className="px-5 py-3.5 text-gray-600">{o.customerType}</td>
                  <td className="px-5 py-3.5 text-gray-600">{o.date}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={o.paymentStatus} /></td>
                  <td className="px-5 py-3.5"><StatusBadge status={o.status} /></td>
                  <td className="px-5 py-3.5 font-bold">{formatNaira(o.total)}</td>
                  <td className="px-5 py-3.5 text-right">
                    <Link href={`/admin/orders/${o.id}`} className="text-xs font-bold text-primary-500 underline">
                      Manage
                    </Link>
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
