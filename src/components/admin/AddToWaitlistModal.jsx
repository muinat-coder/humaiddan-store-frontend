"use client";

import { useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertTriangle, Bell, Loader2, Package, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { CustomerLookupInput } from "@/components/admin/CustomerLookupInput";
import { Select } from "@/components/ui/select";

function buildWaitlistProductOption(p) {
  const status = String(p.stockStatus || "In Stock");
  const badges = [];
  if (status === "Coming Soon") {
    badges.push({
      label: "Coming Soon",
      className: "bg-[#EEF2FA] text-[#233A68] ring-1 ring-inset ring-[#C9D6EC]",
    });
  } else if (status === "Out of Stock" || Number(p.totalStock) === 0) {
    badges.push({
      label: "Out of stock",
      className: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    });
  } else if (status === "Low Stock") {
    badges.push({
      label: "Low stock",
      className: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
    });
  } else {
    badges.push({
      label: "In stock",
      className: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    });
  }

  return {
    value: p._id || p.id,
    label: p.name || "Product",
    description: [p.sku, p.categoryName].filter(Boolean).join(" · ") || "Product",
    image: Array.isArray(p.images) ? p.images[0] || "" : "",
    badges,
  };
}

export function AddToWaitlistModal({
  open,
  onOpenChange,
  fixedProduct = null, // { id, name, sku, image, stockStatus }
  onAdded,
}) {
  const liveApi = isApiConfigured();
  const getValidAccessToken = useSessionStore((s) => s.getValidAccessToken);

  const [catalog, setCatalog] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [pickedProductId, setPickedProductId] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [newCustomerDraft, setNewCustomerDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const activeProductId = fixedProduct?.id || pickedProductId;

  useEffect(() => {
    if (!open) {
      setPickedProductId("");
      setSelectedCustomer(null);
      setNewCustomerDraft(null);
      setError("");
      setSaving(false);
      return;
    }
    if (fixedProduct?.id || !liveApi) return;

    let active = true;
    setLoadingCatalog(true);
    (async () => {
      try {
        const token = await getValidAccessToken();
        const res = token
          ? await adminApi.getProductsAdmin(token)
          : await adminApi.getProducts();
        if (!active) return;
        const rows = (res?.data || []).filter((p) => p.status !== "Archived");
        // Prioritize Coming Soon and Out of Stock products at the top
        rows.sort((a, b) => {
          const rank = (p) => {
            if (p.stockStatus === "Coming Soon") return 0;
            if (p.stockStatus === "Out of Stock" || Number(p.totalStock) === 0) return 1;
            if (p.stockStatus === "Low Stock") return 2;
            return 3;
          };
          const diff = rank(a) - rank(b);
          if (diff !== 0) return diff;
          return String(a.name || "").localeCompare(String(b.name || ""));
        });
        setCatalog(rows);
      } catch {
        if (active) setError("Could not load products.");
      } finally {
        if (active) setLoadingCatalog(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [open, fixedProduct?.id, liveApi, getValidAccessToken]);

  const productOptions = useMemo(
    () => catalog.map(buildWaitlistProductOption),
    [catalog]
  );

  const selectedProductObj = useMemo(() => {
    if (fixedProduct) return fixedProduct;
    return catalog.find((p) => (p._id || p.id) === pickedProductId) || null;
  }, [fixedProduct, catalog, pickedProductId]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!activeProductId) {
      setError("Choose a product for the waitlist first.");
      return;
    }

    if (!selectedCustomer && !newCustomerDraft) {
      setError("Search and pick an existing customer, or add a new customer.");
      return;
    }

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let payload;
    if (selectedCustomer) {
      const cleanPhone = String(selectedCustomer.phone || "").trim();
      const cleanEmail = String(selectedCustomer.email || "").trim().toLowerCase();
      const hasValidPhone = cleanPhone.replace(/\D/g, "").length >= 7;
      const hasValidEmail = Boolean(cleanEmail && EMAIL_RE.test(cleanEmail));
      if (!hasValidPhone && !hasValidEmail) {
        setError(
          "Selected customer does not have a valid phone number or email on file. Add them as a new entry with contact details."
        );
        return;
      }
      payload = {
        userId: selectedCustomer.userId || "",
        name: String(selectedCustomer.name || "").trim(),
        phone: hasValidPhone ? cleanPhone : "",
        email: hasValidEmail ? cleanEmail : "",
      };
    } else {
      const fullName = [
        newCustomerDraft.title,
        newCustomerDraft.firstName,
        newCustomerDraft.lastName,
      ]
        .filter(Boolean)
        .join(" ")
        .trim();
      const cleanPhone = String(newCustomerDraft.phone || "").trim();
      const cleanEmail = String(newCustomerDraft.email || "").trim().toLowerCase();
      const hasPhoneInput = Boolean(cleanPhone);
      const hasValidPhone = cleanPhone.replace(/\D/g, "").length >= 7;
      if (!hasPhoneInput && !cleanEmail) {
        setError("Enter a phone number or an email address.");
        return;
      }
      if (hasPhoneInput && !hasValidPhone) {
        setError("Enter a valid phone number (at least 7 digits).");
        return;
      }
      if (cleanEmail && !EMAIL_RE.test(cleanEmail)) {
        setError("Enter a valid email address.");
        return;
      }
      payload = {
        name: fullName,
        phone: hasValidPhone ? cleanPhone : "",
        email: cleanEmail,
      };
    }

    if (!liveApi) {
      toast.info("Live API is required to add shoppers to the waitlist.");
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      if (!token) {
        setError("Your session expired. Sign in again.");
        return;
      }
      const res = await adminApi.addProductAlert(activeProductId, payload, token);
      if (res?.alreadySubscribed) {
        setError(res?.message || "This shopper is already on the waitlist.");
        toast.info(res?.message || "Already on the waitlist.");
        return;
      }
      toast.success(res?.message || "Added customer to product waitlist!");
      onAdded?.({
        alert: res?.data,
        product: res?.product || selectedProductObj,
      });
      onOpenChange?.(false);
    } catch (err) {
      const msg = err?.message || "Could not add customer to waitlist.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!saving) onOpenChange?.(next);
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.28)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[88vh] sm:w-[min(94vw,520px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:shadow-2xl">
          <form
            noValidate
            autoComplete="off"
            data-lpignore="true"
            data-1p-ignore="true"
            data-form-type="other"
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col"
          >
            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#E8EEF5] bg-gradient-to-r from-[#F6F9FE] via-white to-[#FEFBF3] px-5 py-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B] shadow-2xs">
                  <UserPlus className="size-4.5" strokeWidth={2} />
                </span>
                <div className="min-w-0">
                  <DialogPrimitive.Title className="font-display text-[15.5px] font-semibold text-[#0D1A3D]">
                    Add Customer to Waitlist
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="mt-0.5 truncate text-xs text-[#64748B]">
                    {fixedProduct?.name
                      ? `For ${fixedProduct.name}`
                      : "Pick a product and assign an existing or new shopper."}
                  </DialogPrimitive.Description>
                </div>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => onOpenChange?.(false)}
                aria-label="Close modal"
                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#E8EEF5] hover:text-[#0D1A3D] disabled:opacity-50"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
              {/* Product Context or Searchable Picker */}
              {fixedProduct ? (
                <div className="flex items-center gap-3 rounded-xl border border-[#E3EAF4] bg-[#F8FAFC] p-3">
                  <div className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ring-1 ring-[#DCE3EE]">
                    {fixedProduct.image ? (
                      <img
                        src={getCloudinaryUrl(fixedProduct.image, "thumb")}
                        alt={fixedProduct.name || "Product"}
                        className="size-full object-cover object-[50%_18%]"
                      />
                    ) : (
                      <Package className="size-4 text-[#94A3B8]" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-[13px] font-semibold text-[#0D1A3D]">
                      {fixedProduct.name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#64748B]">
                      {[fixedProduct.sku, fixedProduct.stockStatus].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-200">
                    <Bell className="size-3" />
                    <span>Waitlist</span>
                  </span>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-[#0D1A3D]">
                    Product <span className="text-rose-500">*</span>
                  </label>
                  <div className="mt-1.5">
                    <Select
                      value={pickedProductId}
                      onValueChange={(val) => {
                        setPickedProductId(val);
                        setError("");
                      }}
                      searchable
                      size="md"
                      popoverWidth="trigger"
                      placeholder={
                        loadingCatalog ? "Loading products…" : "Search and select a product…"
                      }
                      searchPlaceholder="Search product name or SKU…"
                      className="h-11 w-full rounded-xl"
                      options={productOptions}
                    />
                  </div>
                </div>
              )}

              {/* Reused Best-in-Class Customer Lookup & Inline Creation */}
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#0D1A3D]">
                  Customer <span className="text-rose-500">*</span>
                </label>
                <p className="text-[11.5px] text-[#64748B]">
                  Search existing accounts and past guests, or add a brand-new walk-in / WhatsApp shopper.
                </p>
                <div className="pt-0.5">
                  <CustomerLookupInput
                    autoFocus={false}
                    allowCreate={true}
                    value={selectedCustomer}
                    newCustomerDraft={newCustomerDraft}
                    onSelectExisting={(cust) => {
                      setSelectedCustomer(cust);
                      setNewCustomerDraft(null);
                      setError("");
                    }}
                    onSelectNewDraft={(draft) => {
                      setSelectedCustomer(null);
                      setNewCustomerDraft(draft);
                      setError("");
                    }}
                    onClear={() => {
                      setSelectedCustomer(null);
                      setNewCustomerDraft(null);
                      setError("");
                    }}
                  />
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
                >
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-600" />
                  <span>{error}</span>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-[#E8EEF5] bg-[#FAFBFD] px-5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3 sm:py-3.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => onOpenChange?.(false)}
                className="inline-flex h-10 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-55"
              >
                {saving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <UserPlus className="size-3.5" />
                )}
                <span>Add to Waitlist</span>
              </button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
