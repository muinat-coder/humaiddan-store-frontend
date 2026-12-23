"use client";

import { toast } from "sonner";
import { STORE_INFO } from "@/lib/constants";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function AdminSettingsPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <AdminPageHeader
        title="Settings"
        description="Store details, administrator access, and future Stage 2 integrations."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          toast.success("Store settings saved (simulated)");
        }}
        className="space-y-5 rounded-xl border border-gray-300 bg-white p-6"
      >
        <h2 className="font-display text-base font-bold text-primary-500">Store Information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="st-name">Store Name</Label><Input id="st-name" defaultValue={STORE_INFO.name} className="mt-1.5 rounded-lg" /></div>
          <div><Label htmlFor="st-mail">Support Email</Label><Input id="st-mail" defaultValue={STORE_INFO.email} className="mt-1.5 rounded-lg" /></div>
          <div><Label htmlFor="st-phone">Phone / WhatsApp</Label><Input id="st-phone" defaultValue={STORE_INFO.phone} className="mt-1.5 rounded-lg" /></div>
          <div><Label htmlFor="st-web">Website</Label><Input id="st-web" defaultValue={STORE_INFO.website} className="mt-1.5 rounded-lg" /></div>
        </div>
        <Button type="submit" shape="rounded">Save Store Info</Button>
      </form>

      <section className="rounded-xl border border-gray-300 bg-white p-6">
        <h2 className="font-display text-base font-bold text-primary-500">Future Integrations (Stage 2)</h2>
        <ul className="mt-4 divide-y divide-gray-300 text-sm">
          {[
            { name: "Paystack Payments", desc: "Not connected during Stage 1." },
            { name: "Cloudinary Media", desc: "Simulated upload UI only." },
            { name: "Transactional Email", desc: "Nodemailer / provider pending Stage 2." },
          ].map((item) => (
            <li key={item.name} className="flex items-center justify-between py-3.5">
              <div>
                <p className="font-semibold text-gray-900">{item.name}</p>
                <p className="text-xs text-gray-600">{item.desc}</p>
              </div>
              <StatusBadge status="Pending Stage 2" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
