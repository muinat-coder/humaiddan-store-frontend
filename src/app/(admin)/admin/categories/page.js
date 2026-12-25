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

export default function AdminCategoriesPage() {
  const { categories: mockCategories, addCategory } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [categories, setCategories] = useState(liveApi ? [] : mockCategories);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!liveApi) return;
    adminApi
      .getCategories()
      .then((res) => setCategories(res?.data || []))
      .catch((err) => toast.error(err.message || "Could not load categories."));
  }, [liveApi]);

  async function handleAdd(event) {
    event.preventDefault();
    if (!name.trim()) return;
    const payload = {
      name: name.trim(),
      slug: slugify(name),
      shortLabel: name.trim(),
      description: description.trim() || "Curated wholesale category.",
      subcategories: [],
    };
    if (!liveApi) {
      addCategory(payload);
      setCategories((prev) => [...prev, { ...payload, id: `cat-${Date.now()}`, status: "Active" }]);
      setName("");
      setDescription("");
      toast.success("Category created");
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.createCategory(payload, token);
      if (res?.data) setCategories((prev) => [...prev, res.data]);
      setName("");
      setDescription("");
      toast.success("Category created & storefront updated!");
    } catch (err) {
      toast.error(err.message || "Could not create category.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Categories"
        description="Categories and subcategories across the storefront."
      />
      <form
        onSubmit={handleAdd}
        className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 sm:grid-cols-[1fr_1.5fr_auto] sm:items-end"
      >
        <div>
          <Label htmlFor="cat-n">New Category</Label>
          <Input id="cat-n" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Activewear" className="mt-1.5 rounded-lg" />
        </div>
        <div>
          <Label htmlFor="cat-d">Description</Label>
          <Input id="cat-d" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short summary" className="mt-1.5 rounded-lg" />
        </div>
        <Button type="submit" shape="rounded" disabled={saving} className="h-11">
          {saving ? "Saving..." : "Create"}
        </Button>
      </form>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div key={c.id || c.slug} className="rounded-xl border border-gray-200 bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-primary-500">{c.name}</h2>
              <StatusBadge status={c.status} />
            </div>
            <p className="mt-1.5 text-sm text-gray-600">{c.description}</p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {c.subcategories?.map((sub) => (
                <span key={sub} className="rounded bg-primary-50 px-2 py-0.5 text-[11px] text-gray-600">
                  {sub}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
