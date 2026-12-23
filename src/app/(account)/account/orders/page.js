"use client";

import Link from "next/link";
import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export default function AccountOrdersPage() {
  const orders = useAdminStore((state) => state.orders);

  return (
    <div className="border border-gray-300 bg-white">
      <div className="border-b border-gray-300 p-6">
        <h1 className="font-display text-xl font-extrabold uppercase text-primary-500">Order History</h1>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-sm tabular-nums">
          <thead className="border-b border-gray-300 bg-gray-100 text-[11px] uppercase tracking-[0.1em] text-gray-600">
            <tr>
              <th className="px-6 py-3">Order</th>
              <th className="px-6 py-3">Date</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Total</th>
              <th className="px-6 py-3"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-300">
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-gray-100/60">
                <td className="px-6 py-4 font-semibold text-primary-500">{order.id}</td>
                <td className="px-6 py-4 text-gray-600">{order.date}</td>
                <td className="px-6 py-4">
                  <Badge variant={order.status === "Delivered" ? "success" : order.status === "Cancelled" ? "error" : "warning"}>
                    {order.status}
                  </Badge>
                </td>
                <td className="px-6 py-4 font-semibold">{formatNaira(order.total)}</td>
                <td className="px-6 py-4 text-right">
                  <Link href={`/account/orders/${order.id}`} className="text-xs font-bold uppercase text-primary-500 underline">
                    Details
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
