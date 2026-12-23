"use client";

import { useRouter } from "next/navigation";
import { UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { slugify } from "@/lib/format";
import { colorTokens } from "@/styles/colors";
import { AdminPageHeader } from "@/components/admin/AdminWidgets";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

export default function NewProductPage() {
  const router = useRouter();
  const addProduct = useAdminStore((state) => state.addProduct);

  function handleSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name"));
    const categorySlug = String(form.get("categorySlug"));
    const names = {
      kids: "Kids' Wear",
      women: "Women's Wear",
      men: "Men's Wear",
      shoes: "Shoes & Footwear",
      bags: "Bags & Purses",
      accessories: "Fashion Accessories",
    };

    addProduct({
      slug: slugify(name),
      name,
      sku: String(form.get("sku")),
      categorySlug,
      categoryName: names[categorySlug] || "Kids' Wear",
      subcategory: String(form.get("subcategory") || "General"),
      collections: ["new-arrivals"],
      retailPrice: Number(form.get("retailPrice")) || 0,
      wholesalePrice: Number(form.get("wholesalePrice")) || 0,
      moq: Number(form.get("moq")) || 6,
      sizes: ["S", "M", "L"],
      colors: [{ name: "Deep Royal Navy", hex: colorTokens.primary[500] }],
      images: ["/images/cat-kids-wear.jpg"],
      badge: "New Arrival",
      stockStatus: "In Stock",
      totalStock: Number(form.get("totalStock")) || 20,
      description: String(form.get("description")),
      status: "Active",
    });
    toast.success("Product created (simulated)");
    router.push("/admin/products");
  }

  return (
    <div className="max-w-3xl">
      <AdminPageHeader
        title="Add New Product"
        description="Create a new wholesale bundle product inside mock local storage."
      />
      <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-gray-300 bg-white p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="np-name">Product Name</Label>
            <Input id="np-name" name="name" required className="mt-2 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="np-sku">SKU</Label>
            <Input id="np-sku" name="sku" required placeholder="HMD-KD-901" className="mt-2 rounded-lg" />
          </div>
          <div>
            <Label htmlFor="np-cat">Category</Label>
            <select id="np-cat" name="categorySlug" className="mt-2 h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm">
              <option value="kids">Kids&apos; Wear</option>
              <option value="women">Women&apos;s Wear</option>
              <option value="men">Men&apos;s Wear</option>
              <option value="shoes">Shoes &amp; Footwear</option>
              <option value="bags">Bags &amp; Purses</option>
              <option value="accessories">Fashion Accessories</option>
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
            <Label htmlFor="np-moq">Wholesale MOQ</Label>
            <Input id="np-moq" name="moq" type="number" defaultValue="6" className="mt-2 rounded-lg" />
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

        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-primary-500/25 bg-primary-50 px-6 py-8 text-center">
          <UploadCloud className="h-7 w-7 text-primary-500" />
          <p className="mt-2 text-sm font-semibold text-primary-500">Product Media (Simulated Upload UI)</p>
          <p className="text-xs text-gray-600">Cloudinary integration will be connected in Stage 2.</p>
        </div>

        <div className="flex gap-3">
          <Button type="submit" shape="rounded">Save Product</Button>
          <Button type="button" variant="outline" shape="rounded" onClick={() => router.push("/admin/products")}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
