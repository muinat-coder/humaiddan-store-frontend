"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function AddressesPage() {
  const { addresses, addAddress, removeAddress } = useSessionStore();
  const [adding, setAdding] = useState(false);

  function handleAdd(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    addAddress({
      label: form.get("label"),
      recipient: form.get("recipient"),
      phone: form.get("phone"),
      street: form.get("street"),
      city: form.get("city"),
      state: form.get("state"),
      isDefault: false,
    });
    setAdding(false);
    toast.success("Address added");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between border border-gray-300 bg-white p-6">
        <h1 className="font-display text-xl font-extrabold uppercase text-primary-500">Address Book</h1>
        <Button size="sm" onClick={() => setAdding((v) => !v)}>
          {adding ? "Cancel" : "Add Address"}
        </Button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="grid gap-4 border border-gray-300 bg-white p-6 sm:grid-cols-2">
          <div><Label htmlFor="a-lbl">Label</Label><Input id="a-lbl" name="label" required placeholder="Shop / Home" className="mt-1.5" /></div>
          <div><Label htmlFor="a-rec">Recipient</Label><Input id="a-rec" name="recipient" required className="mt-1.5" /></div>
          <div><Label htmlFor="a-ph">Phone</Label><Input id="a-ph" name="phone" required className="mt-1.5" /></div>
          <div><Label htmlFor="a-ct">City</Label><Input id="a-ct" name="city" required className="mt-1.5" /></div>
          <div className="sm:col-span-2"><Label htmlFor="a-st">Street</Label><Input id="a-st" name="street" required className="mt-1.5" /></div>
          <div><Label htmlFor="a-state">State</Label><Input id="a-state" name="state" defaultValue="Lagos" required className="mt-1.5" /></div>
          <div className="flex items-end"><Button type="submit" className="w-full">Save Address</Button></div>
        </form>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {addresses.map((addr) => (
          <div key={addr.id} className="border border-gray-300 bg-white p-6">
            <div className="flex items-start justify-between">
              <p className="text-xs font-bold uppercase tracking-[0.12em] text-accent-800">{addr.label}</p>
              <button
                type="button"
                onClick={() => removeAddress(addr.id)}
                className="text-gray-600 hover:text-secondary-500 cursor-pointer"
                aria-label="Remove address"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 font-semibold text-primary-500">{addr.recipient}</p>
            <p className="mt-1 text-sm text-gray-600">{addr.street}</p>
            <p className="text-sm text-gray-600">{addr.city}, {addr.state}</p>
            <p className="mt-2 text-xs text-gray-600">{addr.phone}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
