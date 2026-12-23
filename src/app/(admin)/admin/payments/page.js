"use client";

import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

export default function AdminPaymentsPage() {
  const payments = useAdminStore((state) => state.payments);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Payments (Simulated)"
        description="Transaction log preview. No real payment provider or Paystack keys are connected in Stage 1."
      />
      <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm tabular-nums">
            <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
              <tr>
                <th className="px-5 py-3">Payment ID</th>
                <th className="px-5 py-3">Order</th>
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Method</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-300">
              {payments.map((pay) => (
                <tr key={pay.id}>
                  <td className="px-5 py-3.5 font-semibold text-primary-500">{pay.id}</td>
                  <td className="px-5 py-3.5 text-gray-600">{pay.orderId}</td>
                  <td className="px-5 py-3.5">{pay.customerName}</td>
                  <td className="px-5 py-3.5 text-gray-600">{pay.method}</td>
                  <td className="px-5 py-3.5 font-bold">{formatNaira(pay.amount)}</td>
                  <td className="px-5 py-3.5"><StatusBadge status={pay.status} /></td>
                  <td className="px-5 py-3.5 font-mono text-xs text-gray-600">{pay.reference}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
