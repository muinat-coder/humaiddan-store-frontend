"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Check,
  ClipboardList,
  Copy,
  Download,
  Loader2,
  Minus,
  Plus,
  Printer,
  Scissors,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  generateOrderDeliveryBatchPdfBlob,
  renderPdfBlobToPngBlobs,
  triggerBlobDownload,
} from "@/lib/receipt-pdf";
import { Button } from "@/components/ui/button";

function getOrderId(order) {
  return String(order?.id || order?.orderRef || order?._id || "");
}

function buildPickList(expandedOrders) {
  const map = new Map();
  for (const order of expandedOrders) {
    const items = Array.isArray(order?.items) ? order.items : [];
    for (const item of items) {
      const unitType = String(item?.unitType || "bundle").toLowerCase();
      const key = `${item?.sku || item?.productId || item?.name}::${unitType}::${item?.size || ""}::${item?.color || ""}`;
      const qty = Number(item?.quantity || item?.qty || 1);
      const bundleSize = unitType === "bundle" ? Number(item?.bundleSize || 10) : 1;
      const existing = map.get(key);
      if (existing) {
        existing.qty += qty;
        if (unitType !== "bale") existing.pieces += Number(item?.totalPieces) || qty * bundleSize;
        existing.orders.add(getOrderId(order));
      } else {
        map.set(key, {
          key,
          name: item?.name || "Product item",
          sku: item?.sku || "",
          unitType,
          baleSizeLabel: item?.baleSizeLabel || "",
          size: item?.size || "",
          color: item?.color || "",
          qty,
          pieces: unitType === "bale" ? 0 : Number(item?.totalPieces) || qty * bundleSize,
          orders: new Set([getOrderId(order)]),
        });
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}

function formatPickUnit(entry) {
  if (entry.unitType === "bale") return `${entry.qty} ${entry.qty === 1 ? "bale" : "bales"}`;
  if (entry.unitType === "piece") return `${entry.qty} ${entry.qty === 1 ? "piece" : "pieces"}`;
  return `${entry.qty} ${entry.qty === 1 ? "bundle" : "bundles"} (${entry.pieces} pieces)`;
}

export function ShippingSlipsPrintModal({
  open,
  onOpenChange,
  orders = [],
  initialTab = "sheets",
}) {
  const [tab, setTab] = useState(initialTab);
  const [perPage, setPerPage] = useState(6); // 6 (2x3) or 8 (2x4)
  const [copies, setCopies] = useState({});
  const [previewPages, setPreviewPages] = useState([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [pdfCache, setPdfCache] = useState(null);
  const [checkedKeys, setCheckedKeys] = useState({});
  const [copiedList, setCopiedList] = useState(false);

  const runRef = useRef(0);
  const urlsRef = useRef([]);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setCopies((prev) => {
        const next = {};
        for (const o of orders) {
          const id = getOrderId(o);
          next[id] = prev[id] || 1;
        }
        return next;
      });
    } else {
      setCheckedKeys({});
      setCopiedList(false);
    }
  }, [open, orders, initialTab]);

  const expandedOrders = useMemo(() => {
    const out = [];
    for (const order of orders) {
      const id = getOrderId(order);
      const count = Math.max(1, Math.min(8, Number(copies[id]) || 1));
      for (let i = 0; i < count; i += 1) {
        out.push(order);
      }
    }
    return out;
  }, [orders, copies]);

  const totalSlips = expandedOrders.length;
  const totalSheets = Math.max(1, Math.ceil(totalSlips / perPage));
  const openSlots = totalSheets * perPage - totalSlips;

  const pickList = useMemo(() => buildPickList(expandedOrders), [expandedOrders]);

  useEffect(() => {
    const cleanup = () => {
      for (const u of urlsRef.current) URL.revokeObjectURL(u);
      urlsRef.current = [];
    };

    if (!open || expandedOrders.length === 0) {
      cleanup();
      setPreviewPages([]);
      setPdfCache(null);
      setPreviewError("");
      setLoadingPreview(false);
      return cleanup;
    }

    const currentRun = ++runRef.current;
    setLoadingPreview(true);
    setPreviewError("");

    generateOrderDeliveryBatchPdfBlob(expandedOrders, perPage)
      .then(async (pdfEntry) => {
        if (runRef.current !== currentRun) return;
        setPdfCache(pdfEntry);
        const { blobs, totalPages } = await renderPdfBlobToPngBlobs(pdfEntry.blob, {
          scale: 1.35,
          maxPages: 6,
        });
        if (runRef.current !== currentRun) return;
        cleanup();
        const nextUrls = blobs.map((blob) => URL.createObjectURL(blob));
        urlsRef.current = nextUrls;
        setPreviewPages(nextUrls.map((url, idx) => ({ url, pageNum: idx + 1, totalPages })));
        setLoadingPreview(false);
      })
      .catch((err) => {
        if (runRef.current !== currentRun) return;
        setPreviewError(err?.message || "Could not render A4 delivery slip preview.");
        setLoadingPreview(false);
      });

    return () => {
      if (runRef.current === currentRun) runRef.current += 1;
      cleanup();
    };
  }, [open, expandedOrders, perPage]);

  function adjustCopy(id, delta) {
    setCopies((prev) => {
      const nextVal = Math.max(1, Math.min(8, (Number(prev[id]) || 1) + delta));
      return { ...prev, [id]: nextVal };
    });
  }

  async function ensurePdf() {
    if (pdfCache?.blob) return pdfCache;
    return generateOrderDeliveryBatchPdfBlob(expandedOrders, perPage);
  }

  async function handleDownload() {
    try {
      const { blob, filename } = await ensurePdf();
      triggerBlobDownload(blob, filename);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(err?.message || "Could not download PDF.");
    }
  }

  async function handlePrint() {
    try {
      const { blob } = await ensurePdf();
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank", "noopener,noreferrer");
      if (!win) {
        triggerBlobDownload(blob, `Humaiddan-Delivery-Slips-${expandedOrders.length}.pdf`);
        toast.info("Popup blocked - PDF downloaded so you can print directly.");
      }
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      toast.error(err?.message || "Could not open print preview.");
    }
  }

  async function handleCopyPickList() {
    const lines = [
      `Humaiddan Stores Pick List (${expandedOrders.length} slips)`,
      ...pickList.map(
        (entry, i) =>
          `${i + 1}. ${entry.name}${entry.sku ? ` (${entry.sku})` : ""} - ${formatPickUnit(entry)} [${Array.from(entry.orders).join(", ")}]`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedList(true);
      toast.success("Pick list copied!");
      setTimeout(() => setCopiedList(false), 1800);
    } catch {
      toast.error("Could not copy pick list.");
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed top-1/2 left-1/2 z-50 flex max-h-[92dvh] w-[96vw] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_24px_70px_-20px_rgba(13,26,61,0.4)]">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#E6ECF4] bg-[#FBF9F5] px-5 py-4">
            <div>
              <DialogPrimitive.Title className="font-display text-lg font-bold tracking-tight text-[#0D1A3D]">
                Shipping Labels Print Sheet ({perPage} per A4)
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-0.5 text-xs text-[#64748B]">
                {totalSlips} {totalSlips === 1 ? "label" : "labels"} · {totalSheets}{" "}
                A4 {totalSheets === 1 ? "sheet" : "sheets"}
                {openSlots > 0 ? ` (${openSlots} open ${openSlots === 1 ? "slot" : "slots"})` : " (full sheet)"}
                {" · Dashed cut lines included"}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close modal"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Tabs + Layout Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6ECF4] bg-white px-5 py-2.5">
            <div className="inline-flex rounded-full bg-[#F1F5F9] p-1">
              <button
                type="button"
                onClick={() => setTab("sheets")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === "sheets"
                    ? "bg-[#0D1A3D] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0D1A3D]"
                }`}
              >
                <Scissors className="size-3.5" aria-hidden="true" />
                <span>A4 Sheets ({perPage === 8 ? "2×4" : "2×3"})</span>
              </button>
              <button
                type="button"
                onClick={() => setTab("picklist")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  tab === "picklist"
                    ? "bg-[#0D1A3D] text-white shadow-xs"
                    : "text-[#475569] hover:text-[#0D1A3D]"
                }`}
              >
                <ClipboardList className="size-3.5" aria-hidden="true" />
                <span>Pick List ({pickList.length})</span>
              </button>
            </div>

            {tab === "sheets" ? (
              <div className="inline-flex items-center rounded-full border border-[#DCE3EE] bg-[#F8FAFC] p-0.5 text-[11px] font-semibold">
                {[
                  { value: 6, label: "6/A4 (2×3)" },
                  { value: 8, label: "8/A4 (2×4)" },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPerPage(opt.value)}
                    className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
                      perPage === opt.value
                        ? "bg-[#0D1A3D] text-white"
                        : "text-[#475569] hover:text-[#0D1A3D]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void handleCopyPickList()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3 py-1.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]"
              >
                {copiedList ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
                <span>{copiedList ? "Copied" : "Copy list"}</span>
              </button>
            )}
          </div>

          {/* Body */}
          <div className="min-h-0 flex-1 overflow-y-auto bg-[#F4F6FA] p-4 sm:p-5">
            {tab === "sheets" ? (
              <div className="space-y-4">
                {/* Per-order copy steppers */}
                <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                    Copies per order (for multi-bag parcels)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {orders.map((order) => {
                      const id = getOrderId(order);
                      const count = Number(copies[id]) || 1;
                      return (
                        <div
                          key={id}
                          className="inline-flex items-center gap-2 rounded-full border border-[#DCE3EE] bg-[#F8FAFC] py-1 pl-3 pr-1 text-xs"
                        >
                          <span className="font-semibold text-[#0D1A3D]">#{id}</span>
                          <span className="max-w-[110px] truncate text-[#64748B]">
                            {order.customer?.name || "Customer"}
                          </span>
                          <div className="inline-flex items-center rounded-full border border-[#DCE3EE] bg-white">
                            <button
                              type="button"
                              aria-label={`Decrease copies for ${id}`}
                              disabled={count <= 1}
                              onClick={() => adjustCopy(id, -1)}
                              className="flex size-6 cursor-pointer items-center justify-center rounded-l-full text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-35"
                            >
                              <Minus className="size-3" />
                            </button>
                            <span className="min-w-5 text-center text-[11px] font-bold tabular-nums text-[#0D1A3D]">
                              {count}
                            </span>
                            <button
                              type="button"
                              aria-label={`Increase copies for ${id}`}
                              disabled={count >= 8}
                              onClick={() => adjustCopy(id, 1)}
                              className="flex size-6 cursor-pointer items-center justify-center rounded-r-full text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-35"
                            >
                              <Plus className="size-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live PDF Sheet Previews */}
                {loadingPreview ? (
                  <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white p-8 text-sm text-[#64748B]">
                    <Loader2 className="size-6 animate-spin text-[#0D1A3D]" />
                    <span>Rendering live A4 sheet preview...</span>
                  </div>
                ) : previewError ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700">
                    {previewError}
                  </div>
                ) : (
                  <div className="space-y-4">
                    {previewPages.map((pg) => (
                      <div
                        key={pg.pageNum}
                        className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white shadow-sm"
                      >
                        <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-[11px] font-semibold text-[#475569]">
                          <span>
                            Sheet {pg.pageNum} of {pg.totalPages} (A4 · {perPage === 8 ? "2×4" : "2×3"} grid)
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#64748B]">
                            <Scissors className="size-3" />
                            Cut along dashed lines
                          </span>
                        </div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pg.url}
                          alt={`A4 Delivery Slips Sheet ${pg.pageNum}`}
                          className="mx-auto block h-auto w-full max-w-[680px]"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 text-xs text-[#64748B]">
                  Pull these items together before packing & attaching slips.
                </div>
                <ul className="divide-y divide-[#EEF2F6]">
                  {pickList.map((entry) => {
                    const checked = Boolean(checkedKeys[entry.key]);
                    return (
                      <li key={entry.key}>
                        <button
                          type="button"
                          onClick={() =>
                            setCheckedKeys((prev) => ({ ...prev, [entry.key]: !checked }))
                          }
                          className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC] ${
                            checked ? "bg-emerald-50/40" : ""
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${
                                checked
                                  ? "border-emerald-600 bg-emerald-600 text-white"
                                  : "border-[#CBD5E1] bg-white"
                              }`}
                            >
                              {checked && <Check className="size-3.5" strokeWidth={2.5} />}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={`truncate text-sm font-semibold ${
                                  checked ? "text-[#64748B] line-through" : "text-[#0D1A3D]"
                                }`}
                              >
                                {entry.name}
                              </p>
                              <p className="truncate text-[11px] text-[#64748B]">
                                {[
                                  entry.sku,
                                  entry.size ? `Sz ${entry.size}` : "",
                                  entry.color,
                                  entry.orders.size > 0
                                    ? `Orders: ${Array.from(entry.orders).join(", ")}`
                                    : "",
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-[#EEF2F9] px-2.5 py-1 text-xs font-bold tabular-nums text-[#0D1A3D]">
                            {formatPickUnit(entry)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E6ECF4] bg-white px-5 py-3.5">
            <p className="text-[11px] text-[#64748B]">
              Tip: Print at <strong>100% scale</strong> (Actual Size) on A4 paper for exact cuts.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                shape="pill"
                disabled={loadingPreview || expandedOrders.length === 0}
                onClick={() => void handleDownload()}
                className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
              >
                <Download className="size-3.5" />
                <span>Download A4 PDF</span>
              </Button>
              <Button
                type="button"
                size="sm"
                shape="pill"
                disabled={loadingPreview || expandedOrders.length === 0}
                onClick={() => void handlePrint()}
                className="h-9 bg-[#0D1A3D] px-4 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#16285A]"
              >
                <Printer className="size-3.5" />
                <span>Open &amp; Print</span>
              </Button>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
