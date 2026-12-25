"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { uploadCatalogImageToCloudinary } from "@/lib/upload-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { ImageUploader } from "@/components/ui/image-uploader";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function AdminEditProductPage() {
  const { id } = useParams();
  const router = useRouter();
  const {
    products: mockProducts,
    categories: mockCategories,
    updateProduct: updateMockProduct,
  } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [product, setProduct] = useState(
    liveApi ? null : mockProducts.find((p) => p.id === id || p.slug === id) || null
  );
  const [categories, setCategories] = useState(liveApi ? [] : mockCategories);
  const [loading, setLoading] = useState(liveApi);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [imageUpload, setImageUpload] = useState(null);

  useEffect(() => {
    if (!liveApi || !id) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const [prodRes, catRes] = await Promise.all([
          adminApi.getProductByIdAdmin(id, token),
          adminApi.getCategories(),
        ]);
        if (!active) return;
        setProduct(prodRes?.data || null);
        setCategories(catRes?.data || []);
      } catch (err) {
        if (active) setError(err.message || "Could not load product.");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, id, getValidAccessToken]);

  if (loading) {
    return <p className="py-8 text-sm text-gray-500">Loading product…</p>;
  }

  if (!product) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-gray-600">{error || "Product not found."}</p>
        <Button asChild variant="outline" size="sm" shape="rounded">
          <Link href="/admin/products">
            <ArrowLeft className="size-4" />
            <span>Back to products</span>
          </Link>
        </Button>
      </div>
    );
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const categorySlug = String(form.get("categorySlug") || product.categorySlug || "");
    const matchedCat = categories.find((cat) => cat.slug === categorySlug);

    const patch = {
      name: String(form.get("name") || "").trim(),
      sku: String(form.get("sku") || product.sku).trim().toUpperCase(),
      categorySlug,
      categoryName: matchedCat?.name || product.categoryName,
      retailPrice: Number(form.get("retailPrice")) || 0,
      wholesalePrice: Number(form.get("wholesalePrice")) || 0,
      moq: Math.max(1, Number(form.get("moq")) || 1),
      bundleSize: Math.max(1, Number(form.get("bundleSize")) || 10),
      totalStock: Math.max(0, Number(form.get("totalStock")) || 0),
      stockStatus: String(form.get("stockStatus") || product.stockStatus || "In Stock"),
      status: String(form.get("status") || "Active"),
      badge: String(form.get("badge") || "").trim(),
      description: String(form.get("description") || "").trim(),
    };

    if (!liveApi) {
      updateMockProduct(product.id, patch);
      toast.success("Product updated");
      router.push("/admin/products");
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in as an admin.");

      if (imageUpload?.file) {
        const uploaded = await uploadCatalogImageToCloudinary(imageUpload.file, {
          purpose: "product",
          accessToken: token,
        });
        patch.images = [
          uploaded.secureUrl,
          ...(Array.isArray(product.images) ? product.images.slice(1) : []),
        ];
        patch.imagePublicIds = [
          uploaded.publicId,
          ...(Array.isArray(product.imagePublicIds) ? product.imagePublicIds.slice(1) : []),
        ];
      }

      const res = await adminApi.updateProduct(product._id || product.id, patch, token);
      setProduct(res?.data || { ...product, ...patch });
      toast.success("Product updated & storefront cache refreshed!");
      router.push("/admin/products");
    } catch (err) {
      setError(err.message || "Could not update product.");
      toast.error(err.message || "Could not update product.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      if (liveApi) {
        const token = await getValidAccessToken();
        await adminApi.deleteProduct(product._id || product.id, token);
      }
      toast.success("Product deleted");
      router.push("/admin/products");
    } catch (err) {
      toast.error(err.message || "Could not delete product.");
      setDeleting(false);
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <AdminPageHeader
        title={`Edit: ${product.name}`}
        description={`SKU: ${product.sku}`}
        actions={
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" shape="rounded">
              <Link href="/admin/products">
                <ArrowLeft className="size-4" />
                <span>Back</span>
              </Link>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="rounded"
              disabled={deleting}
              onClick={handleDelete}
              className="border-secondary-200 text-secondary-600 hover:bg-secondary-50"
            >
              <Trash2 className="size-4" />
              <span>{deleting ? "Deleting…" : "Delete"}</span>
            </Button>
          </div>
        }
      />

      {error && (
        <FormAlert variant="error" message={error} onClose={() => setError("")} />
      )}

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 sm:p-8"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="ep-name">Product Name</Label>
            <Input id="ep-name" name="name" required defaultValue={product.name} className="mt-1.5 rounded-lg" />
          </div>

          <div>
            <Label htmlFor="ep-sku">SKU</Label>
            <Input id="ep-sku" name="sku" required defaultValue={product.sku} className="mt-1.5 rounded-lg uppercase" />
          </div>

          <div>
            <Label htmlFor="ep-cat">Category</Label>
            <select
              id="ep-cat"
              name="categorySlug"
              defaultValue={product.categorySlug}
              className="mt-1.5 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
            >
              {categories.map((cat) => (
                <option key={cat.id || cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-4">
          <div>
            <Label htmlFor="ep-r">Bundle Base (₦)</Label>
            <Input id="ep-r" name="retailPrice" type="number" required defaultValue={product.retailPrice} className="mt-1.5 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="ep-w">Wholesale (₦)</Label>
            <Input id="ep-w" name="wholesalePrice" type="number" required defaultValue={product.wholesalePrice} className="mt-1.5 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="ep-b">Bundle Size (pcs)</Label>
            <Input id="ep-b" name="bundleSize" type="number" min="1" defaultValue={product.bundleSize || 10} className="mt-1.5 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="ep-m">MOQ</Label>
            <Input id="ep-m" name="moq" type="number" min="1" defaultValue={product.moq || 1} className="mt-1.5 rounded-lg" />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <Label htmlFor="ep-stock">Total Stock</Label>
            <Input id="ep-stock" name="totalStock" type="number" min="0" defaultValue={product.totalStock ?? 0} className="mt-1.5 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="ep-stock-status">Stock Status</Label>
            <select
              id="ep-stock-status"
              name="stockStatus"
              defaultValue={product.stockStatus || "In Stock"}
              className="mt-1.5 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
            >
              <option>In Stock</option>
              <option>Low Stock</option>
              <option>Out of Stock</option>
            </select>
          </div>
          <div>
            <Label htmlFor="ep-s">Publish Status</Label>
            <select
              id="ep-s"
              name="status"
              defaultValue={product.status || "Active"}
              className="mt-1.5 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
            >
              <option>Active</option>
              <option>Draft</option>
              <option>Archived</option>
            </select>
          </div>
        </div>

        <div>
          <Label htmlFor="ep-badge">Badge (optional)</Label>
          <Input id="ep-badge" name="badge" defaultValue={product.badge || ""} placeholder="e.g. New Arrival, Fast Seller" className="mt-1.5 rounded-lg" />
        </div>

        <div>
          <Label htmlFor="ep-d">Description</Label>
          <Textarea id="ep-d" name="description" defaultValue={product.description || ""} className="mt-1.5 rounded-lg" />
        </div>

        <ImageUploader
          id="ep-image"
          label="Replace Primary Photo (optional)"
          hint={product.images?.[0] ? "Leave empty to keep the current photo." : "Upload a photo."}
          value={imageUpload}
          onChange={setImageUpload}
          aspectClass="aspect-[4/3] max-w-sm"
        />

        <div className="flex gap-3">
          <Button type="submit" shape="rounded" disabled={saving}>
            {saving ? "Saving…" : "Save Changes"}
          </Button>
          <Button type="button" variant="outline" shape="rounded" onClick={() => router.push("/admin/products")}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
