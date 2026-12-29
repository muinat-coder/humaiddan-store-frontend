"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Check,
  ClipboardList,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Minus,
  Package,
  Plus,
  Printer,
  Receipt,
  Share2,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  generateConsolidatedDocumentPdf,
  openPdfBlobForPrint,
  renderPdfBlobToPngBlobsCached,
  triggerBlobDownload,
} from "@/lib/receipt-pdf";
import {
  buildCustomerWhatsAppUrl,
  buildOrderDeliveryText,
  canCopyImageToClipboard,
  canUseNativeFileShare,
  copyImageBlobToClipboard,
} from "@/lib/order-share-image";
import { formatNaira } from "@/lib/format";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { normalizeOrderStatus } from "@/lib/constants";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";

const BLOCKED_PAYMENT_STATUSES = new Set([
  "rejected",
  "refunded",
  "refund pending",
  "cancelled",
]);

function getOrderId(order) {
  return String(order?.id || order?.orderRef || order?._id || "");
}

function getPaymentKey(order) {
  return String(order?.paymentStatus || "").trim().toLowerCase();
}

function getStatusKey(order) {
  return normalizeOrderStatus(order?.status);
}

function isOrderPaid(order) {
  return getPaymentKey(order) === "paid";
}

function isOrderEligibleForInvoice(order) {
  const pay = getPaymentKey(order);
  const status = getStatusKey(order);
  if (status === "Cancelled") return false;
  if (pay === "paid" || pay === "partially refunded" || BLOCKED_PAYMENT_STATUSES.has(pay)) {
    return false;
  }
  return true;
}

function isOrderEligibleForDeliverySlip(order) {
  const pay = getPaymentKey(order);
  const status = getStatusKey(order);
  if (status === "Cancelled" || BLOCKED_PAYMENT_STATUSES.has(pay)) return false;
  return ["Confirmed", "Packing", "Dispatched", "Delivered"].includes(status);
}

function isOrderEligibleForPickList(order) {
  const pay = getPaymentKey(order);
  const status = getStatusKey(order);
  const hasItems = Array.isArray(order?.items) && order.items.length > 0;
  if (!hasItems) return false;
  if (status === "Cancelled" || BLOCKED_PAYMENT_STATUSES.has(pay)) return false;
  // Pick list is ONLY needed before shipping (Confirmed / Packing)
  return status === "Confirmed" || status === "Packing";
}

