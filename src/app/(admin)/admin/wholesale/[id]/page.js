"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminWholesaleDetailPage() {
  const { id } = useParams();
  const { wholesaleApps, updateWholesaleApplication } = useAdminStore();
  const app = wholesaleApps.find((a) => a.id === id);

  if (!app) return <p className="text-sm text-gray-600">Application not found.</p>;

  return (
    <div className="max-w-3xl space-y-6">
      <AdminPageHeader
        title={app.businessName}
        description={`${app.applicantName} · Submitted ${app.submittedAt}`}
        actions={<Button asChild variant="outline" size="sm" shape="rounded"><Link href="/admin/wholesale">Back</Link></Button>}
      />
      <div className="space-y-5 rounded-xl border border-gray-300 bg-white p-6">
        <div className="flex items-center justify-between border-b border-gray-300 pb-4">
          <StatusBadge status={app.status} />
          <span className="text-xs font-semibold text-primary-500">Group: {app.assignedGroup || "Unassigned"}</span>
        </div>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          <div><dt className="text-xs text-gray-600">Email</dt><dd className="font-semibold">{app.email}</dd></div>
          <div><dt className="text-xs text-gray-600">Phone</dt><dd className="font-semibold">{app.phone}</dd></div>
          <div><dt className="text-xs text-gray-600">Location</dt><dd className="font-semibold">{app.city}, {app.state}</dd></div>
          <div><dt className="text-xs text-gray-600">Monthly Volume</dt><dd className="font-semibold">{app.monthlyVolume}</dd></div>
        </dl>
        <p className="text-sm text-gray-600">{app.notes}</p>
        <div className="flex flex-wrap gap-2 border-t border-gray-300 pt-4">
          <Button size="sm" shape="rounded" onClick={() => { updateWholesaleApplication(app.id, "Approved", "Approved Wholesale"); toast.success("Assigned Approved Wholesale"); }}>
            Approve Standard
          </Button>
          <Button size="sm" shape="rounded" variant="accent" onClick={() => { updateWholesaleApplication(app.id, "Approved", "Premium Wholesale"); toast.success("Assigned Premium Wholesale"); }}>
            Approve Premium
          </Button>
          <Button size="sm" shape="rounded" variant="secondary" onClick={() => { updateWholesaleApplication(app.id, "Rejected", null); toast.success("Application rejected"); }}>
            Reject
          </Button>
        </div>
      </div>
    </div>
  );
}
