"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

function normalizeApp(app) {
  if (!app) return null;
  if (app._id) {
    return {
      id: app._id,
      businessName: app.businessName,
      applicantName: app.contactName,
      email: app.email,
      phone: app.phone,
      city: app.city || "",
      state: app.state || "",
      monthlyVolume: app.monthlyBudget || "-",
      notes: app.notes || "",
      submittedAt: app.createdAt ? String(app.createdAt).slice(0, 10) : "",
      status: app.status,
      assignedGroup: app.status === "Approved" ? app.assignedTier : null,
    };
  }
  return app;
}

export default function AdminWholesaleDetailPage() {
  const { id } = useParams();
  const { wholesaleApps, updateWholesaleApplication } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [app, setApp] = useState(
    liveApi ? null : wholesaleApps.find((a) => a.id === id) || null
  );
  const [loading, setLoading] = useState(liveApi);

  useEffect(() => {
    if (!liveApi || !id) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getWholesaleById(id, token);
        if (active) setApp(normalizeApp(res?.data));
      } catch (err) {
        if (active) toast.error(err.message || "Could not load application.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, id, getValidAccessToken]);

  async function handleDecision(status, assignedTier, label) {
    if (!liveApi) {
      updateWholesaleApplication(app.id, status, assignedTier || null);
      setApp((prev) =>
        prev ? { ...prev, status, assignedGroup: status === "Approved" ? assignedTier : null } : prev
      );
      toast.success(label);
      return;
    }

    try {
      const token = await getValidAccessToken();
      const res = await adminApi.reviewWholesaleApp(
        app.id,
        { status, ...(assignedTier ? { assignedTier } : {}) },
        token
      );
      setApp(normalizeApp(res?.data));
      toast.success(label);
    } catch (err) {
      toast.error(err.message || "Could not update application.");
    }
  }

  if (loading) return <p className="text-sm text-gray-500">Loading application…</p>;
  if (!app) return <p className="text-sm text-gray-600">Application not found.</p>;

  return (
    <div className="max-w-3xl space-y-6">
      <AdminPageHeader
        title={app.businessName}
        description={`${app.applicantName} · Submitted ${app.submittedAt}`}
        actions={
          <Button asChild variant="outline" size="sm" shape="rounded">
            <Link href="/admin/wholesale">Back</Link>
          </Button>
        }
      />
      <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-4 sm:space-y-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-gray-200 pb-4">
          <StatusBadge status={app.status} />
          <span className="text-xs font-semibold text-primary-500">
            Group: {app.assignedGroup || "Unassigned"}
          </span>
        </div>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-gray-600">Email</dt>
            <dd className="font-semibold">{app.email}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-600">Phone</dt>
            <dd className="font-semibold">{app.phone}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-600">Location</dt>
            <dd className="font-semibold">{[app.city, app.state].filter(Boolean).join(", ")}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-600">Monthly Volume</dt>
            <dd className="font-semibold">{app.monthlyVolume}</dd>
          </div>
        </dl>
        {app.notes && <p className="text-sm text-gray-600">{app.notes}</p>}
        <div className="flex flex-wrap gap-2 border-t border-gray-200 pt-4">
          <Button
            size="sm"
            shape="rounded"
            onClick={() => handleDecision("Approved", "wholesale", "Assigned Distributor")}
          >
            Approve Distributor
          </Button>
          <Button
            size="sm"
            shape="rounded"
            variant="accent"
            onClick={() => handleDecision("Approved", "premium_wholesale", "Assigned Premium Distributor")}
          >
            Approve Premium
          </Button>
          <Button
            size="sm"
            shape="rounded"
            variant="secondary"
            onClick={() => handleDecision("Rejected", null, "Application rejected")}
          >
            Reject
          </Button>
        </div>
      </div>
    </div>
  );
}
