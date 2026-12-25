"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { ProductEditorForm } from "@/components/admin/ProductEditorForm";
import { Button } from "@/components/ui/button";

export default function AdminEditProductPage() {
  const { id } = useParams();
  const mockProducts = useAdminStore((state) => state.products);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [product, setProduct] = useState(
    liveApi ? null : mockProducts.find((p) => p.id === id || p.slug === id) || null
  );
  const [loading, setLoading] = useState(liveApi);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!liveApi || !id) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const prodRes = await adminApi.getProductByIdAdmin(id, token);
        if (active) setProduct(prodRes?.data || null);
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
    return (
      <div className="space-y-5">
        <div className="h-20 animate-pulse rounded-2xl bg-white" />
        <div className="h-96 animate-pulse rounded-2xl border border-[#E3EAF4] bg-white" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="rounded-2xl border border-[#E3EAF4] bg-white p-10 text-center">
        <p className="font-display text-base font-semibold text-[#0D1A3D]">
          {error || "Product not found."}
        </p>
        <Button asChild variant="outlineWhite" size="sm" shape="pill" className="mt-5">
          <Link href="/admin/products">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Products</span>
          </Link>
        </Button>
      </div>
    );
  }

  return <ProductEditorForm mode="edit" initialProduct={product} />;
}
