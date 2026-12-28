"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as DropdownMenuPrimitive from "@radix-ui/react-dropdown-menu";
import {
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  MoreHorizontal,
  Truck,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { extractFirstPhone, normalizeWhatsAppDigits } from "@/lib/format";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import {
  generateOrderDeliveryPdfBlob,
  generateOrderDeliveryPngBlob,
  generateOrderDocumentPngBlob,
  generateOrderInvoicePdfBlob,
  prewarmOrderPdfAssets,
  triggerBlobDownload,
} from "@/lib/receipt-pdf";
import {
  buildCustomerWhatsAppUrl,
  buildOrderDeliveryText,
  canCopyImageToClipboard,
  canUseNativeFileShare,
  copyImageBlobToClipboard,
} from "@/lib/order-share-image";

const TABS = [
  { id: "invoice", label: "Invoice", icon: FileText },
  { id: "delivery", label: "Delivery Slip", icon: Truck },
];

const EMPTY_DOC_IMAGE = {
  loading: false,
  url: "",
  blob: null,
  filename: "",
  error: "",
};

export function OrderShareModal({ open, onOpenChange, order, messageText }) {
  const [tab, setTab] = useState("invoice");
  const [images, setImages] = useState({
    invoice: EMPTY_DOC_IMAGE,
    delivery: EMPTY_DOC_IMAGE,
  });
  const [busyAction, setBusyAction] = useState("");
  const [copiedKey, setCopiedKey] = useState("");

  // Track which doc tabs were already rendered for this modal session (avoids effect loops!)
  const runIdRef = useRef(0);
  const urlsRef = useRef({ invoice: "", delivery: "" });

  const primaryCustomerPhone = extractFirstPhone(order?.customer?.phone);
  const hasCustomerPhone = Boolean(normalizeWhatsAppDigits(order?.customer?.phone));
  const supportsImageCopy = useMemo(() => canCopyImageToClipboard(), []);
  const supportsNativeShare = useMemo(() => {
    if (typeof navigator === "undefined" || typeof File === "undefined") {
      return false;
    }
    try {
      const dummy = new File(["x"], "test.png", { type: "image/png" });
      return canUseNativeFileShare(dummy);
    } catch {
      return false;
    }
  }, []);

  const deliveryText = useMemo(
    () => (order ? buildOrderDeliveryText(order) : ""),
    [order]
  );

  // Render BOTH Invoice & Delivery Slip previews immediately in parallel on open
  // and quietly pre-warm the PDF renderer so PDF actions feel instant.
  useEffect(() => {
    const currentRun = ++runIdRef.current;

    const cleanupUrls = () => {
      if (urlsRef.current.invoice) {
        URL.revokeObjectURL(urlsRef.current.invoice);
        urlsRef.current.invoice = "";
      }
      if (urlsRef.current.delivery) {
        URL.revokeObjectURL(urlsRef.current.delivery);
        urlsRef.current.delivery = "";
      }
    };

    if (!open || !order) {
      cleanupUrls();
      setCopiedKey("");
      setBusyAction("");
      setImages({ invoice: EMPTY_DOC_IMAGE, delivery: EMPTY_DOC_IMAGE });
      return cleanupUrls;
    }

    void prewarmOrderPdfAssets();

    setImages({
      invoice: { ...EMPTY_DOC_IMAGE, loading: true },
      delivery: { ...EMPTY_DOC_IMAGE, loading: true },
    });

    // Generate exact-match PNGs directly from the cached React-PDF blobs in parallel
    // so WhatsApp image shares match downloaded PDFs pixel-for-pixel and tab switching is 0ms.
    generateOrderDocumentPngBlob(order, "invoice")
      .then(({ blob, filename }) => {
        if (runIdRef.current !== currentRun) return;
        const url = URL.createObjectURL(blob);
        if (urlsRef.current.invoice) URL.revokeObjectURL(urlsRef.current.invoice);
        urlsRef.current.invoice = url;
        setImages((prev) => ({
          ...prev,
          invoice: { loading: false, url, blob, filename, error: "" },
        }));
      })
      .catch((err) => {
        if (runIdRef.current !== currentRun) return;
        setImages((prev) => ({
          ...prev,
          invoice: {
            ...EMPTY_DOC_IMAGE,
            error: err?.message || "Could not render invoice preview.",
          },
        }));
      });

    generateOrderDeliveryPngBlob(order)
      .then(({ blob, filename }) => {
        if (runIdRef.current !== currentRun) return;
        const url = URL.createObjectURL(blob);
        if (urlsRef.current.delivery) URL.revokeObjectURL(urlsRef.current.delivery);
        urlsRef.current.delivery = url;
        setImages((prev) => ({
          ...prev,
          delivery: { loading: false, url, blob, filename, error: "" },
        }));
      })
      .catch((err) => {
        if (runIdRef.current !== currentRun) return;
        setImages((prev) => ({
          ...prev,
          delivery: {
            ...EMPTY_DOC_IMAGE,
            error: err?.message || "Could not render delivery slip preview.",
          },
        }));
      });

    return () => {
      if (runIdRef.current === currentRun) {
        runIdRef.current += 1;
      }
      cleanupUrls();
    };
  }, [open, order]);

  function flashCopied(key) {
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(""), 1800);
  }

  const activeImg = images[tab];
  const activeSummaryText = tab === "delivery" ? deliveryText : messageText || "";
  const docLabel = tab === "delivery" ? "Delivery Slip" : "Invoice";

  async function handleShareImage() {
    if (!activeImg.blob) return;
    const file = new File([activeImg.blob], activeImg.filename, {
      type: "image/png",
    });

    if (canUseNativeFileShare(file)) {
      try {
        await navigator.share({
          files: [file],
          title: `${docLabel} - ${order.id}`,
          text: `${docLabel} for order ${order.id} - Humaiddan Stores`,
        });
        toast.success(`${docLabel} image shared!`);
      } catch (err) {
        if (err?.name !== "AbortError") {
          toast.error("Could not open share sheet. Try Copy Image or Download.");
        }
      }
      return;
    }

    if (supportsImageCopy) {
      await handleCopyImage();
    } else {
      handleDownloadImage();
    }
  }

  async function handleCopyImage() {
    if (!activeImg.blob) return;
    try {
      await copyImageBlobToClipboard(activeImg.blob);
      flashCopied(`${tab}-img`);
      toast.success(`${docLabel} image copied! Paste into WhatsApp (Ctrl+V / Cmd+V).`);
    } catch {
      toast.error("Could not copy image. Click Save PNG instead.");
    }
  }

  function handleDownloadImage() {
    if (!activeImg.blob) return;
    triggerBlobDownload(activeImg.blob, activeImg.filename);
    toast.success(`Saved ${activeImg.filename}`);
  }

  async function handleSharePdf() {
    if (!order) return;
    setBusyAction("pdf-share");
    try {
      const { blob, filename } =
        tab === "delivery"
          ? await generateOrderDeliveryPdfBlob(order)
          : await generateOrderInvoicePdfBlob(order);

      const file = new File([blob], filename, { type: "application/pdf" });

      if (canUseNativeFileShare(file)) {
        try {
          await navigator.share({
            files: [file],
            title: filename.replace(/\.pdf$/i, ""),
            text: `${docLabel} for order ${order.id} - Humaiddan Stores`,
          });
          toast.success(`${docLabel} PDF shared!`);
          return;
        } catch (err) {
          if (err?.name === "AbortError") return;
        }
      }

      triggerBlobDownload(blob, filename);
      const chatNote =
        tab === "delivery"
          ? `Hello ${order.customer?.name || ""}, here is the delivery slip for order *${order.id}* from Humaiddan Stores. (Please see attached PDF.)`
          : `Hello ${order.customer?.name || ""}, here is the invoice for order *${order.id}* from Humaiddan Stores. (Please see attached PDF.)`;
      window.open(
        buildCustomerWhatsAppUrl(order.customer?.phone, chatNote),
        "_blank",
        "noopener,noreferrer"
      );
      toast.success(`${filename} downloaded. Opening WhatsApp to attach it.`);
    } catch (err) {
      toast.error(err?.message || "Could not prepare PDF.");
    } finally {
      setBusyAction("");
    }
  }

  async function handleDownloadPdf() {
    if (!order) return;
    setBusyAction("pdf-dl");
    try {
      const { blob, filename } =
        tab === "delivery"
          ? await generateOrderDeliveryPdfBlob(order)
          : await generateOrderInvoicePdfBlob(order);
      triggerBlobDownload(blob, filename);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(err?.message || "Could not generate PDF.");
    } finally {
      setBusyAction("");
    }
  }

  async function handleCopySummary() {
    if (!activeSummaryText) return;
    try {
      await navigator.clipboard.writeText(activeSummaryText);
      flashCopied(`${tab}-text`);
      toast.success(`${docLabel} summary copied!`);
    } catch {
      toast.error("Could not copy summary.");
    }
  }

  function handleSendSummaryText() {
    window.open(
      buildCustomerWhatsAppUrl(order?.customer?.phone, activeSummaryText),
      "_blank",
      "noopener,noreferrer"
    );
  }

  if (!order) return null;

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[92dvh] sm:w-[min(95vw,700px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0 sm:shadow-[0_32px_70px_-20px_rgba(13,26,61,0.4)]">
          {/* Header */}
          <div className="flex shrink-0 items-center justify-between border-b border-[#EEF2F7] px-5 py-3.5">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#E7F8EE] text-[#15803D]">
                <WhatsAppIcon className="size-4.5" />
              </span>
              <div>
                <DialogPrimitive.Title className="font-display text-base font-bold text-[#0D1A3D]">
                  Share {order.id} on WhatsApp
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-xs text-[#64748B]">
                  {hasCustomerPhone
                    ? `${order.customer.name} · ${primaryCustomerPhone}`
                    : "Choose Invoice or Delivery Slip"}
                </DialogPrimitive.Description>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              aria-label="Close share dialog"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5FA] hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* 2 Tabs: Invoice | Delivery Slip */}
          <div className="shrink-0 px-5 pt-3">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F4F6FA] p-1">
              {TABS.map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-all ${
                      active
                        ? "bg-white text-[#0D1A3D] shadow-xs"
                        : "text-[#64748B] hover:text-[#0D1A3D]"
                    }`}
                  >
                    <Icon className="size-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Generous Preview Area + Clean Action Controls */}
          <div className="flex-1 space-y-3.5 overflow-y-auto overscroll-contain p-5 pt-3.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
            <div className="overflow-hidden rounded-xl border border-[#DCE3EE] bg-[#F7F9FC]">
              {activeImg.loading && (
                <div className="flex h-72 flex-col items-center justify-center gap-2 text-xs font-medium text-[#64748B]">
                  <Loader2 className="size-5 animate-spin text-[#0D1A3D]" />
                  <span>Preparing {docLabel.toLowerCase()}…</span>
                </div>
              )}
              {!activeImg.loading && activeImg.error && (
                <div className="flex h-48 items-center justify-center p-4 text-center text-xs text-rose-700">
                  {activeImg.error}
                </div>
              )}
              {!activeImg.loading && activeImg.url && (
                <img
                  src={activeImg.url}
                  alt={`${docLabel} preview for ${order.id}`}
                  className="max-h-[58vh] w-full object-contain p-2 sm:p-3"
                />
              )}
            </div>

            {/* Clean Action Bar: 2 Primary Buttons + More Dropdown */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!activeImg.blob}
                onClick={() => void handleShareImage()}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#15803D] active:scale-[0.98] disabled:opacity-50 sm:px-4"
              >
                <ImageIcon className="size-4 shrink-0" />
                <span className="truncate">
                  {supportsNativeShare
                    ? "Share Image"
                    : "Copy Image"}
                </span>
              </button>

              <button
                type="button"
                disabled={Boolean(busyAction)}
                onClick={() => void handleSharePdf()}
                className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0D1A3D] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#162857] active:scale-[0.98] disabled:opacity-50 sm:px-4"
              >
                {busyAction === "pdf-share" ? (
                  <Loader2 className="size-4 shrink-0 animate-spin" />
                ) : (
                  <FileText className="size-4 shrink-0" />
                )}
                <span className="truncate">
                  {supportsNativeShare ? "Share PDF" : "Send PDF"}
                </span>
              </button>

              <DropdownMenuPrimitive.Root>
                <DropdownMenuPrimitive.Trigger asChild>
                  <button
                    type="button"
                    aria-label="More share and download options"
                    title="More options"
                    className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#DCE3EE] bg-white text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#F7F9FC] active:scale-[0.98]"
                  >
                    <MoreHorizontal className="size-4.5" />
                  </button>
                </DropdownMenuPrimitive.Trigger>
                <DropdownMenuPrimitive.Portal>
                  <DropdownMenuPrimitive.Content
                    align="end"
                    side="top"
                    sideOffset={8}
                    className="z-[60] min-w-[215px] rounded-xl border border-[#DCE3EE] bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(13,26,61,0.28)] focus:outline-none"
                  >
                    <DropdownMenuPrimitive.Item
                      disabled={!activeImg.blob || !supportsImageCopy}
                      onSelect={() => void handleCopyImage()}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none hover:bg-[#F4F6FA] data-[disabled]:opacity-45"
                    >
                      {copiedKey === `${tab}-img` ? (
                        <Check className="size-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="size-3.5 text-[#64748B]" />
                      )}
                      <span>{copiedKey === `${tab}-img` ? "Image copied" : "Copy image"}</span>
                    </DropdownMenuPrimitive.Item>
                    <DropdownMenuPrimitive.Item
                      disabled={!activeImg.blob}
                      onSelect={handleDownloadImage}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none hover:bg-[#F4F6FA] data-[disabled]:opacity-45"
                    >
                      <Download className="size-3.5 text-[#64748B]" />
                      <span>Save PNG</span>
                    </DropdownMenuPrimitive.Item>
                    <DropdownMenuPrimitive.Item
                      disabled={Boolean(busyAction)}
                      onSelect={() => void handleDownloadPdf()}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none hover:bg-[#F4F6FA] data-[disabled]:opacity-45"
                    >
                      {busyAction === "pdf-dl" ? (
                        <Loader2 className="size-3.5 animate-spin text-[#0D1A3D]" />
                      ) : (
                        <FileText className="size-3.5 text-[#0D1A3D]" />
                      )}
                      <span>Save PDF</span>
                    </DropdownMenuPrimitive.Item>

                    <DropdownMenuPrimitive.Separator className="my-1 h-px bg-[#EEF2F7]" />

                    <DropdownMenuPrimitive.Item
                      onSelect={() => void handleCopySummary()}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[#0D1A3D] outline-none hover:bg-[#F4F6FA]"
                    >
                      {copiedKey === `${tab}-text` ? (
                        <Check className="size-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="size-3.5 text-[#64748B]" />
                      )}
                      <span>{copiedKey === `${tab}-text` ? "Summary copied" : "Copy summary text"}</span>
                    </DropdownMenuPrimitive.Item>
                    <DropdownMenuPrimitive.Item
                      onSelect={handleSendSummaryText}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-emerald-800 outline-none hover:bg-emerald-50"
                    >
                      <WhatsAppIcon className="size-3.5 text-[#16A34A]" />
                      <span>Send text on WhatsApp</span>
                    </DropdownMenuPrimitive.Item>
                  </DropdownMenuPrimitive.Content>
                </DropdownMenuPrimitive.Portal>
              </DropdownMenuPrimitive.Root>
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
