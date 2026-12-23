"use client";

import Link from "next/link";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";

export default function AdminWholesalePage() {
  const { wholesaleApps, updateWholesaleApplication } = useAdminStore();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Wholesale Management"
        description="Review trade applications, approve or reject applicants, and assign pricing groups."
      />
      <div className="overflow-hidden rounded-xl border border-gray-300 bg-white">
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
              {wholesaleApps.map((app) => (
                <tr key={app.id} className="hover:bg-primary-50/50">
                  <td className="px-5 py-4">
                    <Link href={`/admin/wholesale/${app.id}`} className="font-semibold text-primary-500 hover:underline">
                      {app.businessName}
                    </Link>
                    <p className="text-xs text-gray-600">{app.applicantName} · {app.businessType}</p>
                  </td>
                  <td className="px-5 py-4 text-gray-600">{app.city}, {app.state}</td>
                  <td className="px-5 py-4 text-gray-600">{app.monthlyVolume}</td>
                  <td className="px-5 py-4 text-xs font-semibold text-primary-500">{app.assignedGroup || "Unassigned"}</td>
                  <td className="px-5 py-4"><StatusBadge status={app.status} /></td>
                  <td className="px-5 py-4 text-right space-x-2">
                    {app.status === "Pending" && (
                      <>
                        <Button
                          size="sm"
                          shape="rounded"
                          onClick={() => {
                            updateWholesaleApplication(app.id, "Approved", "Approved Wholesale");
                            toast.success(`${app.businessName} approved`);
                          }}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          shape="rounded"
                          onClick={() => {
                            updateWholesaleApplication(app.id, "Rejected", null);
                            toast.success(`${app.businessName} rejected`);
                          }}
                        >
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
      </div>
    </div>
  );
}
