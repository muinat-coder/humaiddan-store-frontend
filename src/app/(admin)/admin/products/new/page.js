"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Loader2 } from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { ProductEditorForm } from "@/components/admin/ProductEditorForm";

function buildDuplicateDraft(src) {
  if (!src) return null;
  const copyName = String(src.name || "").trim();
  return {
    ...src,
    _id: undefined,
    id: undefined,
    slug: "",
    // Leave SKU blank so ProductEditorForm auto-generates a fresh unique SKU
    sku: "",
    name: copyName ? `${copyName} (Copy)` : "",
    status: "Active",
    // Keep image URLs in exact order while clearing Cloudinary publicIds
    // so removing/deleting the duplicate never destroys the original's photos.
    images: Array.isArray(src.images) ? [...src.images] : [],
    imagePublicIds: [],
  };
}

function NewProductInner() {
  const searchParams = useSearchParams();
  const duplicateParam = searchParams.get("duplicate") || "";
  const liveApi = isApiConfigured();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const mockProducts = useAdminStore((state) => state.products);

  const [state, setState] = useState({
    loading: Boolean(duplicateParam),
    draft: null,
    sourceName: "",
    error: "",
  });

  useEffect(() => {
    if (!duplicateParam) {
      setState({ loading: false, draft: null, sourceName: "", error: "" });
      return;
    }

    let active = true;
    setState({ loading: true, draft: null, sourceName: "", error: "" });

    const loadSource = async () => {
      try {
        let src = null;
        if (liveApi) {
          const token = await getValidAccessToken();
          if (!token) throw new Error("Session expired. Please sign in again.");
          const res = await adminApi.getProductByIdAdmin(duplicateParam, token);
          src = res?.data || null;
        } else {
          src =
            mockProducts.find(
              (p) =>
                p.slug === duplicateParam ||
                p.id === duplicateParam ||
                p._id === duplicateParam
            ) || null;
        }
        if (!src) throw new Error("Original product could not be found.");
        if (!active) return;
        setState({
          loading: false,
          draft: buildDuplicateDraft(src),
          sourceName: src.name || "product",
          error: "",
        });
      } catch (err) {
        if (!active) return;
        setState({
          loading: false,
          draft: null,
          sourceName: "",
          error: err?.message || "Could not load product to duplicate.",
        });
      }
    };

    void loadSource();
    return () => {
      active = false;
    };
  }, [duplicateParam, liveApi, getValidAccessToken, mockProducts]);

  if (state.loading) {
    return (
      <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-2 text-xs font-medium text-[#64748B]">
        <Loader2 className="size-5 animate-spin text-[#0D1A3D]" />
        <span>Copying product details and photos…</span>
      </div>
    );
  }

  if (state.error) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center">
        <p className="text-sm font-semibold text-rose-800">{state.error}</p>
        <Link
          href="/admin/products"
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
        >
          <ArrowLeft className="size-3.5" />
          <span>Back to Products</span>
        </Link>
      </div>
    );
  }

  return (
    <ProductEditorForm
      key={duplicateParam ? `dup-${duplicateParam}` : "new"}
      mode="create"
      initialProduct={state.draft}
      duplicateSourceName={state.sourceName}
    />
  );
}

export default function NewProductPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40dvh] items-center justify-center text-xs text-[#64748B]">
          Loading product editor…
        </div>
      }
    >
      <NewProductInner />
    </Suspense>
  );
}
