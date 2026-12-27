"use client";

import { createElement } from "react";

let cachedLogoDataUrl = null;
let cachedPdfjsPromise = null;
let prewarmPromise = null;

const MAX_CACHE_ENTRIES = 24;
const pdfBlobCache = new Map();
const pngBlobCache = new Map();

function setCacheEntry(cache, key, value) {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }
  cache.set(key, value);
}

function getOrderCacheKey(order, docType) {
  const ref = String(order?.orderRef || order?.id || order?._id || "ORDER");
  const updated = String(order?.updatedAt || order?.shippedAt || order?.paidAt || "");
  const status = String(order?.status || "");
  const payment = String(order?.paymentStatus || "");
  const total = String(order?.total ?? "");
  const paid = String(order?.amountPaid ?? "");
  const balance = String(order?.balanceDue ?? "");
  const method = String(order?.deliveryMethod || "");
  const itemsSig = Array.isArray(order?.items)
    ? `${order.items.length}:${order.items.map((i) => `${i.sku || i.productId || ""}-${i.quantity || i.qty || 1}`).join(",")}`
    : "0";
  return `${docType}::${ref}::${updated}::${status}::${payment}::${total}::${paid}::${balance}::${method}::${itemsSig}`;
}

async function loadLogoDataUrl() {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof window === "undefined") return "";
  try {
    const res = await fetch("/logo-pdf.png", { cache: "force-cache" });
    if (!res.ok) return "";
    const blob = await res.blob();
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => reject(new Error("Could not read logo"));
      reader.readAsDataURL(blob);
    });
    if (dataUrl) cachedLogoDataUrl = dataUrl;
    return dataUrl;
  } catch {
    return "";
  }
}

async function preparePdfFonts() {
  const { registerPdfFonts } = await import("@/components/shared/pdf-theme");
  registerPdfFonts(`${window.location.origin}/fonts/pdf`);
}

async function loadPdfjs() {
  if (cachedPdfjsPromise) return cachedPdfjsPromise;
  cachedPdfjsPromise = import("pdfjs-dist/legacy/build/pdf.mjs")
    .catch(() => import("pdfjs-dist"))
    .then((pdfjs) => {
      if (typeof window !== "undefined" && pdfjs.GlobalWorkerOptions) {
        pdfjs.GlobalWorkerOptions.workerSrc = `${window.location.origin}/pdf.worker.min.mjs`;
      }
      return pdfjs;
    });
  return cachedPdfjsPromise;
}

/**
 * Pre-warms logo, fonts, @react-pdf/renderer, and pdfjs-dist in parallel so
 * opening the Share modal or downloading PDFs feels instantaneous.
 */
export function prewarmOrderPdfAssets() {
  if (typeof window === "undefined") return Promise.resolve();
  if (!prewarmPromise) {
    prewarmPromise = Promise.all([
      loadLogoDataUrl(),
      preparePdfFonts(),
      import("@react-pdf/renderer"),
      import("@/components/shared/OrderReceiptDocument"),
      import("@/components/shared/OrderDeliveryDocument"),
      loadPdfjs(),
    ]).catch(() => {
      prewarmPromise = null;
    });
  }
  return prewarmPromise;
}

/**
 * Renders page(s) of a PDF Blob directly to crisp PNG Blob(s) using local
 * pdfjs-dist worker so WhatsApp images match downloaded PDFs pixel-for-pixel.
 */
export async function renderPdfBlobToPngBlobs(
  pdfBlob,
  { scale = 2, maxPages = 1 } = {}
) {
  const pdfjs = await loadPdfjs();
  const data = await pdfBlob.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data });
  let pdfDoc = null;

  try {
    pdfDoc = await loadingTask.promise;
    const pageCount = Math.min(pdfDoc.numPages, maxPages || pdfDoc.numPages);
    const blobs = [];

    for (let pageNum = 1; pageNum <= pageCount; pageNum += 1) {
      const page = await pdfDoc.getPage(pageNum);
      const viewport = page.getViewport({ scale });
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(viewport.width));
      canvas.height = Math.max(1, Math.round(viewport.height));
      const ctx = canvas.getContext("2d", { alpha: false });
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      page.cleanup?.();
      const pngBlob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error("Could not export PDF page to image."));
        }, "image/png");
      });
      blobs.push(pngBlob);
    }

    return { blobs, totalPages: pdfDoc.numPages };
  } finally {
    if (typeof pdfDoc?.cleanup === "function") {
      await pdfDoc.cleanup().catch(() => {});
    }
    if (typeof loadingTask?.destroy === "function") {
      await loadingTask.destroy().catch(() => {});
    }
  }
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Generates (and caches) a compact A5 Invoice or Payment Receipt PDF Blob.
 */
export async function generateOrderDocumentPdfBlob(order, docType = "receipt") {
  if (!order) {
    throw new Error("Order data is missing.");
  }

  const cacheKey = getOrderCacheKey(order, docType);
  if (pdfBlobCache.has(cacheKey)) {
    return pdfBlobCache.get(cacheKey);
  }

  const [{ pdf }, { OrderReceiptDocument }, logoSrc] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/shared/OrderReceiptDocument"),
    loadLogoDataUrl(),
    preparePdfFonts(),
  ]);

  const ref = order.orderRef || order.id || order._id || "ORDER";
  const prefix = docType === "invoice" ? "Invoice" : "Receipt";
  const blob = await pdf(
    createElement(OrderReceiptDocument, { order, docType, logoSrc })
  ).toBlob();

  const entry = { blob, filename: `Humaiddan-${prefix}-${ref}.pdf` };
  setCacheEntry(pdfBlobCache, cacheKey, entry);
  return entry;
}

