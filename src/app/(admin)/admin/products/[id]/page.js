"use client";

import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function AdminEditProductPage() {
  const { id } = useParams();
  const router = useRouter();
  const { products, updateProduct } = useAdminStore();
  const product = products.find((p) => p.id === id);

  if (!product) {
    return <p className="text-sm text-gray-600">Product not found.</p>;
  }

  function handleSave(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    updateProduct(product.id, {
      name: String(form.get("name")),
      retailPrice: Number(form.get("retailPrice")),
      wholesalePrice: Number(form.get("wholesalePrice")),
      moq: Number(form.get("moq")),
      description: String(form.get("description")),
      status: String(form.get("status")),
    });
    toast.success("Product updated");
    router.push("/admin/products");
  }

  return (
    <div className="max-w-3xl">
      <AdminPageHeader title={`Edit: ${product.name}`} description={`SKU: ${product.sku}`} />
      <form onSubmit={handleSave} className="space-y-5 rounded-xl border border-gray-300 bg-white p-6 sm:p-8">
        <div>
          <Label htmlFor="ep-name">Name</Label>
          <Input id="ep-name" name="name" defaultValue={product.name} className="mt-2 rounded-lg" />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <div><Label htmlFor="ep-r">Bundle Base (₦)</Label><Input id="ep-r" name="retailPrice" type="number" defaultValue={product.retailPrice} className="mt-2 rounded-lg" /></div>
          <div><Label htmlFor="ep-w">Wholesale (₦)</Label><Input id="ep-w" name="wholesalePrice" type="number" defaultValue={product.wholesalePrice} className="mt-2 rounded-lg" /></div>
          <div><Label htmlFor="ep-m">MOQ</Label><Input id="ep-m" name="moq" type="number" defaultValue={product.moq} className="mt-2 rounded-lg" /></div>
        </div>
        <div>
          <Label htmlFor="ep-s">Status</Label>
          <select id="ep-s" name="status" defaultValue={product.status} className="mt-2 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
            <option>Active</option>
            <option>Draft</option>
            <option>Archived</option>
          </select>
        </div>
        <div>
          <Label htmlFor="ep-d">Description</Label>
          <Textarea id="ep-d" name="description" defaultValue={product.description} className="mt-2 rounded-lg" />
        </div>
        <div className="flex gap-3">
          <Button type="submit" shape="rounded">Save Changes</Button>
          <Button type="button" variant="outline" shape="rounded" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