function buildPickList(orders) {
  const map = new Map();
  for (const order of orders) {
    const items = Array.isArray(order?.items) ? order.items : [];
    for (const item of items) {
      const unitType = String(item?.unitType || "bundle").toLowerCase();
      const key = `${item?.sku || item?.productId || item?.name}::${unitType}::${item?.size || ""}::${item?.color || ""}`;
      const qty = Number(item?.quantity || item?.qty || 1);
      const bundleSize = unitType === "bundle" ? Number(item?.bundleSize || 10) : 1;
      const existing = map.get(key);
      const image = item?.image || item?.productImage || item?.thumbnail || "";
      if (existing) {
        existing.qty += qty;
        if (!existing.image && image) existing.image = image;
        if (unitType !== "bale") existing.pieces += Number(item?.totalPieces) || qty * bundleSize;
        existing.orders.add(getOrderId(order));
      } else {
        map.set(key, {
          key,
          name: item?.name || "Product item",
          sku: item?.sku || "",
          image,
          unitType,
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
  return `${entry.qty} ${entry.qty === 1 ? "bundle" : "bundles"} (${entry.pieces} pcs)`;
}

function buildFallbackSummaryText(orders, docType) {
  if (orders.length === 1) {
    const o = orders[0];
    if (docType === "delivery") return buildOrderDeliveryText(o);
    const label = docType === "receipt" ? "Receipt" : "Invoice";
    return [
      `*Humaiddan Stores - ${label} #${getOrderId(o)}*`,
      `Customer: ${o.customer?.name || o.customerName || "Customer"}`,
      `Status: ${o.paymentStatus || "Awaiting Verification"}`,
      `Total: ${formatNaira(o.total || 0)}`,
      Number(o.amountPaid) > 0 && Number(o.balanceDue) > 0
        ? `Paid: ${formatNaira(o.amountPaid)} · Balance: ${formatNaira(o.balanceDue)}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
  }
  const label =
    docType === "delivery" ? "Delivery Slips" : docType === "receipt" ? "Receipts" : "Invoices";
  return [
    `*Humaiddan Stores - ${label} (${orders.length})*`,
    ...orders.map(
      (o) => `- #${getOrderId(o)} · ${o.customer?.name || o.customerName || "Customer"} · ${formatNaira(o.total || 0)}`
    ),
  ].join("\n");
}

function getPaperOptions(docType, isSingle) {
  if (docType === "delivery") {
    return isSingle
      ? [
          { value: "80mm", label: "80mm Roll" },
          { value: "a6", label: "A6 Label" },
          { value: "a4", label: "A4 Sheet" },
        ]
      : [
          { value: "80mm", label: "80mm Roll" },
          { value: "a4", label: "A4 Sheet" },
        ];
  }
  // Receipts and Invoices: 80mm default, A5 standard (never A4)
  return [
    { value: "80mm", label: "80mm Roll" },
    { value: "a5", label: "A5" },
  ];
}

/**
 * Single Consolidated Document Center Modal for Orders, Shipping Orders, and Payments.
 * - Identical layout and controls across every admin page; only defaults change.
 * - Print/Download mode uses monochrome on 80mm thermal; Share mode uses colorful branding.
 * - Download ALWAYS matches the currently selected paper size.
 * - Share mode has EXACTLY 3 buttons: Share Image, Share PDF, Share Text.
 * - Pick List is screen + Copy text only (no Print, no Download).
 */
export function OrderDocumentModal({
  open,
  onOpenChange,
  orders = [],
  defaultTab = "delivery", // "delivery" | "receipt" | "invoice" | "picklist"
  defaultMode = "print", // "print" | "share"
  defaultFormat = "80mm",
  customMessageText = "",
}) {
  const safeOrders = useMemo(
    () => (Array.isArray(orders) ? orders.filter(Boolean) : orders ? [orders] : []),
    [orders]
  );
  const isSingle = safeOrders.length === 1;
  const paidOrders = useMemo(() => safeOrders.filter(isOrderPaid), [safeOrders]);
  const invoiceableOrders = useMemo(
    () => safeOrders.filter(isOrderEligibleForInvoice),
    [safeOrders]
  );
  const deliverableOrders = useMemo(
    () => safeOrders.filter(isOrderEligibleForDeliverySlip),
    [safeOrders]
  );
  const pickableOrders = useMemo(
    () => safeOrders.filter(isOrderEligibleForPickList),
    [safeOrders]
  );
  const pickList = useMemo(() => buildPickList(pickableOrders), [pickableOrders]);

  const [docTab, setDocTab] = useState(defaultTab);
  const [mode, setMode] = useState(defaultMode); // "print" | "share"
  const [paperFormat, setPaperFormat] = useState(defaultFormat);
  const [perPage, setPerPage] = useState(6);
  const [copies, setCopies] = useState({});
  const [checkedKeys, setCheckedKeys] = useState({});
  const [copiedList, setCopiedList] = useState(false);

  const [previewState, setPreviewState] = useState({
    loading: false,
    pages: [], // [{ url, pageNum, totalPages }]
    firstPngBlob: null,
    pdfBlob: null,
    pdfFilename: "",
    error: "",
  });

  const runRef = useRef(0);
  const urlsRef = useRef([]);

  const availableTabIds = useMemo(() => {
    const ids = [];
    if (deliverableOrders.length > 0) ids.push("delivery");
    if (paidOrders.length > 0) ids.push("receipt");
    if (invoiceableOrders.length > 0) ids.push("invoice");
    if (pickableOrders.length > 0 && pickList.length > 0) ids.push("picklist");
    return ids;
  }, [deliverableOrders.length, paidOrders.length, invoiceableOrders.length, pickableOrders.length, pickList.length]);

  // Guard preview effect until open-time tab/mode/format sync has settled (prevents wasted double render)
  const [initializedForOpen, setInitializedForOpen] = useState(false);

  // Resolve smart default tab whenever modal opens
  useEffect(() => {
    if (!open) {
      setInitializedForOpen(false);
      setCheckedKeys({});
      setCopiedList(false);
      return;
    }

    let resolvedTab = defaultTab;
    if (!availableTabIds.includes(resolvedTab)) {
      if (resolvedTab === "receipt" && availableTabIds.includes("invoice")) {
        resolvedTab = "invoice";
      } else if (resolvedTab === "invoice" && availableTabIds.includes("receipt")) {
        resolvedTab = "receipt";
      } else {
        resolvedTab = availableTabIds[0] || "";
      }
    }
    setDocTab(resolvedTab);
    setMode(resolvedTab === "picklist" ? "print" : defaultMode);
    setPaperFormat(defaultFormat || "80mm");
    setCopies((prev) => {
      const next = {};
      for (const o of deliverableOrders) {
        const id = getOrderId(o);
        next[id] = prev[id] || 1;
      }
      return next;
    });
    setInitializedForOpen(true);
  }, [open, defaultTab, defaultMode, defaultFormat, availableTabIds, deliverableOrders]); // eslint-disable-line react-hooks/exhaustive-deps

  // Ensure selected paperFormat stays valid when switching document tabs
  useEffect(() => {
    const valid = getPaperOptions(docTab, isSingle).map((o) => o.value);
    if (!valid.includes(paperFormat)) {
      setPaperFormat("80mm");
    }
  }, [docTab, isSingle, paperFormat]);

  const activeTargets = useMemo(() => {
    if (!docTab || docTab === "picklist") return [];
    if (docTab === "receipt") return paidOrders;
    if (docTab === "invoice") return invoiceableOrders;
    // Delivery Slips respect per-order copy steppers for deliverable orders only
    const out = [];
    for (const order of deliverableOrders) {
      const id = getOrderId(order);
      const count = Math.max(1, Math.min(8, Number(copies[id]) || 1));
      for (let i = 0; i < count; i += 1) out.push(order);
    }
    return out;
  }, [docTab, deliverableOrders, paidOrders, invoiceableOrders, copies]);

  // Color rules:
  // - Share mode: ALWAYS colorful
  // - Print / Download mode: monochrome on 80mm thermal; clean color on A5/A4/A6
  const activeColorMode = mode === "share" ? "color" : paperFormat === "80mm" ? "mono" : "color";

  // Live exact-match PDF + PNG preview generation
  useEffect(() => {
    const cleanup = () => {
      for (const u of urlsRef.current) URL.revokeObjectURL(u);
      urlsRef.current = [];
    };

    if (!open || !initializedForOpen || docTab === "picklist" || activeTargets.length === 0) {
      cleanup();
      setPreviewState({
        loading: false,
        pages: [],
        firstPngBlob: null,
        pdfBlob: null,
        pdfFilename: "",
        error: "",
      });
      return cleanup;
    }

    const currentRun = ++runRef.current;
    setPreviewState((prev) => ({ ...prev, loading: true, error: "" }));

    generateConsolidatedDocumentPdf({
      orders: activeTargets,
      docType: docTab,
      format: paperFormat,
      colorMode: activeColorMode,
      perPage,
    })
      .then(async ({ blob, filename, cacheKey }) => {
        if (runRef.current !== currentRun) return;
        // Unlock Print / Download / Share PDF immediately once PDF is ready
        setPreviewState((prev) => ({
          ...prev,
          pdfBlob: blob,
          pdfFilename: filename,
          error: "",
        }));
        const previewScale =
          mode === "share"
            ? paperFormat === "80mm"
              ? 1.9
              : 1.5
            : paperFormat === "80mm"
              ? 1.65
              : 1.35;
        const { blobs, totalPages } = await renderPdfBlobToPngBlobsCached(
          blob,
          cacheKey,
          {
            scale: previewScale,
            maxPages: 6,
          }
        );
        if (runRef.current !== currentRun) return;
        cleanup();
        const nextUrls = blobs.map((b) => URL.createObjectURL(b));
        urlsRef.current = nextUrls;
        setPreviewState({
          loading: false,
          pages: nextUrls.map((url, idx) => ({
            url,
            pageNum: idx + 1,
            totalPages,
          })),
          firstPngBlob: blobs[0] || null,
          pdfBlob: blob,
          pdfFilename: filename,
          error: "",
        });
      })
      .catch((err) => {
        if (runRef.current !== currentRun) return;
        setPreviewState({
          loading: false,
          pages: [],
          firstPngBlob: null,
          pdfBlob: null,
          pdfFilename: "",
          error: err?.message || "Could not render document preview.",
        });
      });

    return () => {
      if (runRef.current === currentRun) runRef.current += 1;
      cleanup();
    };
  }, [open, initializedForOpen, docTab, mode, activeTargets, paperFormat, activeColorMode, perPage]);

  function adjustCopy(id, delta) {
    setCopies((prev) => ({
      ...prev,
      [id]: Math.max(1, Math.min(8, (Number(prev[id]) || 1) + delta)),
    }));
  }

  function handlePrint() {
    if (!previewState.pdfBlob) return;
    const opened = openPdfBlobForPrint(
      previewState.pdfBlob,
      previewState.pdfFilename || "Humaiddan-Print.pdf"
    );
    if (!opened) {
      toast.info("Could not open print dialog - PDF downloaded instead.");
    }
  }

  function handleDownload() {
    if (!previewState.pdfBlob) return;
    triggerBlobDownload(previewState.pdfBlob, previewState.pdfFilename);
    toast.success(`Downloaded ${previewState.pdfFilename}`);
  }

  async function handleShareImage() {
    if (!previewState.firstPngBlob) return;
    const imgName = (previewState.pdfFilename || "Humaiddan.pdf").replace(/\.pdf$/i, ".png");
    const file = new File([previewState.firstPngBlob], imgName, { type: "image/png" });
    if (canUseNativeFileShare(file)) {
      try {
        await navigator.share({
          files: [file],
          title: imgName.replace(/\.png$/i, ""),
          text: `${docTab === "delivery" ? "Delivery Slip" : docTab === "receipt" ? "Receipt" : "Invoice"} from Humaiddan Stores`,
        });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }
    if (canCopyImageToClipboard()) {
      try {
        await copyImageBlobToClipboard(previewState.firstPngBlob);
        toast.success("Colorful image copied! Paste into WhatsApp.");
        return;
      } catch {
        // fall through to download
      }
    }
    triggerBlobDownload(previewState.firstPngBlob, imgName);
    toast.success(`Saved ${imgName}`);
  }

  async function handleSharePdf() {
    if (!previewState.pdfBlob) return;
    const file = new File([previewState.pdfBlob], previewState.pdfFilename, {
      type: "application/pdf",
    });
    if (canUseNativeFileShare(file)) {
      try {
        await navigator.share({
          files: [file],
          title: previewState.pdfFilename.replace(/\.pdf$/i, ""),
          text: `Document from Humaiddan Stores`,
        });
        return;
      } catch (err) {
        if (err?.name === "AbortError") return;
      }
    }
    triggerBlobDownload(previewState.pdfBlob, previewState.pdfFilename);
    const phone = isSingle ? safeOrders[0]?.customer?.phone : "";
    const text =
      customMessageText && docTab !== "delivery"
        ? customMessageText
        : buildFallbackSummaryText(activeTargets, docTab);
    window.open(buildCustomerWhatsAppUrl(phone, text), "_blank", "noopener,noreferrer");
    toast.success(`${previewState.pdfFilename} downloaded. Opening WhatsApp to attach.`);
  }

  function handleShareText() {
    const phone = isSingle ? safeOrders[0]?.customer?.phone : "";
    const text =
      customMessageText && docTab !== "delivery"
        ? customMessageText
        : buildFallbackSummaryText(activeTargets, docTab);
    window.open(buildCustomerWhatsAppUrl(phone, text), "_blank", "noopener,noreferrer");
  }

  async function handleCopyPickList() {
    const lines = [
      `Humaiddan Stores Pick List (${pickableOrders.length} ${pickableOrders.length === 1 ? "order" : "orders"})`,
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

  if (safeOrders.length === 0) return null;

  const docTabs = [
    {
      id: "delivery",
      label: isSingle ? "Delivery Slip" : `Delivery Slips (${deliverableOrders.length})`,
      icon: Truck,
      show: deliverableOrders.length > 0,
    },
    {
      id: "receipt",
      label: isSingle ? "Receipt" : `Receipts (${paidOrders.length})`,
      icon: Receipt,
      show: paidOrders.length > 0,
    },
    {
      id: "invoice",
      label: isSingle ? "Invoice" : `Invoices (${invoiceableOrders.length})`,
      icon: FileText,
      show: invoiceableOrders.length > 0,
    },
    {
      id: "picklist",
      label: `Pick List (${pickList.length})`,
      icon: ClipboardList,
      show: pickableOrders.length > 0 && pickList.length > 0,
    },
  ].filter((tab) => tab.show);

  const paperOptions = getPaperOptions(docTab, isSingle);
  const canAct = activeTargets.length > 0 && Boolean(previewState.pdfBlob);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/60" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-20px_50px_-15px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[92dvh] sm:w-[min(96vw,780px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0">
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E6ECF4] bg-[#FAFBFD] px-5 py-3.5">
            <div className="min-w-0">
              <DialogPrimitive.Title className="truncate font-display text-base font-bold text-[#0D1A3D]">
                {isSingle
                  ? `${safeOrders[0].customer?.name || "Customer"} · #${getOrderId(safeOrders[0])}`
                  : `${safeOrders.length} Selected Orders`}
              </DialogPrimitive.Title>
              <DialogPrimitive.Description className="truncate text-xs text-[#64748B]">
                {docTab === "picklist"
                  ? "Screen checklist only - copy text to share with packing team"
                  : mode === "share"
                    ? `Colorful Share preview (${paperFormat.toUpperCase()})`
                    : `${paperFormat === "80mm" ? "Monochrome 80mm thermal" : `${paperFormat.toUpperCase()} document`} · Preview matches print & download`}
              </DialogPrimitive.Description>
            </div>
            <DialogPrimitive.Close
              aria-label="Close document modal"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] transition-colors hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Document Tabs */}
          <div className="shrink-0 space-y-2.5 border-b border-[#E6ECF4] bg-white px-5 py-2.5">
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
              {docTabs.map(({ id, label, icon: Icon }) => {
                const active = docTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDocTab(id)}
                    className={`inline-flex h-9 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] ${
                      active
                        ? "bg-[#0D1A3D] text-white shadow-xs"
                        : "bg-[#F1F5F9] text-[#475569] hover:text-[#0D1A3D]"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {docTab !== "picklist" && docTabs.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Mode Toggle: Print / Download | Share */}
                <div
                  role="group"
                  aria-label="Document mode"
                  className="inline-flex rounded-xl bg-[#F1F5F9] p-0.5 text-[11.5px] font-semibold"
                >
                  <button
                    type="button"
                    onClick={() => setMode("print")}
                    className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 transition-[color,background-color,border-color,opacity,transform] ${
                      mode === "print"
                        ? "bg-white text-[#0D1A3D] shadow-xs"
                        : "text-[#64748B] hover:text-[#0D1A3D]"
                    }`}
                  >
                    <Printer className="size-3.5" />
                    <span>Print / Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("share")}
                    className={`inline-flex h-8 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-lg px-3 transition-[color,background-color,border-color,opacity,transform] ${
                      mode === "share"
                        ? "bg-[#2F7A55] text-white shadow-xs"
                        : "text-[#235E42] hover:bg-[#EFF7F2]"
                    }`}
                  >
                    <Share2 className="size-3.5" />
                    <span>Share</span>
                  </button>
                </div>

                {/* Paper Size Selector */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <div
                    role="group"
                    aria-label="Paper size"
                    className="inline-flex rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-0.5 text-[11px] font-semibold"
                  >
                    {paperOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setPaperFormat(opt.value)}
                        className={`h-7 cursor-pointer rounded-lg px-2.5 transition-colors ${
                          paperFormat === opt.value
                            ? "bg-[#0D1A3D] text-white"
                            : "text-[#475569] hover:text-[#0D1A3D]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {docTab === "delivery" && paperFormat === "a4" && (
                    <div className="inline-flex rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-0.5 text-[11px] font-semibold">
                      {[6, 8].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setPerPage(n)}
                          className={`h-7 cursor-pointer rounded-lg px-2 transition-colors ${
                            perPage === n
                              ? "bg-[#0D1A3D] text-white"
                              : "text-[#475569] hover:text-[#0D1A3D]"
                          }`}
                        >
                          {n}/A4
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Body / Live Preview */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#F1F5F9] p-4 sm:p-5">
            {docTabs.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#DCE3EE] bg-white px-6 py-12 text-center">
                <FileText className="size-8 text-[#94A3B8]" />
                <p className="mt-3 text-sm font-semibold text-[#0D1A3D]">
                  No printable documents available
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#64748B]">
                  Cancelled, rejected, or refunded orders do not have active delivery slips, pick lists, or invoices.
                </p>
              </div>
            ) : docTab === "picklist" ? (() => {
              const packedCount = pickList.filter((e) => Boolean(checkedKeys[e.key])).length;
              const pct = pickList.length > 0 ? Math.round((packedCount / pickList.length) * 100) : 0;
              return (
                <div className="overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
                  <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E6ECF4] bg-[#F7F9FC] px-4 py-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-display text-xs font-semibold text-[#0D1A3D]">
                          Packing Checklist
                        </p>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10.5px] font-bold tabular-nums ring-1 ring-inset ${
                            packedCount === pickList.length && pickList.length > 0
                              ? "bg-[#EFF7F2] text-[#235E42] ring-[#B7DEC9]"
                              : "bg-white text-[#0D1A3D] ring-[#DCE3EE]"
                          }`}
                        >
                          {packedCount}/{pickList.length} packed
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#64748B]">
                        Match each photo and tap to check off as you pack
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopyPickList()}
                      className="inline-flex h-8 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl border border-[#CFD8E6] bg-white px-3 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F3F5F9]"
                    >
                      {copiedList ? (
                        <Check className="size-3.5 text-[#2F7A55]" />
                      ) : (
                        <Copy className="size-3.5 text-[#5B6C84]" />
                      )}
                      <span>{copiedList ? "Copied" : "Copy text"}</span>
                    </button>
                  </div>

                  {/* Subtle progress hairline */}
                  <div className="h-1 w-full bg-[#EEF2F7]">
                    <div
                      className="h-full bg-[#2F7A55] transition-all duration-200"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <ul className="divide-y divide-[#EEF2F6]">
                    {pickList.map((entry) => {
                      const checked = Boolean(checkedKeys[entry.key]);
                      const thumbSrc = entry.image
                        ? getCloudinaryUrl(entry.image, "thumb")
                        : "";
                      return (
                        <li key={entry.key}>
                          <button
                            type="button"
                            onClick={() =>
                              setCheckedKeys((prev) => ({ ...prev, [entry.key]: !checked }))
                            }
                            className={`flex w-full cursor-pointer touch-manipulation items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors sm:px-4 ${
                              checked
                                ? "bg-[#F2F8F4]/75"
                                : "odd:bg-white even:bg-[#FAFBFD] hover:bg-[#EEF4FC]/55"
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-center gap-3">
                              <span
                                className={`flex size-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                  checked
                                    ? "border-[#2F7A55] bg-[#2F7A55] text-white"
                                    : "border-[#CBD5E1] bg-white"
                                }`}
                              >
                                {checked && <Check className="size-3.5" strokeWidth={2.5} />}
                              </span>

                              {/* Product Thumbnail */}
                              <div
                                className={`relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border bg-[#F1F5F9] sm:size-13 ${
                                  checked
                                    ? "border-[#B7DEC9] opacity-60"
                                    : "border-[#DCE3EE] shadow-[0_1px_2px_rgba(13,26,61,0.05)]"
                                }`}
                              >
                                {thumbSrc ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={thumbSrc}
                                    alt={entry.name}
                                    loading="lazy"
                                    className="size-full object-cover object-top"
                                  />
                                ) : (
                                  <Package
                                    className="size-5 text-[#94A3B8]"
                                    strokeWidth={1.75}
                                    aria-hidden="true"
                                  />
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <p
                                  className={`line-clamp-2 text-[13.5px] font-semibold leading-snug ${
                                    checked
                                      ? "text-[#64748B] line-through"
                                      : "text-[#0D1A3D]"
                                  }`}
                                >
                                  {entry.name}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]">
                                  {entry.sku && (
                                    <span className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#334155]">
                                      {entry.sku}
                                    </span>
                                  )}
                                  {entry.size && <span>Sz {entry.size}</span>}
                                  {entry.color && <span>{entry.color}</span>}
                                  <span className="truncate font-medium text-[#5B6C84]">
                                    {Array.from(entry.orders).join(", ")}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <span
                              className={`shrink-0 rounded-xl px-2.5 py-1.5 text-center text-xs font-bold tabular-nums ring-1 ring-inset ${
                                checked
                                  ? "bg-[#EFF7F2] text-[#235E42] ring-[#B7DEC9]"
                                  : "bg-[#EEF2F9] text-[#0D1A3D] ring-[#CFD8E6]"
                              }`}
                            >
                              {formatPickUnit(entry)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })() : (
              <div className="space-y-3.5">
                {docTab === "delivery" && !isSingle && (
                  <div className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                      Copies per order
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {deliverableOrders.map((order) => {
                        const id = getOrderId(order);
                        const count = Number(copies[id]) || 1;
                        return (
                          <div
                            key={id}
                            className="inline-flex items-center gap-2 rounded-full border border-[#DCE3EE] bg-[#F8FAFC] py-1 pl-3 pr-1 text-xs"
                          >
                            <span className="font-semibold text-[#0D1A3D]">#{id}</span>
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
                              <span className="min-w-5 text-center text-[11px] font-bold text-[#0D1A3D] tabular-nums">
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
                )}

                {docTab === "receipt" && paidOrders.length === 0 ? (
                  <div className="flex min-h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-[#CBD5E1] bg-white p-8 text-center">
                    <Receipt className="size-8 text-[#94A3B8]" />
                    <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                      No completed payments selected
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-[#64748B]">
                      Receipts only appear for Paid orders. Switch to Delivery Slip or Invoice.
                    </p>
                  </div>
                ) : previewState.loading ? (
                  <div className="flex min-h-[260px] flex-col items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white p-8 text-xs font-medium text-[#64748B]">
                    <Loader2 className="size-6 animate-spin text-[#0D1A3D]" />
                    <span>
                      Preparing {mode === "share" ? "colorful share" : paperFormat === "80mm" ? "80mm thermal" : paperFormat.toUpperCase()} preview...
                    </span>
                  </div>
                ) : previewState.error ? (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700">
                    {previewState.error}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {previewState.pages.map((pg) => (
                      <div
                        key={pg.pageNum}
                        className="overflow-hidden rounded-xl border border-[#CBD5E1] bg-white p-3 shadow-xs sm:p-4"
                      >
                        {previewState.pages.length > 1 && (
                          <p className="mb-2 text-center text-[11px] font-semibold text-[#64748B]">
                            Page {pg.pageNum} of {pg.totalPages}
                          </p>
                        )}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pg.url}
                          alt={`Preview page ${pg.pageNum}`}
                          className={`mx-auto block h-auto w-full rounded border border-[#E2E8F0] ${
                            paperFormat === "80mm"
                              ? "max-w-[290px]"
                              : paperFormat === "a6"
                                ? "max-w-[440px]"
                                : paperFormat === "a5"
                                  ? "max-w-[520px]"
                                  : "max-w-[660px]"
                          }`}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer — Strictly 3 Buttons in Share Mode, Print + Download in Print Mode */}
          {docTab !== "picklist" && docTabs.length > 0 && (
            <div className="shrink-0 border-t border-[#E6ECF4] bg-white px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))] pt-3 sm:px-5 sm:py-3.5">
              {mode === "share" ? (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={!canAct || !previewState.firstPngBlob}
                    onClick={() => void handleShareImage()}
                    className="inline-flex h-11 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl bg-[#2F7A55] px-2.5 text-xs font-semibold text-white shadow-xs transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] hover:bg-[#266646] disabled:opacity-45 sm:px-3"
                  >
                    <ImageIcon className="size-4 shrink-0" />
                    <span className="truncate">Share Image</span>
                  </button>
                  <button
                    type="button"
                    disabled={!canAct}
                    onClick={() => void handleSharePdf()}
                    className="inline-flex h-11 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl bg-[#0D1A3D] px-2.5 text-xs font-semibold text-white shadow-xs transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] hover:bg-[#162857] disabled:opacity-45 sm:px-3"
                  >
                    <FileText className="size-4 shrink-0" />
                    <span className="truncate">Share PDF</span>
                  </button>
                  <button
                    type="button"
                    disabled={activeTargets.length === 0}
                    onClick={handleShareText}
                    className="inline-flex h-11 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#B7DEC9] bg-[#EFF7F2] px-2.5 text-xs font-semibold text-[#235E42] shadow-xs transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] hover:border-[#2F7A55] hover:bg-[#DCF0E4] disabled:opacity-45 sm:px-3"
                  >
                    <WhatsAppIcon className="size-4 shrink-0" />
                    <span className="truncate">Share Text</span>
                  </button>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] leading-snug text-[#64748B]">
                    {paperFormat === "80mm"
                      ? "In print dialog: pick 80mm Roll · Scale 100% · Margins None (saved after first print)"
                      : `${paperFormat.toUpperCase()} · Actual size (100% scale)`}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={handleDownload}
                      className="inline-flex h-10 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] hover:border-[#0D1A3D] disabled:opacity-45"
                    >
                      <Download className="size-3.5" />
                      <span>Download {paperFormat.toUpperCase()}</span>
                    </button>
                    <button
                      type="button"
                      disabled={!canAct}
                      onClick={handlePrint}
                      className="inline-flex h-10 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-xl bg-[#0D1A3D] px-5 text-xs font-semibold text-white shadow-xs transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] hover:bg-[#162857] disabled:opacity-45"
                    >
                      <Printer className="size-3.5" />
                      <span>Print {paperFormat.toUpperCase()}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
