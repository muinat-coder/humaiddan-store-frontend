"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { useAdminStore } from "@/store/useAdminStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, KpiCard, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminCustomerDetailPage() {
  const { id } = useParams();
  const { customers, orders } = useAdminStore();
  const customer = customers.find((c) => c.id === id);

  if (!customer) return <p className="text-sm text-gray-600">Customer not found.</p>;
  const customerOrders = orders.filter((o) => o.customerId === customer.id);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={customer.name}
        description={`${customer.group} · ${customer.email} · ${customer.phone}`}
        actions={<Button asChild variant="outline" size="sm" shape="rounded"><Link href="/admin/customers">Back</Link></Button>}
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Total Spend" value={formatNaira(customer.totalSpend)} />
        <KpiCard label="Total Orders" value={customer.ordersCount} />
        <KpiCard label="Location" value={`${customer.city}, ${customer.state}`} />
      </div>
      <div className="rounded-xl border border-gray-300 bg-white p-6">
        <h2 className="font-display text-base font-bold text-primary-500">Recent Purchase History</h2>
        {customerOrders.length === 0 ? (
          <p className="mt-3 text-sm text-gray-600">No sample orders linked yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-gray-300 text-sm tabular-nums">
            {customerOrders.map((o) => (
              <li key={o.id} className="flex items-center justify-between py-3">
                <div>
                  <Link href={`/admin/orders/${o.id}`} className="font-semibold text-primary-500 underline">{o.id}</Link>
                  <p className="text-xs text-gray-600">{o.date}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">{formatNaira(o.total)}</span>
                  <StatusBadge status={o.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
