"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { ArrowRight, Loader2, Minus, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { getUnitMeta } from "@/services";
import { formatNaira } from "@/lib/format";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";

const ADD_REASONS = [
  { value: "supplier_shipment", label: "New supplier shipment" },
  { value: "restock", label: "Restock from warehouse" },
  { value: "customer_return", label: "Customer return" },
  { value: "other", label: "Other" },
];

const REMOVE_REASONS = [
  { value: "damaged_loss", label: "Damaged or missing" },
  { value: "sample_giveaway", label: "Sample or giveaway" },
  { value: "manual_sale", label: "Off-system sale" },
  { value: "other", label: "Other" },
];

const SET_REASONS = [
  { value: "stocktake_count", label: "Physical count" },
  { value: "opening_stock", label: "Initial count" },
  { value: "system_correction", label: "System correction" },
  { value: "other", label: "Other" },
];

const DATE_LABELS = {
  supplier_shipment: "Date received",
  restock: "Date restocked",
  customer_return: "Date returned",
  damaged_loss: "Date discovered",
  sample_giveaway: "Date given out",
  manual_sale: "Date sold",
  stocktake_count: "Date counted",
  opening_stock: "Date recorded",
  system_correction: "Date corrected",
};

function getDateLabel(tab, direction, reason) {
  if (DATE_LABELS[reason]) return DATE_LABELS[reason];
  if (tab === "set") return "Date updated";
  return direction === "remove" ? "Date removed" : "Date added";
}

function getTodayDate() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function toLocalNoonIso(date) {
  if (!date) return null;
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return new Date(`${y}-${m}-${day}T12:00:00`).toISOString();
}

