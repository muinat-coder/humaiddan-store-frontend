"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

function normalizeWholesale(app) {
  if (app._id) {
    return {
      id: app._id,
      businessName: app.businessName,
      applicantName: app.contactName,
      businessType: app.channel || "Wholesale",
      city: app.city || "",
      state: app.state || "",
      monthlyVolume: app.monthlyBudget || "—",
      assignedGroup: app.status === "Approved" ? app.assignedTier : null,
      status: app.status,
    };
  }
  return app;
}

export default function AdminWholesalePage() {
  const { wholesaleApps: mockApps, updateWholesaleApplication } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [apps, setApps] = useState(liveApi ? [] : mockApps);
  const [loading, setLoading] = useState(liveApi);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getWholesaleApps(token);
        if (active) setApps((res?.data || []).map(normalizeWholesale));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  async function handleReview(app, status) {
    if (!liveApi) {
      updateWholesaleApplication(
        app.id,
        status,
        status === "Approved" ? "Approved Wholesale" : null
      );
      setApps((prev) =>
        prev.map((a) =>
          a.id === app.id
            ? { ...a, status, assignedGroup: status === "Approved" ? "Approved Wholesale" : null }
            : a
        )
      );
      toast.success(`${app.businessName} ${status.toLowerCase()}`);
      return;
    }

    try {
      const token = await getValidAccessToken();
      await adminApi.reviewWholesaleApp(
        app.id,
        { status, ...(status === "Approved" ? { assignedTier: "wholesale" } : {}) },
        token
      );
      setApps((prev) =>
        prev.map((a) =>
          a.id === app.id
            ? { ...a, status, assignedGroup: status === "Approved" ? "wholesale" : null }
            : a
        )
      );
      toast.success(`${app.businessName} ${status.toLowerCase()}`);
    } catch (err) {
      toast.error(err.message || "Could not update application.");
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Wholesale Management"
        description="Review trade applications, approve or reject applicants, and assign pricing groups."
      />
      <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading applications…</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="bg-primary-50 text-[11px] uppercase text-gray-600">
                <tr>
                  <th className="px-5 py-3">Business / Applicant</th>
                  <th className="px-5 py-3">Location</th>
                  <th className="px-5 py-3">Monthly Volume</th>
                  <th className="px-5 py-3">Group</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-300">
                {apps.map((app) => (
                  <tr key={app.id} className="hover:bg-primary-50/50">
                    <td className="px-5 py-4">
                      <Link href={`/admin/wholesale/${app.id}`} className="font-semibold text-primary-500 hover:underline">
                        {app.businessName}
                      </Link>
                      <p className="text-xs text-gray-600">{app.applicantName} · {app.businessType}</p>
                    </td>
                    <td className="px-5 py-4 text-gray-600">{[app.city, app.state].filter(Boolean).join(", ")}</td>
                    <td className="px-5 py-4 text-gray-600">{app.monthlyVolume}</td>
                    <td className="px-5 py-4 text-xs font-semibold text-primary-500">{app.assignedGroup || "Unassigned"}</td>
                    <td className="px-5 py-4"><StatusBadge status={app.status} /></td>
                    <td className="space-x-2 px-5 py-4 text-right">
                      {app.status === "Pending" && (
                        <>
                          <Button size="sm" shape="rounded" onClick={() => handleReview(app, "Approved")}>
                            Approve
                          </Button>
                          <Button size="sm" variant="outline" shape="rounded" onClick={() => handleReview(app, "Rejected")}>
                            Reject
                          </Button>
                        </>
                      )}
                      <Link href={`/admin/wholesale/${app.id}`} className="text-xs font-bold text-primary-500 underline">
                        View
                      </Link>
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
