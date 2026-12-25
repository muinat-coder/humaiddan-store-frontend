"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, KpiCard, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminPaymentsPage() {
  const mockPayments = useAdminStore((state) => state.payments);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [orders, setOrders] = useState(liveApi ? [] : mockPayments);
  const [loading, setLoading] = useState(liveApi);
  const [busyId, setBusyId] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getOrders(token, { limit: 100 });
        if (active) setOrders(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load payments.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function handlePaymentStatus(order, nextStatus) {
    const id = order.orderRef || order._id || order.id;
    setBusyId(id);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateOrder(id, { paymentStatus: nextStatus }, token);
      setOrders((prev) =>
        prev.map((o) =>
          (o.orderRef || o._id || o.id) === id ? { ...o, paymentStatus: nextStatus } : o
        )
      );
      toast.success(`Payment marked as ${nextStatus}`);
    } catch (err) {
      toast.error(err.message || "Could not update payment status.");
    } finally {
      setBusyId("");
    }
  }

  async function handleViewReceipt(order) {
    if (!order.receipt?.publicId) return;
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.getReceiptUrl(order.receipt, token);
      if (res?.url) window.open(res.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err.message || "Could not open receipt.");
    }
  }

  const paidTotal = orders
    .filter((o) => (o.paymentStatus || o.status) === "Paid")
    .reduce((sum, o) => sum + Number(o.total ?? o.amount ?? 0), 0);
  const awaitingCount = orders.filter(
    (o) => (o.paymentStatus || o.status) === "Awaiting Verification" || o.paymentStatus === "Pending"
  ).length;

  const filtered = orders.filter((o) => {
    if (statusFilter === "all") return true;
    return (o.paymentStatus || o.status) === statusFilter;
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Payments & Bank Transfers"
        description="Verify incoming MoniePoint transfers, inspect private Cloudinary receipts, and reconcile orders."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Verified Revenue" value={formatNaira(paidTotal)} />
        <KpiCard label="Awaiting Verification" value={awaitingCount} />
        <KpiCard label="Total Transactions" value={orders.length} />
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 p-4">
          <p className="text-xs font-semibold text-gray-600">
            Bank transfer ledger
          </p>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold"
          >
            <option value="all">All Statuses</option>
            <option value="Awaiting Verification">Awaiting Verification</option>
            <option value="Paid">Paid</option>
            <option value="Rejected">Rejected</option>
            <option value="Refunded">Refunded</option>
          </select>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading payments…</p>
        ) : filtered.length === 0 ? (
          <p className="p-8 text-center text-sm text-gray-600">No matching transfers yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm tabular-nums">
              <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((pay) => {
                  const id = pay.orderRef || pay.orderId || pay._id || pay.id;
                  const status = pay.paymentStatus || pay.status;
                  const amount = pay.total ?? pay.amount ?? 0;
                  const customerName = pay.customer?.name || pay.customerName || "-";
                  const reference = pay.transferReference || pay.reference || "-";
                  return (
                    <tr key={id} className="hover:bg-primary-50/30">
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/admin/orders/${encodeURIComponent(id)}`}
                          className="font-semibold text-primary-500 hover:underline"
                        >
                          {id}
                        </Link>
                        {pay.createdAt && (
                          <p className="text-xs text-gray-500">
                            {new Date(pay.createdAt).toLocaleDateString("en-NG", {
                              day: "numeric",
                              month: "short",
                            })}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-gray-900">{customerName}</p>
                        {pay.customer?.phone && (
                          <p className="text-xs text-gray-500">{pay.customer.phone}</p>
                        )}
                      </td>
                      <td className="px-5 py-3.5 font-mono text-xs text-gray-600">{reference}</td>
                      <td className="px-5 py-3.5 font-bold text-primary-950">{formatNaira(amount)}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={status} />
                      </td>
                      <td className="space-x-2 px-5 py-3.5 text-right">
                        {liveApi && pay.receipt?.publicId && (
                          <Button
                            size="sm"
                            variant="outline"
                            shape="rounded"
                            onClick={() => handleViewReceipt(pay)}
                          >
                            <ExternalLink className="size-3.5" />
                            <span>Receipt</span>
                          </Button>
                        )}
                        {liveApi && status !== "Paid" && (
                          <Button
                            size="sm"
                            shape="rounded"
                            disabled={busyId === id}
                            onClick={() => handlePaymentStatus(pay, "Paid")}
                          >
                            {busyId === id ? "Saving…" : "Mark Paid"}
                          </Button>
                        )}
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
