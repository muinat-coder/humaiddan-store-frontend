"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { slugify } from "@/lib/format";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function AdminCollectionsPage() {
  const { collections: mockCollections, addCollection } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [collections, setCollections] = useState(liveApi ? [] : mockCollections);
  const [name, setName] = useState("");
  const [tagline, setTagline] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!liveApi) return;
    adminApi
      .getCollections()
      .then((res) => setCollections(res?.data || []))
      .catch((err) => toast.error(err.message || "Could not load collections."));
  }, [liveApi]);

  async function handleAdd(event) {
    event.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      slug: slugify(name),
      tagline: tagline.trim() || "Curated edit.",
    };
    if (!liveApi) {
      addCollection(payload);
      setCollections((prev) => [...prev, { ...payload, id: `col-${Date.now()}`, status: "Active", productIds: [] }]);
      setName("");
      setTagline("");
      toast.success("Collection created");
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.createCollection(payload, token);
      if (res?.data) setCollections((prev) => [...prev, res.data]);
      setName("");
      setTagline("");
      toast.success("Collection created & storefront updated!");
    } catch (err) {
      toast.error(err.message || "Could not create collection.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Collections"
        description="Seasonal edits and curated merchandising groups."
      />
      <form
        onSubmit={handleAdd}
        className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end"
      >
        <div>
          <Label htmlFor="col-n">Collection Name</Label>
          <Input id="col-n" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Back to School" className="mt-1.5 rounded-lg" />
        </div>
        <div>
          <Label htmlFor="col-t">Tagline</Label>
          <Input id="col-t" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Short campaign line" className="mt-1.5 rounded-lg" />
        </div>
        <Button type="submit" shape="rounded" disabled={saving} className="h-11">
          {saving ? "Saving..." : "Create"}
        </Button>
      </form>
      <div className="grid gap-4 md:grid-cols-2">
        {collections.map((c) => (
          <div key={c.id || c.slug} className="rounded-xl border border-gray-200 bg-white p-5">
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
