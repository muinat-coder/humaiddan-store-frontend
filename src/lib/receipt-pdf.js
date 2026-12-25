"use client";

import { createElement } from "react";

/**
 * Generates and downloads a branded Humaiddan Stores PDF receipt or invoice
 * strictly in the browser from live backend order data using @react-pdf/renderer.
 * Dynamically imports both modules on click (0 KB added to initial page bundle).
 */
export async function downloadOrderDocumentPdf(order, docType = "receipt") {
  if (!order) {
    throw new Error("Order data is missing.");
  }

  const [{ pdf }, { OrderReceiptDocument }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/shared/OrderReceiptDocument"),
  ]);

  const ref = order.orderRef || order.id || order._id || "ORDER";
  const prefix = docType === "invoice" ? "Invoice" : "Receipt";
  const blob = await pdf(
    createElement(OrderReceiptDocument, { order, docType })
  ).toBlob();

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Humaiddan-${prefix}-${ref}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadOrderReceiptPdf(order) {
  return downloadOrderDocumentPdf(order, "receipt");
}

export function downloadOrderInvoicePdf(order) {
  return downloadOrderDocumentPdf(order, "invoice");
}
