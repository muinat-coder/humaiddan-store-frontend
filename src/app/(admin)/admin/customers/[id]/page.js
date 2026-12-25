"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, KpiCard, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

const ROLE_OPTIONS = [
  { value: "retail", label: "Standard Buyer" },
  { value: "wholesale_applicant", label: "Wholesale Applicant" },
  { value: "wholesale", label: "Approved Wholesale" },
  { value: "premium_wholesale", label: "Premium Wholesale" },
  { value: "content_editor", label: "Content Editor (Staff)" },
  { value: "admin", label: "Admin" },
];

export default function AdminCustomerDetailPage() {
  const { id } = useParams();
  const { customers: mockCustomers, orders: mockOrders } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [customer, setCustomer] = useState(
    liveApi ? null : mockCustomers.find((c) => c.id === id) || null
  );
  const [orders, setOrders] = useState(
    liveApi ? [] : mockOrders.filter((o) => o.customerId === id)
  );
  const [loading, setLoading] = useState(liveApi);
  const [updatingRole, setUpdatingRole] = useState(false);

  useEffect(() => {
    if (!liveApi || !id) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const [custRes, ordersRes] = await Promise.all([
          adminApi.getCustomers(token),
          adminApi.getOrders(token, { limit: 100 }),
        ]);
        if (!active) return;
        const found = (custRes?.data || []).find(
          (c) => String(c.id || c._id) === String(id)
        );
        setCustomer(found || null);
        if (found) {
          const allOrders = ordersRes?.data || [];
          const email = String(found.email || "").toLowerCase();
          setOrders(
            allOrders.filter(
              (o) =>
                String(o.user || "") === String(found._id || found.id) ||
                (email && String(o.customer?.email || "").toLowerCase() === email)
            )
          );
        }
      } catch (err) {
        if (active) toast.error(err.message || "Could not load customer.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, id, getValidAccessToken]);

  async function handleRoleChange(nextRole) {
    if (!customer || !liveApi) return;
    setUpdatingRole(true);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateCustomerRole(customer.id || customer._id, nextRole, token);
      setCustomer((prev) => ({ ...prev, role: nextRole }));
      toast.success(`Updated role to ${nextRole}`);
    } catch (err) {
      toast.error(err.message || "Could not update role.");
    } finally {
      setUpdatingRole(false);
    }
  }

  if (loading) {
    return <p className="py-8 text-sm text-gray-500">Loading customer…</p>;
  }

  if (!customer) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-gray-600">Customer not found.</p>
        <Button asChild variant="outline" size="sm" shape="rounded">
          <Link href="/admin/customers">Back to customers</Link>
        </Button>
      </div>
    );
  }

  const defaultAddress = Array.isArray(customer.addresses) ? customer.addresses[0] : null;
  const locationText = defaultAddress
    ? [defaultAddress.city, defaultAddress.state].filter(Boolean).join(", ")
    : customer.city && customer.state
      ? `${customer.city}, ${customer.state}`
      : "-";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={customer.name}
        description={[customer.businessName, customer.email, customer.phone]
          .filter(Boolean)
          .join(" · ")}
        actions={
          <div className="flex items-center gap-2">
            {liveApi && customer.role && (
              <select
                value={customer.role}
                disabled={updatingRole}
                onChange={(e) => handleRoleChange(e.target.value)}
                className="h-9 rounded-lg border border-gray-300 bg-white px-3 text-xs font-semibold text-primary-950"
              >
                {ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
            <Button asChild variant="outline" size="sm" shape="rounded">
              <Link href="/admin/customers">Back</Link>
            </Button>
          </div>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard label="Total Spend" value={formatNaira(customer.totalSpend || 0)} />
        <KpiCard label="Total Orders" value={customer.ordersCount ?? orders.length} />
        <KpiCard label="Location" value={locationText || "-"} />
      </div>
      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-display text-base font-bold text-primary-500">Order History</h2>
        {orders.length === 0 ? (
          <p className="mt-3 text-sm text-gray-600">No orders placed by this customer yet.</p>
        ) : (
          <ul className="mt-4 divide-y divide-gray-100 text-sm tabular-nums">
            {orders.map((o) => {
              const orderKey = o.orderRef || o.id || o._id;
              return (
                <li key={orderKey} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <Link
                      href={`/admin/orders/${encodeURIComponent(orderKey)}`}
                      className="font-semibold text-primary-500 hover:underline"
                    >
                      {orderKey}
                    </Link>
                    <p className="text-xs text-gray-500">
                      {o.createdAt
                        ? new Date(o.createdAt).toLocaleDateString("en-NG", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : o.date}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-primary-950">{formatNaira(o.total || 0)}</span>
                    <StatusBadge status={o.paymentStatus} />
                    <StatusBadge status={o.status} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
