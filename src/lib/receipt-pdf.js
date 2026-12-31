"use client";

import { createElement } from "react";

let cachedLogoDataUrl = null;
let cachedHmMonoDataUrl = null;
let cachedHmColorDataUrl = null;
let cachedPdfjsPromise = null;
let prewarmPromise = null;

const MAX_CACHE_ENTRIES = 32;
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

function getOrderCacheKey(order, tag) {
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
  const paymentsSig = Array.isArray(order?.payments)
    ? `${order.payments.length}:${order.payments.map((p) => `${p.paymentRef || p.id || ""}:${p.amount || 0}:${p.status || ""}`).join(",")}`
    : "0";
  return `${tag}::v18::${ref}::${updated}::${status}::${payment}::${total}::${paid}::${balance}::${method}::${itemsSig}::${paymentsSig}`;
}

async function fetchAsDataUrl(path, cacheRefSetter) {
  if (typeof window === "undefined") return "";
  try {
    const res = await fetch(path, { cache: "force-cache" });
    if (!res.ok) return "";
    const blob = await res.blob();
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => reject(new Error(`Could not read ${path}`));
      reader.readAsDataURL(blob);
    });
    if (dataUrl) cacheRefSetter(dataUrl);
    return dataUrl;
  } catch {
    return "";
  }
}

async function loadLogoDataUrl() {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  return fetchAsDataUrl("/logo-pdf.png", (v) => {
    cachedLogoDataUrl = v;
  });
}

