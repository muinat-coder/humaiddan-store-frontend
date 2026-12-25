"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { normalizeOrderStatus } from "@/lib/constants";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

function normalizeOrderDetail(o) {
  if (!o) return null;
  if (o.orderRef) {
    return {
      id: o.orderRef,
      customerName: o.customer?.name || "Customer",
      customerType: o.buyerRole || "guest",
      shippingZone:
        o.deliveryMethod === "pickup"
          ? "Warehouse Pickup (Abulegba)"
          : [o.shippingAddress?.preferredPark, o.shippingAddress?.city, o.shippingAddress?.state]
              .filter(Boolean)
              .join(", "),
      paymentMethod: o.paymentMethod || "Bank Transfer",
      paymentStatus: o.paymentStatus || "Awaiting Verification",
      status: normalizeOrderStatus(o.status),
      shippedAt: o.shippedAt || null,
      subtotal: o.subtotal || 0,
      shippingFee: 0,
      discount: o.discount || 0,
      total: o.total || 0,
      receipt: o.receipt || null,
      items: (o.items || []).map((item) => ({
        name: item.name,
        sku: item.sku,
        variant: `Bundle of ${item.bundleSize || 10} pcs`,
        qty: item.quantity,
        unitPrice: item.unitPrice,
      })),
    };
  }
  return o;
}

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const { orders, updateOrderStatus } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [order, setOrder] = useState(
    liveApi ? null : orders.find((o) => o.id === id) || null
  );
  const [loading, setLoading] = useState(liveApi);
  const [openingReceipt, setOpeningReceipt] = useState(false);

  useEffect(() => {
    if (!liveApi || !id) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getOrderById(id, token);
        if (active) setOrder(normalizeOrderDetail(res?.data));
      } catch (err) {
        if (active) toast.error(err.message || "Could not load order.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, id, getValidAccessToken]);

  async function handleStatusChange(nextPatch, label) {
    if (!liveApi) {
      if (nextPatch.status) updateOrderStatus(order.id, nextPatch.status);
      setOrder((prev) => (prev ? { ...prev, ...nextPatch } : prev));
      toast.success(label);
      return;
    }

    try {
      const token = await getValidAccessToken();
      const res = await adminApi.updateOrder(order.id, nextPatch, token);
      setOrder(normalizeOrderDetail(res?.data));
      toast.success(label);
    } catch (err) {
      toast.error(err.message || "Could not update order.");
    }
  }

  async function handleViewReceipt() {
    if (!order?.receipt?.publicId) return;
    setOpeningReceipt(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.getReceiptUrl(order.receipt, token);
      if (res?.url) {
        window.open(res.url, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      toast.error(err.message || "Could not generate receipt link.");
    } finally {
      setOpeningReceipt(false);
    }
  }

  if (loading) return <p className="text-sm text-gray-500">Loading order…</p>;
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

        <div className="h-fit space-y-4 rounded-xl border border-gray-300 bg-white p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-600">Status</span>
            <StatusBadge status={order.status} />
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-600">Payment</span>
            <StatusBadge status={order.paymentStatus} />
          </div>
          {order.shippedAt && (
            <div className="flex items-center justify-between rounded-lg bg-sky-50 px-3 py-2 text-xs text-sky-900 ring-1 ring-inset ring-sky-200">
              <span className="font-semibold">Shipped on</span>
              <span className="font-bold tabular-nums">
                {new Date(order.shippedAt).toLocaleDateString("en-NG", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </span>
            </div>
          )}
          <p className="text-xs text-gray-600">Method: {order.paymentMethod}</p>

          {order.receipt?.publicId && (
            <Button
              type="button"
              size="sm"
              shape="rounded"
              variant="outline"
              disabled={openingReceipt}
              onClick={handleViewReceipt}
              className="w-full"
            >
              <ExternalLink className="size-3.5" />
              <span>{openingReceipt ? "Opening..." : "View Private Receipt"}</span>
            </Button>
          )}

          {order.paymentStatus !== "Paid" && (
            <div className="grid grid-cols-2 gap-2">
              {order.paymentStatus !== "Verified" && (
                <Button
                  type="button"
                  size="sm"
                  shape="pill"
                  variant="outlineWhite"
                  onClick={() =>
                    handleStatusChange(
                      { paymentStatus: "Verified", status: "Confirmed" },
                      "Transfer marked as Verified & order confirmed"
                    )
                  }
                >
                  Mark Verified
                </Button>
              )}
              <Button
                type="button"
                size="sm"
                shape="pill"
                className={order.paymentStatus === "Verified" ? "col-span-2 bg-emerald-600 text-white hover:bg-emerald-700" : "bg-emerald-600 text-white hover:bg-emerald-700"}
                onClick={() =>
                  handleStatusChange(
                    { paymentStatus: "Paid", status: "Confirmed" },
                    "Payment marked as Paid & order confirmed"
                  )
                }
              >
                Mark Paid
              </Button>
            </div>
          )}

          <div className="space-y-2 border-t border-gray-300 pt-4">
            <p className="text-xs font-bold uppercase text-gray-600">Update Status</p>
            <div className="grid grid-cols-2 gap-2">
              {["Order Placed", "Confirmed", "Packing", "Dispatched", "Delivered"].map((st) => (
                <Button
                  key={st}
                  size="sm"
                  shape="rounded"
                  variant={order.status === st ? "default" : "outline"}
                  onClick={() =>
                    handleStatusChange({ status: st }, `Order moved to ${st}`)
                  }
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
              onClick={() =>
                handleStatusChange({ status: "Cancelled" }, "Order cancelled")
              }
            >
              Cancel Order
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