/**
 * Generates (and caches) a compact A6 single-order Delivery Slip PDF Blob.
 */
export async function generateOrderDeliveryPdfBlob(order) {
  if (!order) {
    throw new Error("Order data is missing.");
  }

  const cacheKey = getOrderCacheKey(order, "delivery");
  if (pdfBlobCache.has(cacheKey)) {
    return pdfBlobCache.get(cacheKey);
  }

  const [{ pdf }, { OrderDeliveryDocument }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/shared/OrderDeliveryDocument"),
    preparePdfFonts(),
  ]);

  const ref = order.orderRef || order.id || order._id || "ORDER";
  const blob = await pdf(
    createElement(OrderDeliveryDocument, { order })
  ).toBlob();

  const entry = { blob, filename: `Humaiddan-Delivery-${ref}.pdf` };
  setCacheEntry(pdfBlobCache, cacheKey, entry);
  return entry;
}

/**
 * Generates a compact A4 Delivery Slip / Shipping Label sheet PDF Blob.
 * Supports perPage: 6 (2x3 grid) or 8 (2x4 grid) with dashed cut lines.
 */
export async function generateOrderDeliveryBatchPdfBlob(orders = [], perPage = 6) {
  if (!Array.isArray(orders) || orders.length === 0) {
    throw new Error("Select at least one order to generate delivery slips.");
  }

  const normalizedPerPage = perPage === 8 ? 8 : 6;
  const [{ pdf }, { OrderDeliveryBatchDocument }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/shared/OrderDeliveryDocument"),
    preparePdfFonts(),
  ]);

  const stamp = new Date().toISOString().slice(0, 10);
  const blob = await pdf(
    createElement(OrderDeliveryBatchDocument, { orders, perPage: normalizedPerPage })
  ).toBlob();

  return {
    blob,
    filename: `Humaiddan-Shipping-Labels-${normalizedPerPage}up-${stamp}-${orders.length}.pdf`,
  };
}

/**
 * Exact-match PNG image of page 1 of the A5 Invoice or Receipt PDF (cached).
 */
export async function generateOrderDocumentPngBlob(order, docType = "invoice", scale = 2) {
  const cacheKey = getOrderCacheKey(order, docType);
  if (pngBlobCache.has(cacheKey)) {
    return pngBlobCache.get(cacheKey);
  }

  const { blob: pdfBlob, filename: pdfName } = await generateOrderDocumentPdfBlob(order, docType);
  const { blobs, totalPages } = await renderPdfBlobToPngBlobs(pdfBlob, { scale, maxPages: 1 });
  const entry = {
    blob: blobs[0],
    filename: pdfName.replace(/\.pdf$/i, ".png"),
    totalPages,
  };
  setCacheEntry(pngBlobCache, cacheKey, entry);
  return entry;
}

/**
 * Exact-match PNG image of page 1 of the compact Shipping Label PDF (cached).
 */
export async function generateOrderDeliveryPngBlob(order, scale = 2.6) {
  const cacheKey = getOrderCacheKey(order, "delivery");
  if (pngBlobCache.has(cacheKey)) {
    return pngBlobCache.get(cacheKey);
  }

  const { blob: pdfBlob, filename: pdfName } = await generateOrderDeliveryPdfBlob(order);
  const { blobs, totalPages } = await renderPdfBlobToPngBlobs(pdfBlob, { scale, maxPages: 1 });
  const entry = {
    blob: blobs[0],
    filename: pdfName.replace(/\.pdf$/i, ".png"),
    totalPages,
  };
  setCacheEntry(pngBlobCache, cacheKey, entry);
  return entry;
}

export function generateOrderInvoicePdfBlob(order) {
  return generateOrderDocumentPdfBlob(order, "invoice");
}

export function generateOrderReceiptPdfBlob(order) {
  return generateOrderDocumentPdfBlob(order, "receipt");
}

export async function downloadOrderDocumentPdf(order, docType = "receipt") {
  const { blob, filename } = await generateOrderDocumentPdfBlob(order, docType);
  triggerBlobDownload(blob, filename);
}

export async function downloadOrderDeliveryPdf(order) {
  const { blob, filename } = await generateOrderDeliveryPdfBlob(order);
  triggerBlobDownload(blob, filename);
}

export async function downloadOrderDeliveryBatchPdf(orders, perPage = 6) {
  const { blob, filename } = await generateOrderDeliveryBatchPdfBlob(orders, perPage);
  triggerBlobDownload(blob, filename);
}

export function downloadOrderReceiptPdf(order) {
  return downloadOrderDocumentPdf(order, "receipt");
}

export function downloadOrderInvoicePdf(order) {
  return downloadOrderDocumentPdf(order, "invoice");
}

export { triggerBlobDownload };
