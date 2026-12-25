"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

const ROLE_OPTIONS = [
  { value: "retail", label: "Buyer" },
  { value: "wholesale_applicant", label: "Applicant" },
  { value: "wholesale", label: "Wholesale" },
  { value: "premium_wholesale", label: "Premium" },
  { value: "admin", label: "Admin" },
];

export default function AdminCustomersPage() {
  const mockCustomers = useAdminStore((state) => state.customers);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [customers, setCustomers] = useState(liveApi ? [] : mockCustomers);
  const [loading, setLoading] = useState(liveApi);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getCustomers(token);
        if (active) setCustomers(res?.data || []);
      } catch (err) {
        if (active) toast.error(err.message || "Could not load customers.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function handleRoleChange(customer, role) {
    try {
      const token = await getValidAccessToken();
      await adminApi.updateCustomerRole(customer.id || customer._id, role, token);
      setCustomers((prev) =>
        prev.map((c) => ((c.id || c._id) === (customer.id || customer._id) ? { ...c, role } : c))
      );
      toast.success(`Updated ${customer.name} to ${role}`);
    } catch (err) {
      toast.error(err.message || "Could not update role.");
    }
  }

  return (
    <div>
      <AdminPageHeader
        title="Customers"
        description="Registered buyers, approved wholesalers, and admin role management."
      />
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading customers…</p>
        ) : customers.length === 0 ? (
          <p className="p-8 text-center text-sm text-gray-600">No registered users yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm tabular-nums">
              <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
                <tr>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Orders</th>
                  <th className="px-5 py-3">Total Spend</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {customers.map((c) => (
                  <tr key={c.id || c._id} className="hover:bg-primary-50/40">
                    <td className="px-5 py-3.5">
                      <Link
                        href={`/admin/customers/${c.id || c._id}`}
                        className="font-semibold text-primary-950 hover:text-primary-500 hover:underline"
                      >
                        {c.name}
                      </Link>
                      <p className="text-xs text-gray-500">{c.businessName || c.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-gray-600">{c.phone || "—"}</td>
                    <td className="px-5 py-3.5">
                      {liveApi && c.role ? (
                        <select
                          value={c.role}
                          onChange={(e) => handleRoleChange(c, e.target.value)}
                          className="h-8 rounded-lg border border-gray-300 bg-white px-2 text-xs font-semibold text-primary-950"
                        >
                          {ROLE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-gray-600">{c.group || c.role}</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">{c.ordersCount ?? 0}</td>
                    <td className="px-5 py-3.5 font-semibold">{formatNaira(c.totalSpend || 0)}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={c.isActive === false ? "Inactive" : c.status || "Active"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
