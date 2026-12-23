"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const { orders, updateOrderStatus } = useAdminStore();
  const order = orders.find((o) => o.id === id);

  if (!order) return <p className="text-sm text-gray-600">Order not found.</p>;

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={`Order ${order.id}`}
        description={`${order.customerName} · ${order.customerType} · ${order.shippingZone}`}
        actions={
          <Button asChild variant="outline" size="sm" shape="rounded">
            <Link href="/admin/orders">Back to Orders</Link>
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
        <div className="rounded-xl border border-gray-300 bg-white p-6">
          <h2 className="font-display text-base font-bold text-primary-500">Ordered Items</h2>
          <ul className="mt-4 divide-y divide-gray-300 text-sm tabular-nums">
            {order.items.map((item, idx) => (
              <li key={idx} className="flex justify-between py-3.5">
                <div>
                  <p className="font-semibold text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-600">{item.sku} · {item.variant} · Qty {item.qty}</p>
                </div>
                <p className="font-bold text-primary-500">{formatNaira(item.qty * item.unitPrice)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-gray-300 pt-4 text-sm tabular-nums">
            <div className="flex justify-between"><dt className="text-gray-600">Subtotal</dt><dd>{formatNaira(order.subtotal)}</dd></div>
            <div className="flex justify-between"><dt className="text-gray-600">Shipping</dt><dd>{formatNaira(order.shippingFee)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-success-700"><dt>Discount</dt><dd>-{formatNaira(order.discount)}</dd></div>}
            <div className="flex justify-between border-t border-gray-300 pt-2 text-base font-bold text-primary-500"><dt>Total</dt><dd>{formatNaira(order.total)}</dd></div>
          </dl>
        </div>

        <div className="space-y-4 rounded-xl border border-gray-300 bg-white p-6 h-fit">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-600">Status</span>
            <StatusBadge status={order.status} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-600">Payment</span>
            <StatusBadge status={order.paymentStatus} />
          </div>
          <p className="text-xs text-gray-600">Method: {order.paymentMethod}</p>

          <div className="space-y-2 border-t border-gray-300 pt-4">
            <p className="text-xs font-bold uppercase text-gray-600">Update Status</p>
            <div className="grid grid-cols-2 gap-2">
              {["Pending", "Processing", "Shipped", "Delivered"].map((st) => (
                <Button
                  key={st}
                  size="sm"
                  shape="rounded"
                  variant={order.status === st ? "default" : "outline"}
                  onClick={() => {
                    updateOrderStatus(order.id, st);
                    toast.success(`Order moved to ${st}`);
                  }}
                >
                  {st}
                </Button>
              ))}
            </div>
            <Button
              size="sm"
              shape="rounded"
              variant="secondary"
              className="mt-2 w-full"
              onClick={() => {
                updateOrderStatus(order.id, "Cancelled");
                toast.success("Order cancelled (simulated)");
              }}
            >
              Cancel Order
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
