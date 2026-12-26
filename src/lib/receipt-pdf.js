"use client";

import { createElement } from "react";

let cachedLogoDataUrl = null;

async function loadLogoDataUrl() {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof window === "undefined") return "";
  try {
    const res = await fetch("/logo.png", { cache: "force-cache" });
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
 * Generates a branded Humaiddan Stores PDF receipt or invoice as a Blob
 * strictly in the browser from live backend order data using @react-pdf/renderer.
 * Dynamically imports both modules on click (0 KB added to initial page bundle).
 */
export async function generateOrderDocumentPdfBlob(order, docType = "receipt") {
  if (!order) {
    throw new Error("Order data is missing.");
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

  return { blob, filename: `Humaiddan-${prefix}-${ref}.pdf` };
}

export async function generateOrderDeliveryPdfBlob(order) {
  if (!order) {
    throw new Error("Order data is missing.");
  }

  const [{ pdf }, { OrderDeliveryDocument }, logoSrc] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/shared/OrderDeliveryDocument"),
    loadLogoDataUrl(),
    preparePdfFonts(),
  ]);

  const ref = order.orderRef || order.id || order._id || "ORDER";
  const blob = await pdf(
    createElement(OrderDeliveryDocument, { order, logoSrc })
  ).toBlob();

  return { blob, filename: `Humaiddan-Delivery-${ref}.pdf` };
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

export function downloadOrderReceiptPdf(order) {
  return downloadOrderDocumentPdf(order, "receipt");
}

export function downloadOrderInvoicePdf(order) {
  return downloadOrderDocumentPdf(order, "invoice");
}

export { triggerBlobDownload };
