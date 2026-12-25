"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { uploadCatalogImageToCloudinary } from "@/lib/upload-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { slugify } from "@/lib/format";
import { colorTokens } from "@/styles/colors";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { ImageUploader } from "@/components/ui/image-uploader";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function NewProductPage() {
  const router = useRouter();
  const { categories: mockCategories, addProduct } = useAdminStore();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [categories, setCategories] = useState(liveApi ? [] : mockCategories);
  const [imageUpload, setImageUpload] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!liveApi) return;
    adminApi
      .getCategories()
      .then((res) => setCategories(res?.data || []))
      .catch(() => setCategories(mockCategories));
  }, [liveApi, mockCategories]);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") || "").trim();
    const categorySlug = String(form.get("categorySlug") || "");
    const matchedCat = categories.find((cat) => cat.slug === categorySlug);

    const basePayload = {
      slug: slugify(name),
      name,
      sku: String(form.get("sku") || "").trim().toUpperCase(),
      categorySlug,
      categoryName: matchedCat?.name || categorySlug,
      subcategory: String(form.get("subcategory") || "General"),
      collections: ["new-arrivals"],
      retailPrice: Number(form.get("retailPrice")) || 0,
      wholesalePrice: Number(form.get("wholesalePrice")) || 0,
      moq: Number(form.get("moq")) || 6,
      bundleSize: Number(form.get("bundleSize")) || 10,
      sizes: ["S", "M", "L"],
      colors: [{ name: "Assorted", hex: colorTokens.primary[500] }],
      images: ["/images/cat-kids-wear.jpg"],
      imagePublicIds: [],
      badge: "New Arrival",
      stockStatus: "In Stock",
      totalStock: Number(form.get("totalStock")) || 20,
      description: String(form.get("description") || "").trim(),
      status: "Active",
    };

    if (!liveApi) {
      addProduct(basePayload);
      toast.success("Product created");
      router.push("/admin/products");
      return;
    }

    setSubmitting(true);
    try {
      const token = await getValidAccessToken();
      if (!token) {
        toast.error("Please sign in as an admin first.");
        return;
      }

      if (imageUpload?.file) {
        const uploaded = await uploadCatalogImageToCloudinary(imageUpload.file, {
          purpose: "product",
          accessToken: token,
        });
        basePayload.images = [uploaded.secureUrl];
        basePayload.imagePublicIds = [uploaded.publicId];
      }

      await adminApi.createProduct(basePayload, token);
      toast.success("Product published & storefront updated!");
      router.push("/admin/products");
    } catch (err) {
      toast.error(err.message || "Could not create product.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <AdminPageHeader
        title="Add New Product"
        description="Create a new wholesale bundle product with automatic Cloudinary compression."
      />
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 sm:p-8"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="np-name">Product Name</Label>
            <Input id="np-name" name="name" required className="mt-2 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="np-sku">SKU</Label>
            <Input id="np-sku" name="sku" required placeholder="HMD-KD-901" className="mt-2 rounded-lg uppercase" />
          </div>
          <div>
            <Label htmlFor="np-cat">Category</Label>
            <select
              id="np-cat"
              name="categorySlug"
              required
              className="mt-2 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm"
            >
              {categories.map((cat) => (
                <option key={cat.id || cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="np-retail">Bundle Base Price (₦)</Label>
            <Input id="np-retail" name="retailPrice" type="number" required defaultValue="18000" className="mt-2 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="np-ws">Wholesale Unit Price (₦)</Label>
            <Input id="np-ws" name="wholesalePrice" type="number" required defaultValue="13500" className="mt-2 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="np-bundle">Pieces per Bundle</Label>
            <Input id="np-bundle" name="bundleSize" type="number" defaultValue="10" className="mt-2 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="np-stock">Initial Stock Qty</Label>
            <Input id="np-stock" name="totalStock" type="number" defaultValue="40" className="mt-2 rounded-lg" />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="np-desc">Description</Label>
            <Textarea id="np-desc" name="description" required className="mt-2 rounded-lg" />
          </div>
        </div>

        <ImageUploader
          id="np-image"
          label="Product Photo"
          hint="Auto-compressed to WebP before uploading to Cloudinary"
          value={imageUpload}
          onChange={setImageUpload}
          aspectClass="aspect-[4/3] max-w-sm"
        />

        <div className="flex gap-3">
          <Button type="submit" shape="rounded" disabled={submitting}>
            {submitting ? "Publishing..." : "Save Product"}
          </Button>
          <Button
            type="button"
            variant="outline"
            shape="rounded"
            onClick={() => router.push("/admin/products")}
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