export function UpdateStockModal({ product, onClose, onSaved }) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [tab, setTab] = useState("adjust"); // "adjust" | "set"
  const [direction, setDirection] = useState("add"); // "add" | "remove"
  const [qtyInput, setQtyInput] = useState("");
  const [exactInput, setExactInput] = useState("");
  const [reason, setReason] = useState("supplier_shipment");
  const [stockDate, setStockDate] = useState(() => getTodayDate());
  const [unitCost, setUnitCost] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!product) return;
    const current = Math.max(0, Number(product.totalStock ?? product.onHand ?? 0));
    setTab("adjust");
    setDirection("add");
    setQtyInput("");
    setExactInput(String(current));
    setReason("supplier_shipment");
    setStockDate(getTodayDate());
    setUnitCost("");
    setNote("");
    setError("");
  }, [product]);

  if (!product) return null;

  const meta = getUnitMeta(product);
  const currentStock = Math.max(0, Number(product.totalStock ?? product.onHand ?? 0));
  const unitSingular = meta.labelLower || "unit";
  const unitPlural = meta.pluralLower || "units";

  const reasonOptions =
    tab === "set"
      ? SET_REASONS
      : direction === "add"
        ? ADD_REASONS
        : REMOVE_REASONS;

  const showUnitCost = ["supplier_shipment", "restock", "opening_stock"].includes(reason);
  const showNote = reason === "other";

  const qtyNum = Math.max(0, Math.floor(Number(qtyInput) || 0));
  const hasChangeInput =
    tab === "adjust" ? qtyInput.trim() !== "" && qtyNum > 0 : exactInput.trim() !== "";
  const signedDelta =
    tab === "adjust"
      ? direction === "remove"
        ? -qtyNum
        : qtyNum
      : Math.floor(Number(exactInput) || 0) - currentStock;
  const previewAfter =
    tab === "adjust"
      ? currentStock + signedDelta
      : Math.max(0, Math.floor(Number(exactInput) || 0));
  const isInvalidNegative = tab === "adjust" && previewAfter < 0;

  function handleTabChange(nextTab) {
    setTab(nextTab);
    setError("");
    if (nextTab === "set") {
      setReason("stocktake_count");
    } else {
      setReason(direction === "add" ? "supplier_shipment" : "damaged_loss");
    }
  }

  function handleDirectionChange(nextDir) {
    setDirection(nextDir);
    setError("");
    setReason(nextDir === "add" ? "supplier_shipment" : "damaged_loss");
    if (nextDir === "remove") setUnitCost("");
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (tab === "adjust") {
      if (qtyNum <= 0) {
        setError("Enter a quantity greater than 0.");
        return;
      }
      if (previewAfter < 0) {
        setError(`Only ${currentStock} ${unitPlural} are currently available.`);
        return;
      }
    } else if (exactInput.trim() === "" || Number(exactInput) < 0) {
      setError("Enter a valid count (0 or higher).");
      return;
    }

    if (showNote && !note.trim()) {
      setError("Please describe the reason before saving.");
      return;
    }

    if (!liveApi) {
      toast.info("Live API is required to log inventory updates.");
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      if (!token) {
        setError("Your session expired. Sign in again.");
        return;
      }
      const cleanUnitCost =
        showUnitCost && unitCost.trim() !== "" && Number(unitCost) >= 0
          ? Number(unitCost)
          : null;

      const payload = {
        mode: tab,
        ...(tab === "adjust" ? { delta: signedDelta } : { newStock: previewAfter }),
        reason,
        note: showNote ? note.trim() : "",
        stockDate: toLocalNoonIso(stockDate),
        unitCost: cleanUnitCost,
      };
      const res = await adminApi.adjustProductStock(product._id || product.id, payload, token);
      const updated = res?.data?.product;
      const crossed = res?.data?.crossedLowStock;
      toast.success(
        signedDelta === 0
          ? "No change recorded."
          : `Inventory updated: ${currentStock} → ${previewAfter} ${unitPlural} (${signedDelta > 0 ? `+${signedDelta}` : signedDelta})`
      );
      if (crossed) {
        toast.warning(
          `Low stock alert: ${crossed.productName} is now at ${crossed.after} (threshold: ${crossed.threshold}).`
        );
      }
      onSaved?.(updated);
      onClose?.();
    } catch (err) {
      const msg = err?.message || "Could not update stock.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <DialogPrimitive.Root
      open={Boolean(product)}
      onOpenChange={(open) => {
        if (!open && !saving) onClose?.();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.28)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,430px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0 sm:shadow-2xl">
          <form onSubmit={handleSubmit}>
            {/* Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[#E8EEF5] px-5 py-4">
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-base font-semibold text-[#0D1A3D]">
                  Update Stock
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 truncate text-xs text-[#64748B]">
                  {product.name || product.productName}
                  {product.sku ? ` · ${product.sku}` : ""}
                </DialogPrimitive.Description>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                aria-label="Close modal"
                className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0D1A3D] disabled:opacity-50"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="space-y-4 p-5">
              {/* Current Inventory Readout */}
              <div className="flex items-center justify-between rounded-xl bg-[#F4F7FC] px-4 py-2.5 text-xs tabular-nums">
                <span className="font-medium text-[#526379]">Currently on hand</span>
                <strong className="font-display text-sm font-bold text-[#0D1A3D]">
                  {currentStock.toLocaleString("en-NG")} {currentStock === 1 ? unitSingular : unitPlural}
                </strong>
              </div>

              {/* Mode Tabs */}
              <div
                role="tablist"
                aria-label="Update mode"
                className="grid grid-cols-2 gap-1 rounded-xl bg-[#F1F5FA] p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "adjust"}
                  onClick={() => handleTabChange("adjust")}
                  className={`h-9 cursor-pointer rounded-lg text-xs font-semibold transition-colors ${
                    tab === "adjust"
                      ? "bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08)]"
                      : "text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  Add / Remove
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === "set"}
                  onClick={() => handleTabChange("set")}
                  className={`h-9 cursor-pointer rounded-lg text-xs font-semibold transition-colors ${
                    tab === "set"
                      ? "bg-white text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.08)]"
                      : "text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  Set Exact Count
                </button>
              </div>

              {/* Direction (Add / Remove tab only) */}
              {tab === "adjust" && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDirectionChange("add")}
                    className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      direction === "add"
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-[#DCE3EE] bg-white text-[#526379] hover:border-[#9EB0C8]"
                    }`}
                  >
                    <Plus className="size-3.5" />
                    <span>Add</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDirectionChange("remove")}
                    className={`inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                      direction === "remove"
                        ? "border-rose-300 bg-rose-50 text-rose-800"
                        : "border-[#DCE3EE] bg-white text-[#526379] hover:border-[#9EB0C8]"
                    }`}
                  >
                    <Minus className="size-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              )}

              {/* Quantity (full width, one per line) */}
              <div>
                <label
                  htmlFor={tab === "adjust" ? "stock-adj-qty" : "stock-exact-qty"}
                  className="block text-xs font-semibold text-[#0D1A3D]"
                >
                  {tab === "adjust"
                    ? `How many ${unitPlural} to ${direction}?`
                    : `New total ${unitPlural}`}
                </label>
                {tab === "adjust" ? (
                  <input
                    id="stock-adj-qty"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    step="1"
                    required
                    value={qtyInput}
                    onChange={(e) => setQtyInput(e.target.value)}
                    placeholder="e.g. 20"
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                  />
                ) : (
                  <input
                    id="stock-exact-qty"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    required
                    value={exactInput}
                    onChange={(e) => setExactInput(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-base font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                  />
                )}

                {hasChangeInput && (
                  <div
                    className={`mt-2 flex items-center justify-between rounded-lg px-3 py-1.5 text-xs tabular-nums ${
                      isInvalidNegative
                        ? "bg-rose-50 text-rose-700"
                        : "bg-[#F8FAFC] text-[#475569]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <span>{currentStock}</span>
                      <ArrowRight className="size-3 text-[#94A3B8]" />
                      <strong className={isInvalidNegative ? "text-rose-700" : "text-[#0D1A3D]"}>
                        {previewAfter} {unitPlural}
                      </strong>
                    </span>
                    {signedDelta !== 0 && (
                      <span
                        className={`font-bold ${
                          signedDelta > 0 ? "text-emerald-700" : "text-rose-700"
                        }`}
                      >
                        {signedDelta > 0 ? `+${signedDelta}` : signedDelta}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Reason (full width — never truncated) */}
              <div>
                <label className="block text-xs font-semibold text-[#0D1A3D]">
                  Reason
                </label>
                <div className="mt-1.5">
                  <Select
                    value={reason}
                    onValueChange={setReason}
                    size="md"
                    popoverWidth="trigger"
                    className="h-11 w-full rounded-xl"
                    options={reasonOptions}
                  />
                </div>
              </div>

              {/* Date (full width, custom calendar picker) */}
              <div>
                <label
                  htmlFor="stock-movement-date"
                  className="block text-xs font-semibold text-[#0D1A3D]"
                >
                  {getDateLabel(tab, direction, reason)}
                </label>
                <div className="mt-1.5">
                  <DatePicker
                    id="stock-movement-date"
                    value={stockDate}
                    onChange={(next) => {
                      if (next) setStockDate(next);
                    }}
                    maxDate={getTodayDate()}
                    clearable={false}
                    className="h-11 rounded-xl border-[#DCE3EE] bg-[#F8FAFC] px-3.5 text-sm font-medium text-[#0D1A3D] shadow-none hover:border-[#9EB0C8] focus:border-[#0D1A3D] focus:bg-white focus:ring-[#0D1A3D]/10"
                  />
                </div>
              </div>

              {/* Optional Unit Cost (only for incoming stock reasons, full width) */}
              {showUnitCost && (
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="stock-unit-cost"
                      className="text-xs font-semibold text-[#0D1A3D]"
                    >
                      Cost per {unitSingular} (₦){" "}
                      <span className="font-normal text-[#64748B]">(optional)</span>
                    </label>
                    {unitCost.trim() !== "" &&
                      Number(unitCost) > 0 &&
                      Math.abs(signedDelta) > 0 && (
                        <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
                          Total: {formatNaira(Number(unitCost) * Math.abs(signedDelta))}
                        </span>
                      )}
                  </div>
                  <div className="relative mt-1.5">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#64748B]">
                      ₦
                    </span>
                    <input
                      id="stock-unit-cost"
                      type="number"
                      inputMode="numeric"
                      min="0"
                      step="1"
                      value={unitCost}
                      onChange={(e) => setUnitCost(e.target.value)}
                      placeholder="e.g. 12500"
                      className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-8 pr-3.5 text-sm font-semibold text-[#0D1A3D] tabular-nums focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                    />
                  </div>
                </div>
              )}

              {/* Note (only shown when Reason is "Other") */}
              {showNote && (
                <div>
                  <label
                    htmlFor="stock-movement-note"
                    className="block text-xs font-semibold text-[#0D1A3D]"
                  >
                    Brief explanation <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="stock-movement-note"
                    rows={2}
                    required
                    maxLength={400}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Describe why this quantity changed…"
                    className="mt-1.5 w-full resize-none rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] px-3.5 py-2.5 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10"
                  />
                </div>
              )}

              {error && (
                <p className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800">
                  {error}
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2.5 border-t border-[#E8EEF5] bg-[#FAFBFD] px-5 py-3.5">
              <button
                type="button"
                disabled={saving}
                onClick={onClose}
                className="inline-flex h-10 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || isInvalidNegative}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-5 text-xs font-semibold text-white hover:bg-[#162857] disabled:opacity-55"
              >
                {saving && <Loader2 className="size-3.5 animate-spin" />}
                <span>
                  {tab === "set"
                    ? "Save Count"
                    : direction === "remove"
                      ? qtyNum > 0
                        ? `Remove ${qtyNum} ${qtyNum === 1 ? unitSingular : unitPlural}`
                        : `Remove ${unitPlural}`
                      : qtyNum > 0
                        ? `Add ${qtyNum} ${qtyNum === 1 ? unitSingular : unitPlural}`
                        : `Add ${unitPlural}`}
                </span>
              </button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