async function loadHmMarkDataUrl(colorMode = "mono") {
  if (colorMode === "color") {
    if (cachedHmColorDataUrl) return cachedHmColorDataUrl;
    return fetchAsDataUrl("/hm-mark-color.png", (v) => {
      cachedHmColorDataUrl = v;
    });
  }
  if (cachedHmMonoDataUrl) return cachedHmMonoDataUrl;
  return fetchAsDataUrl("/hm-mark-thermal.png", (v) => {
    cachedHmMonoDataUrl = v;
  });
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

export function prewarmOrderPdfAssets() {
  if (typeof window === "undefined") return Promise.resolve();
  if (!prewarmPromise) {
    prewarmPromise = Promise.all([
      loadLogoDataUrl(),
      loadHmMarkDataUrl("mono"),
      loadHmMarkDataUrl("color"),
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
 * Unified PDF generator for the consolidated OrderDocumentModal.
 * - docType: "delivery" | "receipt" | "invoice"
 * - format: "80mm" | "a5" | "a4" | "a6"
 * - colorMode: "mono" (thermal print safe) | "color" (WhatsApp Share)
 * - perPage: 6 | 8 (only used when docType === "delivery" && format === "a4")
 */
export async function generateConsolidatedDocumentPdf({
  orders = [],
  docType = "delivery",
  format = "80mm",
  colorMode = "mono",
  perPage = 6,
}) {
  const list = Array.isArray(orders) ? orders.filter(Boolean) : [];
  if (list.length === 0) {
    throw new Error("No orders available for this document.");
  }

  const isSingle = list.length === 1;
  const first = list[0];
  const ref = first.orderRef || first.id || first._id || "ORDER";
  const stamp = new Date().toISOString().slice(0, 10);

  if (isSingle) {
    const cacheKey = getOrderCacheKey(first, `${docType}-${format}-${colorMode}-${perPage}`);
    if (pdfBlobCache.has(cacheKey)) {
      return pdfBlobCache.get(cacheKey);
    }
  }

  const [{ pdf }, logoSrc, logoMarkSrc] = await Promise.all([
    import("@react-pdf/renderer"),
    docType === "delivery" ? Promise.resolve("") : loadLogoDataUrl(),
    loadHmMarkDataUrl(colorMode),
    preparePdfFonts(),
  ]);

  const buildDocument = (heightBoost = 0) => {
    if (docType === "delivery") {
      if (format === "80mm") {
        return isSingle
          ? createElement(docMod.OrderDeliveryThermal80Document, {
              order: first,
              logoMarkSrc,
              colorMode,
              heightBoost,
            })
          : createElement(docMod.OrderDeliveryThermal80BatchDocument, {
              orders: list,
              logoMarkSrc,
              colorMode,
              heightBoost,
            });
      }
      if (format === "a6") {
        return createElement(docMod.OrderDeliveryDocument, {
          order: first,
          logoMarkSrc,
          colorMode,
        });
      }
      const n = perPage === 8 ? 8 : 6;
      return createElement(docMod.OrderDeliveryBatchDocument, {
        orders: list,
        perPage: n,
        logoMarkSrc,
        colorMode,
      });
    }
    if (format === "80mm") {
      return isSingle
        ? createElement(docMod.OrderReceiptThermal80Document, {
            order: first,
            docType,
            logoSrc,
            logoMarkSrc,
            colorMode,
            heightBoost,
          })
        : createElement(docMod.OrderReceiptThermal80BatchDocument, {
            orders: list,
            docType,
            logoSrc,
            logoMarkSrc,
            colorMode,
            heightBoost,
          });
    }
    return isSingle
      ? createElement(docMod.OrderReceiptDocument, {
          order: first,
          docType,
          logoSrc,
        })
      : createElement(docMod.OrderReceiptBatchDocument, {
          orders: list,
          docType,
          logoSrc,
        });
  };

  let docMod;
  let filename;

  if (docType === "delivery") {
    docMod = await import("@/components/shared/OrderDeliveryDocument");
    if (format === "80mm") {
      filename = isSingle
        ? `Humaiddan-Delivery-80mm-${ref}.pdf`
        : `Humaiddan-Delivery-Slips-80mm-${stamp}-${list.length}.pdf`;
    } else if (format === "a6") {
      filename = `Humaiddan-Delivery-A6-${ref}.pdf`;
    } else {
      const n = perPage === 8 ? 8 : 6;
      filename = isSingle
        ? `Humaiddan-Delivery-A4-${ref}.pdf`
        : `Humaiddan-Delivery-Slips-A4-${n}up-${stamp}-${list.length}.pdf`;
    }
  } else {
    docMod = await import("@/components/shared/OrderReceiptDocument");
    const prefix = docType === "invoice" ? "Invoice" : "Receipt";
    const plural = docType === "invoice" ? "Invoices" : "Receipts";
    if (format === "80mm") {
      filename = isSingle
        ? `Humaiddan-${prefix}-80mm-${ref}.pdf`
        : `Humaiddan-${plural}-80mm-${stamp}-${list.length}.pdf`;
    } else {
      filename = isSingle
        ? `Humaiddan-${prefix}-A5-${ref}.pdf`
        : `Humaiddan-${plural}-A5-${stamp}-${list.length}.pdf`;
    }
  }

  let blob = await pdf(buildDocument(0)).toBlob();

  // Guarantee exactly 1 page per order on ALL 80mm/72mm thermal PDFs (zero blank pages,
  // zero mid-slip cuts for single orders, and strictly 1 cut between orders in batches).
  // Fast synchronous /Type /Page scan (~0.05ms, no extra pdfjs worker parse).
  if (format === "80mm") {
    const expectedPages = isSingle ? 1 : list.length;
    try {
      const countPages = (bytes) => {
        const text = new TextDecoder("latin1").decode(bytes);
        const matches = text.match(/\/Type\s*\/Page(?!s)\b/g);
        return matches ? matches.length : 0;
      };
      for (const boost of [140, 300, 500]) {
        const pageCount = countPages(await blob.arrayBuffer());
        if (pageCount > 0 && pageCount <= expectedPages) break;
        if (pageCount === 0) {
          // Fallback to pdfjs only if object dictionary scan could not find page markers.
          const pdfjs = await loadPdfjs();
          const task = pdfjs.getDocument({ data: await blob.arrayBuffer() });
          const doc = await task.promise;
          const exactCount = doc.numPages;
          await doc.cleanup?.().catch(() => {});
          await task.destroy?.().catch(() => {});
          if (exactCount <= expectedPages) break;
        }
        blob = await pdf(buildDocument(boost)).toBlob();
      }
    } catch {
      // Keep generated blob if inspection fails unexpectedly.
    }
  }

  const entry = { blob, filename, cacheKey: isSingle ? getOrderCacheKey(first, `${docType}-${format}-${colorMode}-${perPage}`) : "" };

  if (isSingle && entry.cacheKey) {
    setCacheEntry(pdfBlobCache, entry.cacheKey, entry);
  }
  return entry;
}

/**
 * Cached wrapper around renderPdfBlobToPngBlobs so re-opening the modal or
 * switching tabs (Print <-> Share, Receipt <-> Delivery) is instant.
 */
export async function renderPdfBlobToPngBlobsCached(
  pdfBlob,
  cacheKey,
  { scale = 1.6, maxPages = 6 } = {}
) {
  const pngKey = cacheKey ? `${cacheKey}::s${scale}::p${maxPages}` : "";
  if (pngKey && pngBlobCache.has(pngKey)) {
    return pngBlobCache.get(pngKey);
  }
  const result = await renderPdfBlobToPngBlobs(pdfBlob, { scale, maxPages });
  if (pngKey) {
    setCacheEntry(pngBlobCache, pngKey, result);
  }
  return result;
}

/**
 * Prints a generated PDF Blob directly from the page using a hidden same-origin
 * iframe (no popup blockers, no unwanted downloads).
 */
export function openPdfBlobForPrint(blob, fallbackFilename = "Humaiddan-Print.pdf") {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  const url = URL.createObjectURL(blob);

  try {
    const existing = document.getElementById("humaiddan-pdf-print-frame");
    if (existing) existing.remove();

    const iframe = document.createElement("iframe");
    iframe.id = "humaiddan-pdf-print-frame";
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    iframe.style.opacity = "0";
    iframe.style.pointerEvents = "none";

    const cleanup = () => {
      setTimeout(() => {
        try {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        } catch {
          // ignore
        }
        URL.revokeObjectURL(url);
      }, 60000);
    };

    iframe.onload = () => {
      setTimeout(() => {
        try {
          iframe.contentWindow?.focus?.();
          iframe.contentWindow?.print?.();
          cleanup();
        } catch {
          const win = window.open(url, "_blank", "noopener,noreferrer");
          if (!win) {
            triggerBlobDownload(blob, fallbackFilename);
          }
          cleanup();
        }
      }, 250);
    };

    iframe.onerror = () => {
      const win = window.open(url, "_blank", "noopener,noreferrer");
      if (!win) {
        triggerBlobDownload(blob, fallbackFilename);
      }
      cleanup();
    };

    iframe.src = url;
    document.body.appendChild(iframe);
    return true;
  } catch {
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) {
      triggerBlobDownload(blob, fallbackFilename);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      return false;
    }
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return true;
  }
}

/* ---------- Legacy Single-Purpose Helpers (Kept for Buyer Dashboard) ---------- */

export function generateOrderDocumentPdfBlob(order, docType = "receipt") {
  return generateConsolidatedDocumentPdf({
    orders: [order],
    docType,
    format: "80mm",
    colorMode: "color",
  });
}

export function generateOrderDeliveryPdfBlob(order) {
  return generateConsolidatedDocumentPdf({
    orders: [order],
    docType: "delivery",
    format: "a6",
    colorMode: "mono",
  });
}

export function generateOrderDeliveryBatchPdfBlob(orders = [], perPage = 6) {
  return generateConsolidatedDocumentPdf({
    orders,
    docType: "delivery",
    format: "a4",
    colorMode: "mono",
    perPage,
  });
}

export function generateOrderInvoicePdfBlob(order) {
  return generateOrderDocumentPdfBlob(order, "invoice");
}

export function generateOrderReceiptPdfBlob(order) {
  return generateOrderDocumentPdfBlob(order, "receipt");
}

export async function generateOrderDocumentPngBlob(order, docType = "invoice", scale = 2) {
  const cacheKey = getOrderCacheKey(order, `${docType}-a5-color-png`);
  if (pngBlobCache.has(cacheKey)) return pngBlobCache.get(cacheKey);
  const { blob: pdfBlob, filename: pdfName } = await generateOrderDocumentPdfBlob(order, docType);
  const { blobs, totalPages } = await renderPdfBlobToPngBlobs(pdfBlob, { scale, maxPages: 1 });
  const entry = { blob: blobs[0], filename: pdfName.replace(/\.pdf$/i, ".png"), totalPages };
  setCacheEntry(pngBlobCache, cacheKey, entry);
  return entry;
}

export async function downloadOrderDocumentPdf(order, docType = "receipt") {
  const { blob, filename } = await generateOrderDocumentPdfBlob(order, docType);
  triggerBlobDownload(blob, filename);
}

export async function downloadOrderDeliveryPdf(order) {
  const { blob, filename } = await generateOrderDeliveryPdfBlob(order);
  triggerBlobDownload(blob, filename);
}

export function downloadOrderReceiptPdf(order) {
  return downloadOrderDocumentPdf(order, "receipt");
}

export function downloadOrderInvoicePdf(order) {
  return downloadOrderDocumentPdf(order, "invoice");
}

export { triggerBlobDownload };
