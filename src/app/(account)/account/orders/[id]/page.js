"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { Badge } from "@/components/ui/badge";

export default function AccountOrderDetailPage() {
  const { id } = useParams();
  const orders = useAdminStore((state) => state.orders);
  const order = orders.find((o) => o.id === id);

  if (!order) {
    return (
      <div className="border border-gray-300 bg-white p-8 text-center">
        <p className="font-semibold text-primary-500">Order not found.</p>
        <Link href="/account/orders" className="mt-3 inline-block text-xs font-bold uppercase underline">Back to Orders</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 border border-gray-300 bg-white p-7">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-300 pb-5">
        <div>
          <h1 className="font-display text-xl font-extrabold text-primary-500">{order.id}</h1>
          <p className="mt-1 text-xs text-gray-600">Placed on {order.date} · {order.shippingZone}</p>
        </div>
        <Badge>{order.status}</Badge>
      </div>

      <ul className="divide-y divide-gray-300 text-sm tabular-nums">
        {order.items.map((item, idx) => (
          <li key={idx} className="flex justify-between py-3">
            <div>
              <p className="font-semibold text-gray-900">{item.name}</p>
              <p className="text-xs text-gray-600">{item.variant} · Qty {item.qty}</p>
            </div>
            <p className="font-semibold text-primary-500">{formatNaira(item.qty * item.unitPrice)}</p>
          </li>
        ))}
      </ul>

      <div className="border-t border-gray-300 pt-4 text-right text-sm tabular-nums">
        <p className="text-gray-600">Shipping: {formatNaira(order.shippingFee)}</p>
        <p className="mt-1 font-display text-xl font-extrabold text-primary-500">Total: {formatNaira(order.total)}</p>
      </div>
    </div>
  );
}
