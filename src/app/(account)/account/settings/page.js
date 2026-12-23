"use client";

import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export default function AccountSettingsPage() {
  return (
    <div className="space-y-5 border border-gray-300 bg-white p-7">
      <h1 className="font-display text-xl font-extrabold uppercase text-primary-500">Account Settings</h1>
      <div className="space-y-4 text-sm">
        <label className="flex items-center justify-between border-b border-gray-300 pb-4">
          <span>Order &amp; dispatch email alerts</span>
          <input type="checkbox" defaultChecked className="h-4 w-4 accent-primary-500" />
        </label>
        <label className="flex items-center justify-between border-b border-gray-300 pb-4">
          <span>New arrivals &amp; restock notifications</span>
          <input type="checkbox" defaultChecked className="h-4 w-4 accent-primary-500" />
        </label>
        <label className="flex items-center justify-between pb-2">
          <span>Wholesale price drop alerts</span>
          <input type="checkbox" defaultChecked className="h-4 w-4 accent-primary-500" />
        </label>
      </div>
      <Button onClick={() => toast.success("Preferences saved (simulated)")}>Save Preferences</Button>
    </div>
  );
}
