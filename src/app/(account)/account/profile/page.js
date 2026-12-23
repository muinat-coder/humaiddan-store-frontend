"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function ProfilePage() {
  const { user, updateProfile } = useSessionStore();
  const [name, setName] = useState(user.name || "");
  const [email, setEmail] = useState(user.email || "");
  const [phone, setPhone] = useState(user.phone || "");

  function handleSave(event) {
    event.preventDefault();
    updateProfile({ name, email, phone });
    toast.success("Profile updated (simulated)");
  }

  return (
    <form onSubmit={handleSave} className="space-y-5 border border-gray-300 bg-white p-7">
      <h1 className="font-display text-xl font-extrabold uppercase text-primary-500">Profile Details</h1>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><Label htmlFor="p-name">Full Name</Label><Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} className="mt-2" /></div>
        <div><Label htmlFor="p-phone">Phone</Label><Input id="p-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-2" /></div>
        <div className="sm:col-span-2"><Label htmlFor="p-email">Email</Label><Input id="p-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-2" /></div>
      </div>
      <Button type="submit">Save Changes</Button>
    </form>
  );
}
