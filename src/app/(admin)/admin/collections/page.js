"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { slugify } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function AdminCollectionsPage() {
  const { collections, addCollection } = useAdminStore();
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");

  function handleAdd(event) {
    event.preventDefault();
    if (!name.trim()) return;
    addCollection({ name: name.trim(), slug: slugify(name), tagline: tagline.trim() || "Curated edit." });
    setName("");
    setTagline("");
    toast.success("Collection created");
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader title="Collections" description="Seasonal edits and curated merchandising groups." />
      <form onSubmit={handleAdd} className="grid gap-4 rounded-xl border border-gray-300 bg-white p-5 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end">
        <div><Label htmlFor="col-n">Collection Name</Label><Input id="col-n" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Back to School" className="mt-1.5 rounded-lg" /></div>
        <div><Label htmlFor="col-t">Tagline</Label><Input id="col-t" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Short campaign line" className="mt-1.5 rounded-lg" /></div>
        <Button type="submit" shape="rounded" className="h-11">Create</Button>
      </form>
      <div className="grid gap-4 md:grid-cols-2">
        {collections.map((c) => (
          <div key={c.id} className="rounded-xl border border-gray-300 bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-primary-500">{c.name}</h2>
              <StatusBadge status={c.status} />
            </div>
            <p className="mt-1.5 text-sm text-gray-600">{c.tagline}</p>
            <p className="mt-4 text-xs font-semibold text-primary-500 tabular-nums">
              {c.productIds?.length || 0} assigned products
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
