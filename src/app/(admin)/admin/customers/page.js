"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search, ShieldCheck, Users } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

const ROLE_OPTIONS = [
  { value: "retail", label: "Standard Buyer" },
  { value: "wholesale_applicant", label: "Wholesale Applicant" },
  { value: "wholesale", label: "Approved Wholesale" },
  { value: "premium_wholesale", label: "Premium Wholesale" },
  { value: "content_editor", label: "Content Editor (Staff)" },
  { value: "admin", label: "Admin" },
];

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "retail", label: "Buyers" },
  { id: "wholesale_applicant", label: "Applicants" },
  { id: "wholesale", label: "Wholesale" },
  { id: "premium_wholesale", label: "Premium" },
  { id: "content_editor", label: "Content Staff" },
  { id: "admin", label: "Admins" },
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function AdminCustomersPage() {
  const mockCustomers = useAdminStore((state) => state.customers);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [customers, setCustomers] = useState(liveApi ? [] : mockCustomers);
  const [loading, setLoading] = useState(liveApi);
  const [roleFilter, setRoleFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [updatingId, setUpdatingId] = useState("");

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
        if (active) toast.error(err.message || "Could not load users.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function handleRoleChange(customer, role) {
    const targetId = customer.id || customer._id;
    setUpdatingId(targetId);
    try {
      const token = await getValidAccessToken();
      await adminApi.updateCustomerRole(targetId, role, token);
      setCustomers((prev) =>
        prev.map((c) => ((c.id || c._id) === targetId ? { ...c, role } : c))
      );
      const label = ROLE_OPTIONS.find((r) => r.value === role)?.label || role;
      toast.success(`Updated ${customer.name} to ${label}`);
    } catch (err) {
      toast.error(err.message || "Could not update role.");
    } finally {
      setUpdatingId("");
    }
  }

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (roleFilter !== "all" && c.role !== roleFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${c.name || ""} ${c.email || ""} ${c.businessName || ""} ${c.phone || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [customers, roleFilter, query]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <AdminPageHeader
          title="Users & Roles"
          description="Promote signed-up users to Approved Wholesale, Premium Wholesale, Content Editor (Staff), or Admin."
        />
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, or business…"
            className="h-10 w-full rounded-xl border border-[#e3eaf4] bg-white pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-slate-400 focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
          />
        </div>
      </div>

      {/* Role Filter Pills with Counts */}
      <div className="flex flex-wrap gap-1.5">
        {FILTER_TABS.map((tab) => {
          const count =
            tab.id === "all"
              ? customers.length
              : customers.filter((c) => c.role === tab.id).length;
          const active = roleFilter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#0D1A3D] text-white"
                  : "border border-[#e3eaf4] bg-white text-[#526379] hover:bg-[#f4f7fc] hover:text-[#0D1A3D]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                  active ? "bg-white/20 text-white" : "bg-[#f4f7fc] text-[#4a607a]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Staff Permission Quick Note */}
      <div className="flex items-start gap-3 rounded-xl border border-[#dce2ee] bg-[#f0f3f9] px-4 py-3 text-xs text-[#0D1A3D]/85">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#0D1A3D]" />
        <p>
          <strong>Content Editor (Staff)</strong> accounts can sign into the staff dashboard
          to create/edit products, categories, collections, and moderate reviews - without
          access to revenue, payments, orders, or user roles.
        </p>
      </div>

      {/* Blissville v2 DataTable Shell */}
      <div className="overflow-hidden rounded-2xl border border-[#e3eaf4] bg-white shadow-[0_1px_3px_rgba(15,23,38,0.04),0_14px_34px_-16px_rgba(17,43,87,0.1)]">
        {loading ? (
          <p className="p-8 text-center text-sm text-[#5d7087]">Loading users…</p>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <span className="flex size-11 items-center justify-center rounded-2xl bg-[#f4f7fc] text-[#4a607a]">
              <Users className="size-5" />
            </span>
            <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
              No matching users
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#e3eaf4] bg-[#f4f7fc] text-[11px] font-semibold uppercase tracking-[0.13em] text-[#4a607a]">
                  <th className="py-3.5 pl-5 pr-3.5">User / Business</th>
                  <th className="px-3.5 py-3.5">Phone</th>
                  <th className="px-3.5 py-3.5">Assigned Role</th>
                  <th className="px-3.5 py-3.5 text-right">Orders</th>
                  <th className="px-3.5 py-3.5 text-right">Total Spend</th>
                  <th className="px-3.5 py-3.5">Status</th>
                  <th className="w-12 py-3.5 pl-2 pr-5" aria-hidden="true" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f8]">
                {filtered.map((c) => {
                  const cid = c.id || c._id;
                  const isStaff = c.role === "admin" || c.role === "content_editor";
                  return (
                    <tr key={cid} className="group transition-colors hover:bg-[#f4f7fc]/85">
                      <td className="py-3.5 pl-5 pr-3.5">
                        <Link
                          href={`/admin/customers/${cid}`}
                          className="flex items-center gap-3"
                        >
                          <span
                            className={`flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ring-1 ${
                              isStaff
                                ? "bg-[#0D1A3D] text-[#EAD08B] ring-[#0D1A3D]"
                                : "bg-[#EEF1F7] text-[#0D1A3D] ring-[#e3eaf4]"
                            }`}
                          >
                            {getInitials(c.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                              {c.name}
                            </p>
                            <p className="truncate text-xs text-[#5d7087]">
                              {c.businessName ? `${c.businessName} · ${c.email}` : c.email}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3.5 text-[13px] text-[#526379]">
                        {c.phone || "-"}
                      </td>
                      <td className="px-3.5 py-3.5">
                        {liveApi && c.role ? (
                          <select
                            aria-label={`Change role for ${c.name}`}
                            value={c.role}
                            disabled={updatingId === cid}
                            onChange={(e) => handleRoleChange(c, e.target.value)}
                            className={`h-8 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                              c.role === "content_editor"
                                ? "border-amber-300 bg-amber-50 text-amber-900"
                                : c.role === "admin"
                                  ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                                  : ["wholesale", "premium_wholesale"].includes(c.role)
                                    ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                                    : "border-[#dce2ee] bg-white text-[#0D1A3D]"
                            }`}
                          >
                            {ROLE_OPTIONS.map((opt) => (
                              <option
                                key={opt.value}
                                value={opt.value}
                                className="bg-white text-[#0D1A3D]"
                              >
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs text-[#526379]">{c.group || c.role}</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3.5 text-right text-[13px] text-[#334155]">
                        {c.ordersCount ?? 0}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3.5 text-right font-semibold text-[#0D1A3D]">
                        {formatNaira(c.totalSpend || 0)}
                      </td>
                      <td className="whitespace-nowrap px-3.5 py-3.5">
                        <StatusBadge
                          status={c.isActive === false ? "Inactive" : c.status || "Active"}
                        />
                      </td>
                      <td className="w-12 py-3.5 pl-2 pr-5 text-right">
                        <Link
                          href={`/admin/customers/${cid}`}
                          aria-label={`View ${c.name}`}
                          className="ml-auto inline-flex size-7 items-center justify-center rounded-full text-slate-400 transition-colors group-hover:bg-[#0D1A3D] group-hover:text-white"
                        >
                          <ChevronRight className="size-3.5" />
                        </Link>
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
