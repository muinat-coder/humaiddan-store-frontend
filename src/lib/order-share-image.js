"use client";

import { STORE_INFO, getOrderStatusLabel } from "@/lib/constants";
import { buildSafeWhatsAppUrl, formatNaira } from "@/lib/format";

const FONT_SANS =
  '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Roboto, sans-serif';
const FONT_MONO =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

const PAYMENT_BADGE_COLORS = {
  paid: { bg: "#ECFDF5", text: "#047857", border: "#A7F3D0" },
  verified: { bg: "#F0F9FF", text: "#0369A1", border: "#BAE6FD" },
  "part payment": { bg: "#EEF2FF", text: "#4338CA", border: "#C7D2FE" },
  "awaiting verification": { bg: "#FEF8EA", text: "#8E6514", border: "#E6CFA0" },
  rejected: { bg: "#FFF1F2", text: "#BE123C", border: "#FECDD3" },
  refunded: { bg: "#FFF1F2", text: "#BE123C", border: "#FECDD3" },
};

function drawRoundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawImageContain(ctx, img, boxX, boxY, boxW, boxH) {
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  const scale = Math.min(boxW / iw, boxH / ih);
  const drawW = iw * scale;
  const drawH = ih * scale;
  const dx = boxX + (boxW - drawW) / 2;
  const dy = boxY + (boxH - drawH) / 2;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function wrapText(ctx, text, maxWidth, maxLines = 2) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
  if (!words.length) return [""];
  const lines = [];
  let line = "";
  for (let i = 0; i < words.length; i += 1) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(" ");
        let trimmed = rest;
        while (ctx.measureText(trimmed).width > maxWidth && trimmed.length > 3) {
          trimmed = `${trimmed.slice(0, -4)}...`;
        }
        lines.push(trimmed);
        return lines;
      }
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

let cachedLogoPromise = null;

function loadImage(src) {
  if (src === "/logo.png" && cachedLogoPromise) return cachedLogoPromise;
  const promise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (src === "/logo.png") cachedLogoPromise = null;
      resolve(null);
    };
    img.src = src;
  });
  if (src === "/logo.png") cachedLogoPromise = promise;
  return promise;
}

/** Pre-warms logo image cache so first preview card renders instantaneously. */
export function prewarmOrderShareAssets() {
  if (typeof window === "undefined") return;
  void loadImage("/logo.png");
}

function getDeliveryLabel(order) {
  if (order.deliveryMethod === "pickup") return "Warehouse Pickup (Free)";
  if (order.deliveryMethod === "park") return "Interstate Park Delivery";
  return "Shipping (Dispatch Rider)";
}

function getDeliveryAddress(order) {
  if (order.deliveryMethod === "pickup") {
    return "Abule Egba, Lagos · Mon-Fri 9AM-6PM";
  }
  if (order.deliveryMethod === "park") {
    const parts = [
      order.shippingAddress?.preferredPark,
      order.shippingAddress?.city,
      order.shippingAddress?.state,
    ].filter(Boolean);
    return parts.length ? parts.join(", ") : "Park location pending";
  }
  const addr = [
    order.shippingAddress?.street,
    order.shippingAddress?.city,
    order.shippingAddress?.state,
  ]
    .filter(Boolean)
    .join(", ");
  return addr || "Dispatch address pending";
}

function formatShortOrderDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Renders a crisp 2x retina branded Order Summary PNG card via HTML5 Canvas 2D.
 * Preserves the exact 755x353 aspect ratio of /logo.png inside a horizontal badge.
 */
export async function generateOrderSummaryImageBlob(order) {
  if (!order) throw new Error("Order data is missing.");

  const width = 820;
  const padX = 40;
  const innerW = width - padX * 2;
  const dpr = 2;

  // Table column right-edges and centers inside innerW
  const colItemW = 370;
  const colQtyX = padX + 435;
  const colUnitRight = padX + 595;
  const colAmountRight = width - padX - 18;

  const items = Array.isArray(order.items) ? order.items : [];
  const maxVisibleItems = 14;
  const visibleItems = items.slice(0, maxVisibleItems);
  const overflowCount = Math.max(0, items.length - maxVisibleItems);

  const showBankDetails =
    order.paymentStatus !== "Paid" && order.paymentStatus !== "Refunded";
  const isPartPayment =
    order.paymentStatus === "Part Payment" && order.balanceDue > 0;

  // Measure item rows before drawing
  const scratch = document.createElement("canvas");
  const sCtx = scratch.getContext("2d");
  sCtx.font = `600 13.5px ${FONT_SANS}`;
  const measuredItems = visibleItems.map((item) => {
    const lines = wrapText(sCtx, item.name || "Product", colItemW - 22, 2);
    return {
      item,
      lines,
      height: Math.max(58, 28 + lines.length * 18),
    };
  });

  const headerH = 128;
  const metaCardH = 108;
  const tableHeaderH = 40;
  const tableBodyH =
    measuredItems.reduce((sum, entry) => sum + entry.height, 0) +
    (overflowCount > 0 ? 38 : 0);
  const tableH = tableHeaderH + tableBodyH;

  const totalsRows =
    1 +
    (order.deliveryFee > 0 || order.deliveryMethod === "pickup" ? 1 : 0) +
    (order.discount > 0 ? 1 : 0);
  const totalsBlockH = 26 + totalsRows * 25 + 72 + (isPartPayment ? 36 : 0);
  const bankCardH = showBankDetails ? 80 : 0;
  const footerH = 66;

  const height =
    headerH +
    26 +
    metaCardH +
    24 +
    tableH +
    20 +
    totalsBlockH +
    (showBankDetails ? 18 + bankCardH : 0) +
    26 +
    footerH;

  const canvas = document.createElement("canvas");
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  // Clean White Base
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  // Top Midnight Navy Brand Header
  ctx.fillStyle = "#0D1A3D";
  ctx.fillRect(0, 0, width, headerH);
  ctx.fillStyle = "#C9A24B";
  ctx.fillRect(0, headerH - 4, width, 4);

  // Clean standalone landscape logo badge (logo.png is 755x353 -> ~2.14:1)
  const logo = await loadImage("/logo.png");
  if (logo) {
    const badgeW = 166;
    const badgeH = 78;
    const badgeY = Math.round((headerH - 4 - badgeH) / 2);
    drawRoundRect(ctx, padX, badgeY, badgeW, badgeH, 14);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.save();
    drawRoundRect(ctx, padX, badgeY, badgeW, badgeH, 14);
    ctx.clip();
    drawImageContain(ctx, logo, padX + 12, badgeY + 8, badgeW - 24, badgeH - 16);
    ctx.restore();
  }

  // Right header: Order Ref & Date
  ctx.textAlign = "right";
  ctx.fillStyle = "#E6CFA0";
  ctx.font = `700 10.5px ${FONT_SANS}`;
  ctx.fillText("INVOICE / ORDER SUMMARY", width - padX, 44);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 22px ${FONT_MONO}`;
  ctx.fillText(String(order.id || ""), width - padX, 73);
  const dateLabel = formatShortOrderDate(order.createdAt);
  if (dateLabel) {
    ctx.fillStyle = "#CBD5E1";
    ctx.font = `500 12px ${FONT_SANS}`;
    ctx.fillText(dateLabel, width - padX, 94);
  }

  let y = headerH + 26;

  // Two-column Info Strip (Customer + Delivery & Status)
  drawRoundRect(ctx, padX, y, innerW, metaCardH, 14);
  ctx.fillStyle = "#F8FAFC";
  ctx.fill();
  ctx.strokeStyle = "#DCE4F0";
  ctx.lineWidth = 1;
  ctx.stroke();

  const dividerX = padX + innerW * 0.52;
  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(dividerX, y + 16, 1, metaCardH - 32);

  // Left: Customer
  const leftMaxW = dividerX - padX - 32;
  ctx.textAlign = "left";
  ctx.fillStyle = "#64748B";
  ctx.font = `700 10px ${FONT_SANS}`;
  ctx.fillText("CUSTOMER", padX + 20, y + 26);
  ctx.fillStyle = "#0D1A3D";
  ctx.font = `700 15.5px ${FONT_SANS}`;
  ctx.fillText(
    wrapText(ctx, order.customer?.name || "Customer", leftMaxW, 1)[0],
    padX + 20,
    y + 50
  );
  ctx.fillStyle = "#475569";
  ctx.font = `500 12.5px ${FONT_SANS}`;
  const contactLine = [order.customer?.phone, order.customer?.email]
    .filter(Boolean)
    .join(" · ");
  ctx.fillText(
    wrapText(ctx, contactLine || "-", leftMaxW, 1)[0],
    padX + 20,
    y + 72
  );
  ctx.fillStyle = "#64748B";
  ctx.font = `500 11.5px ${FONT_SANS}`;
  ctx.fillText(
    `${order.totalBundles || 0} ${(order.totalBundles || 0) === 1 ? "item" : "items"}${Number(order.totalPieces) > 0 ? ` · ${order.totalPieces} pcs` : ""} · Status: ${getOrderStatusLabel(order.status)}`,
    padX + 20,
    y + 92
  );

  // Right: Delivery + Payment Badge
  const rightX = dividerX + 20;
  const rightMaxW = width - padX - rightX - 18;
  ctx.textAlign = "left";
  ctx.fillStyle = "#64748B";
  ctx.font = `700 10px ${FONT_SANS}`;
  ctx.fillText("DELIVERY", rightX, y + 26);

  const payKey = String(order.paymentStatus || "").toLowerCase();
  const payColor =
    PAYMENT_BADGE_COLORS[payKey] ||
    PAYMENT_BADGE_COLORS["awaiting verification"];
  const payText = String(order.paymentStatus || "Awaiting Verification");
  ctx.font = `700 10.5px ${FONT_SANS}`;
  const pillW = Math.max(70, ctx.measureText(payText).width + 20);
  const pillX = width - padX - 18 - pillW;
  drawRoundRect(ctx, pillX, y + 14, pillW, 22, 11);
  ctx.fillStyle = payColor.bg;
  ctx.fill();
  ctx.strokeStyle = payColor.border;
  ctx.stroke();
  ctx.fillStyle = payColor.text;
  ctx.textAlign = "center";
  ctx.fillText(payText, pillX + pillW / 2, y + 28.5);

  ctx.textAlign = "left";
  ctx.fillStyle = "#0D1A3D";
  ctx.font = `700 13.5px ${FONT_SANS}`;
  ctx.fillText(
    wrapText(ctx, getDeliveryLabel(order), rightMaxW, 1)[0],
    rightX,
    y + 55
  );
  ctx.fillStyle = "#475569";
  ctx.font = `500 12px ${FONT_SANS}`;
  const addrLines = wrapText(ctx, getDeliveryAddress(order), rightMaxW, 2);
  addrLines.forEach((ln, li) => {
    ctx.fillText(ln, rightX, y + 75 + li * 16);
  });

  y += metaCardH + 24;

  // Bordered Striped Items Table
  ctx.save();
  drawRoundRect(ctx, padX, y, innerW, tableH, 12);
  ctx.clip();

  // Table Header Band
  ctx.fillStyle = "#F1F5FA";
  ctx.fillRect(padX, y, innerW, tableHeaderH);
  ctx.fillStyle = "#DCE4F0";
  ctx.fillRect(padX, y + tableHeaderH - 1, innerW, 1);

  ctx.fillStyle = "#526379";
  ctx.font = `700 10.5px ${FONT_SANS}`;
  ctx.textAlign = "left";
  ctx.fillText("ITEM", padX + 18, y + 24);
  ctx.textAlign = "center";
  ctx.fillText("QTY", colQtyX, y + 24);
  ctx.textAlign = "right";
  ctx.fillText("UNIT PRICE", colUnitRight, y + 24);
  ctx.fillText("AMOUNT", colAmountRight, y + 24);

  let ry = y + tableHeaderH;

  // Table Body Rows (Alternating subtle stripe)
  for (let idx = 0; idx < measuredItems.length; idx += 1) {
    const { item, lines, height: rowH } = measuredItems[idx];

    ctx.fillStyle = idx % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
    ctx.fillRect(padX, ry, innerW, rowH);

    const textTop = ry + 23;
    ctx.textAlign = "left";
    ctx.fillStyle = "#0D1A3D";
    ctx.font = `600 13.5px ${FONT_SANS}`;
    lines.forEach((ln, li) => {
      ctx.fillText(ln, padX + 18, textTop + li * 18);
    });

    const uType = String(item.unitType || "bundle").toLowerCase();
    const meta = [
      item.sku ? item.sku : null,
      uType === "bale"
        ? item.baleSizeLabel
          ? `Bale · ${item.baleSizeLabel}`
          : "Whole bale"
        : uType === "piece"
          ? "Piece"
          : `${item.bundleSize || 10} pieces/bundle`,
      uType !== "bale" && item.totalPieces ? `${item.totalPieces} pcs` : null,
    ]
      .filter(Boolean)
      .join(" · ");
    ctx.fillStyle = "#64748B";
    ctx.font = `500 11px ${FONT_SANS}`;
    ctx.fillText(meta, padX + 18, textTop + lines.length * 18 - 1);

    ctx.textAlign = "center";
    ctx.fillStyle = "#64748B";
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(`${item.qty || 1}`, colQtyX, ry + rowH / 2 + 4);

    ctx.textAlign = "right";
    ctx.fillStyle = "#64748B";
    ctx.font = `500 12.5px ${FONT_SANS}`;
    ctx.fillText(formatNaira(item.unitPrice || 0), colUnitRight, ry + rowH / 2 + 4);

    ctx.fillStyle = "#334155";
    ctx.font = `600 13.5px ${FONT_SANS}`;
    ctx.fillText(formatNaira(item.lineTotal || 0), colAmountRight, ry + rowH / 2 + 4);

    ry += rowH;
    if (idx < measuredItems.length - 1 || overflowCount > 0) {
      ctx.fillStyle = "#E8EEF5";
      ctx.fillRect(padX, ry - 1, innerW, 1);
    }
  }

  if (overflowCount > 0) {
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(padX, ry, innerW, 38);
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748B";
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(
      `+ ${overflowCount} more ${overflowCount === 1 ? "item" : "items"} (see full Invoice PDF)`,
      padX + 18,
      ry + 23
    );
  }
  ctx.restore();

  // Outer Table Border
  drawRoundRect(ctx, padX, y, innerW, tableH, 12);
  ctx.strokeStyle = "#DCE4F0";
  ctx.lineWidth = 1;
  ctx.stroke();

  y += tableH + 20;

  // Totals Summary Box
  drawRoundRect(ctx, padX, y, innerW, totalsBlockH, 14);
  ctx.fillStyle = "#F8FAFC";
  ctx.fill();
  ctx.strokeStyle = "#DCE4F0";
  ctx.stroke();

  let ty = y + 27;
  const drawTotalRow = (label, value, color = "#475569") => {
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748B";
    ctx.font = `500 12.5px ${FONT_SANS}`;
    ctx.fillText(label, padX + 22, ty);
    ctx.textAlign = "right";
    ctx.fillStyle = color;
    ctx.font = `500 13px ${FONT_SANS}`;
    ctx.fillText(value, width - padX - 22, ty);
    ty += 25;
  };

  drawTotalRow(
    `Subtotal (${order.totalBundles || 0} ${(order.totalBundles || 0) === 1 ? "item" : "items"})`,
    formatNaira(order.subtotal || 0),
    "#475569"
  );
  if (order.deliveryFee > 0) {
    drawTotalRow("Delivery Fee", formatNaira(order.deliveryFee), "#475569");
  } else if (order.deliveryMethod === "pickup") {
    drawTotalRow("Delivery Fee", "Free (Pickup)", "#047857");
  }
  if (order.discount > 0) {
    drawTotalRow("Discount", `-${formatNaira(order.discount)}`, "#047857");
  }

  // Crisp Light-Tinted TOTAL Band (clean navy ink on soft slate-blue surface)
  const bandY = ty + 2;
  const bandH = 50;
  drawRoundRect(ctx, padX + 14, bandY, innerW - 28, bandH, 10);
  ctx.fillStyle = "#EEF2F8";
  ctx.fill();
  ctx.strokeStyle = "#CBD7EA";
  ctx.lineWidth = 1;
  ctx.stroke();

  // Subtle navy left accent
  drawRoundRect(ctx, padX + 14, bandY + 10, 4, bandH - 20, 2);
  ctx.fillStyle = "#1E3A8A";
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "#334155";
  ctx.font = `700 12px ${FONT_SANS}`;
  ctx.fillText("TOTAL", padX + 32, bandY + 30);
  ctx.textAlign = "right";
  ctx.fillStyle = "#0A193F";
  ctx.font = `800 22px ${FONT_SANS}`;
  ctx.fillText(formatNaira(order.total || 0), width - padX - 28, bandY + 33);

  ty = bandY + bandH + 24;

  if (isPartPayment) {
    ctx.textAlign = "left";
    ctx.fillStyle = "#047857";
    ctx.font = `600 12.5px ${FONT_SANS}`;
    ctx.fillText(`Paid: ${formatNaira(order.amountPaid || 0)}`, padX + 22, ty);
    ctx.textAlign = "right";
    ctx.fillStyle = "#4338CA";
    ctx.font = `700 13px ${FONT_SANS}`;
    ctx.fillText(
      `Balance Due: ${formatNaira(order.balanceDue || 0)}`,
      width - padX - 22,
      ty
    );
  }

  y += totalsBlockH;

  // Payment Account Details (only when unpaid or part-paid)
  if (showBankDetails) {
    y += 18;
    drawRoundRect(ctx, padX, y, innerW, bankCardH, 12);
    ctx.fillStyle = "#FEF8EA";
    ctx.fill();
    ctx.strokeStyle = "#E6CFA0";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#8E6514";
    ctx.font = `700 10.5px ${FONT_SANS}`;
    ctx.fillText("OFFICIAL PAYMENT ACCOUNT", padX + 20, y + 24);
    ctx.fillStyle = "#0D1A3D";
    ctx.font = `700 16px ${FONT_SANS}`;
    ctx.fillText(
      `${STORE_INFO.bankAccount.bankName} · ${STORE_INFO.bankAccount.accountNumber}`,
      padX + 20,
      y + 47
    );
    ctx.fillStyle = "#5B6C84";
    ctx.font = `500 12px ${FONT_SANS}`;
    ctx.fillText(
      `Account Name: ${STORE_INFO.bankAccount.accountName} · Share your transfer receipt on WhatsApp`,
      padX + 20,
      y + 67
    );
    y += bankCardH;
  }

  // Footer
  y += 26;
  ctx.fillStyle = "#F1F5FA";
  ctx.fillRect(0, y, width, footerH);
  ctx.fillStyle = "#DCE4F0";
  ctx.fillRect(0, y, width, 1);

  ctx.textAlign = "center";
  ctx.fillStyle = "#0D1A3D";
  ctx.font = `700 13px ${FONT_SANS}`;
  ctx.fillText(
    `Thank you for shopping with ${STORE_INFO.name}`,
    width / 2,
    y + 28
  );
  ctx.fillStyle = "#64748B";
  ctx.font = `500 11.5px ${FONT_SANS}`;
  ctx.fillText(
    `${STORE_INFO.phone}  ·  ${STORE_INFO.website || "humaiddanstore.com"}`,
    width / 2,
    y + 48
  );

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not generate order image."))),
      "image/png"
    );
  });

  return { blob, filename: `Humaiddan-Order-${order.id || "ORDER"}.png` };
}

/**
 * Renders a crisp 2x retina Delivery Slip PNG card (dispatch-safe: NO prices).
 * Preserves the exact 755x353 aspect ratio of /logo.png inside a horizontal badge.
 */
export async function generateOrderDeliveryImageBlob(order) {
  if (!order) throw new Error("Order data is missing.");

  const width = 820;
  const padX = 40;
  const innerW = width - padX * 2;
  const dpr = 2;

  const colItemW = 470;
  const colQtyX = padX + 555;
  const colPcsRight = width - padX - 20;

  const items = Array.isArray(order.items) ? order.items : [];
  const maxVisibleItems = 14;
  const visibleItems = items.slice(0, maxVisibleItems);
  const overflowCount = Math.max(0, items.length - maxVisibleItems);

  const scratch = document.createElement("canvas");
  const sCtx = scratch.getContext("2d");
  sCtx.font = `600 13.5px ${FONT_SANS}`;
  const measuredItems = visibleItems.map((item) => {
    const lines = wrapText(sCtx, item.name || "Product", colItemW - 22, 2);
    return {
      item,
      lines,
      height: Math.max(54, 26 + lines.length * 18),
    };
  });

  const notesText = String(order.shippingAddress?.notes || "").trim();
  sCtx.font = `500 12.5px ${FONT_SANS}`;
  const noteLines = notesText ? wrapText(sCtx, notesText, innerW - 40, 3) : [];
  const notesCardH = noteLines.length > 0 ? 34 + noteLines.length * 18 + 14 : 0;

  const headerH = 128;
  const recipientCardH = 132;
  const tableHeaderH = 40;
  const tableBodyH =
    measuredItems.reduce((sum, entry) => sum + entry.height, 0) +
    (overflowCount > 0 ? 38 : 0);
  const tableH = tableHeaderH + tableBodyH;
  const totalsStripH = 56;
  const footerH = 66;

  const height =
    headerH +
    26 +
    recipientCardH +
    (notesCardH > 0 ? 16 + notesCardH : 0) +
    22 +
    tableH +
    16 +
    totalsStripH +
    26 +
    footerH;

  const canvas = document.createElement("canvas");
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);

  // Midnight Navy Header
  ctx.fillStyle = "#0D1A3D";
  ctx.fillRect(0, 0, width, headerH);
  ctx.fillStyle = "#C9A24B";
  ctx.fillRect(0, headerH - 4, width, 4);

  const logo = await loadImage("/logo.png");
  if (logo) {
    const badgeW = 166;
    const badgeH = 78;
    const badgeY = Math.round((headerH - 4 - badgeH) / 2);
    drawRoundRect(ctx, padX, badgeY, badgeW, badgeH, 14);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.save();
    drawRoundRect(ctx, padX, badgeY, badgeW, badgeH, 14);
    ctx.clip();
    drawImageContain(ctx, logo, padX + 12, badgeY + 8, badgeW - 24, badgeH - 16);
    ctx.restore();
  }

  ctx.textAlign = "right";
  ctx.fillStyle = "#E6CFA0";
  ctx.font = `700 10.5px ${FONT_SANS}`;
  ctx.fillText("DELIVERY SLIP", width - padX, 44);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `700 22px ${FONT_MONO}`;
  ctx.fillText(String(order.id || ""), width - padX, 73);
  const dateLabel = formatShortOrderDate(order.createdAt);
  if (dateLabel) {
    ctx.fillStyle = "#CBD5E1";
    ctx.font = `500 12px ${FONT_SANS}`;
    ctx.fillText(dateLabel, width - padX, 94);
  }

  let y = headerH + 26;

  // Recipient & Destination Card (prominent for rider/park!)
  drawRoundRect(ctx, padX, y, innerW, recipientCardH, 14);
  ctx.fillStyle = "#F8FAFC";
  ctx.fill();
  ctx.strokeStyle = "#DCE4F0";
  ctx.lineWidth = 1;
  ctx.stroke();

  const dividerX = padX + innerW * 0.48;
  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(dividerX, y + 18, 1, recipientCardH - 36);

  const leftMaxW = dividerX - padX - 32;
  ctx.textAlign = "left";
  ctx.fillStyle = "#64748B";
  ctx.font = `700 10px ${FONT_SANS}`;
  ctx.fillText("DELIVER TO", padX + 20, y + 28);
  ctx.fillStyle = "#0D1A3D";
  ctx.font = `700 18px ${FONT_SANS}`;
  ctx.fillText(
    wrapText(ctx, order.customer?.name || "Customer", leftMaxW, 1)[0],
    padX + 20,
    y + 56
  );
  ctx.fillStyle = "#0D1A3D";
  ctx.font = `700 15px ${FONT_MONO}`;
  ctx.fillText(
    wrapText(ctx, order.customer?.phone || "No phone", leftMaxW, 1)[0],
    padX + 20,
    y + 82
  );
  if (order.customer?.businessName) {
    ctx.fillStyle = "#5B6C84";
    ctx.font = `500 12px ${FONT_SANS}`;
    ctx.fillText(
      wrapText(ctx, order.customer.businessName, leftMaxW, 1)[0],
      padX + 20,
      y + 106
    );
  }

  const rightX = dividerX + 20;
  const rightMaxW = width - padX - rightX - 18;
  ctx.fillStyle = "#64748B";
  ctx.font = `700 10px ${FONT_SANS}`;
  ctx.fillText("METHOD & DESTINATION", rightX, y + 28);
  ctx.fillStyle = "#0369A1";
  ctx.font = `700 14.5px ${FONT_SANS}`;
  ctx.fillText(
    wrapText(ctx, getDeliveryLabel(order), rightMaxW, 1)[0],
    rightX,
    y + 54
  );
  ctx.fillStyle = "#0D1A3D";
  ctx.font = `500 13px ${FONT_SANS}`;
  const destLines = wrapText(ctx, getDeliveryAddress(order), rightMaxW, 2);
  destLines.forEach((ln, li) => {
    ctx.fillText(ln, rightX, y + 78 + li * 18);
  });

  y += recipientCardH;

  if (notesCardH > 0) {
    y += 16;
    drawRoundRect(ctx, padX, y, innerW, notesCardH, 12);
    ctx.fillStyle = "#FEF8EA";
    ctx.fill();
    ctx.strokeStyle = "#E6CFA0";
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#8E6514";
    ctx.font = `700 10px ${FONT_SANS}`;
    ctx.fillText("DELIVERY INSTRUCTIONS", padX + 20, y + 22);
    ctx.fillStyle = "#5C4308";
    ctx.font = `500 12.5px ${FONT_SANS}`;
    noteLines.forEach((ln, li) => {
      ctx.fillText(ln, padX + 20, y + 44 + li * 18);
    });
    y += notesCardH;
  }

  y += 22;

  // Bordered Striped Pack Checklist Table (NO prices)
  ctx.save();
  drawRoundRect(ctx, padX, y, innerW, tableH, 12);
  ctx.clip();

  ctx.fillStyle = "#F1F5FA";
  ctx.fillRect(padX, y, innerW, tableHeaderH);
  ctx.fillStyle = "#DCE4F0";
  ctx.fillRect(padX, y + tableHeaderH - 1, innerW, 1);

  ctx.fillStyle = "#526379";
  ctx.font = `700 10.5px ${FONT_SANS}`;
  ctx.textAlign = "left";
  ctx.fillText("ITEM TO PACK", padX + 18, y + 24);
  ctx.textAlign = "center";
  ctx.fillText("BUNDLES", colQtyX, y + 24);
  ctx.textAlign = "right";
  ctx.fillText("PIECES", colPcsRight, y + 24);

  let ry = y + tableHeaderH;
  for (let idx = 0; idx < measuredItems.length; idx += 1) {
    const { item, lines, height: rowH } = measuredItems[idx];

    ctx.fillStyle = idx % 2 === 1 ? "#F8FAFC" : "#FFFFFF";
    ctx.fillRect(padX, ry, innerW, rowH);

    // Checkbox outline
    drawRoundRect(ctx, padX + 18, ry + rowH / 2 - 8, 16, 16, 4);
    ctx.strokeStyle = "#94A3B8";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const textTop = ry + 22;
    ctx.textAlign = "left";
    ctx.fillStyle = "#0D1A3D";
    ctx.font = `600 13.5px ${FONT_SANS}`;
    lines.forEach((ln, li) => {
      ctx.fillText(ln, padX + 46, textTop + li * 18);
    });
    if (item.sku) {
      ctx.fillStyle = "#64748B";
      ctx.font = `500 11px ${FONT_MONO}`;
      ctx.fillText(item.sku, padX + 46, textTop + lines.length * 18 - 2);
    }

    ctx.textAlign = "center";
    ctx.fillStyle = "#0D1A3D";
    ctx.font = `700 13.5px ${FONT_SANS}`;
    ctx.fillText(`${item.qty || 1}`, colQtyX, ry + rowH / 2 + 4);

    ctx.textAlign = "right";
    ctx.fillStyle = "#475569";
    ctx.font = `600 13px ${FONT_SANS}`;
    const uType = String(item.unitType || "bundle").toLowerCase();
    const pcsText =
      uType === "bale"
        ? item.baleSizeLabel || "Bale"
        : `${uType === "piece" ? item.qty || 1 : item.totalPieces || (item.qty || 1) * (item.bundleSize || 10)} pcs`;
    ctx.fillText(pcsText, colPcsRight, ry + rowH / 2 + 4);

    ry += rowH;
    if (idx < measuredItems.length - 1 || overflowCount > 0) {
      ctx.fillStyle = "#E8EEF5";
      ctx.fillRect(padX, ry - 1, innerW, 1);
    }
  }

  if (overflowCount > 0) {
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(padX, ry, innerW, 38);
    ctx.textAlign = "left";
    ctx.fillStyle = "#64748B";
    ctx.font = `600 12px ${FONT_SANS}`;
    ctx.fillText(
      `+ ${overflowCount} more ${overflowCount === 1 ? "item" : "items"} (see full Delivery Slip PDF)`,
      padX + 18,
      ry + 23
    );
  }
  ctx.restore();

  drawRoundRect(ctx, padX, y, innerW, tableH, 12);
  ctx.strokeStyle = "#DCE4F0";
  ctx.lineWidth = 1;
  ctx.stroke();

  y += tableH + 16;

  // Total Package Summary Strip
  drawRoundRect(ctx, padX, y, innerW, totalsStripH, 12);
  ctx.fillStyle = "#EEF2FA";
  ctx.fill();
  ctx.strokeStyle = "#D8E2F5";
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#0D1A3D";
  ctx.font = `700 13.5px ${FONT_SANS}`;
  ctx.fillText(
    `TOTAL PACKAGE:  ${items.length} ${items.length === 1 ? "line item" : "line items"}`,
    padX + 20,
    y + 33
  );
  ctx.textAlign = "right";
  ctx.fillStyle = "#0D1A3D";
  ctx.font = `800 15.5px ${FONT_SANS}`;
  ctx.fillText(
    `${order.totalBundles || 0} ${(order.totalBundles || 0) === 1 ? "item" : "items"}${Number(order.totalPieces) > 0 ? ` · ${order.totalPieces} pcs` : ""}`,
    width - padX - 20,
    y + 34
  );

  y += totalsStripH + 26;

  // Footer
  ctx.fillStyle = "#F1F5FA";
  ctx.fillRect(0, y, width, footerH);
  ctx.fillStyle = "#DCE4F0";
  ctx.fillRect(0, y, width, 1);

  ctx.textAlign = "center";
  ctx.fillStyle = "#0D1A3D";
  ctx.font = `700 12.5px ${FONT_SANS}`;
  ctx.fillText(
    `Sender: ${STORE_INFO.name} · ${STORE_INFO.phone}`,
    width / 2,
    y + 28
  );
  ctx.fillStyle = "#64748B";
  ctx.font = `500 11.5px ${FONT_SANS}`;
  ctx.fillText(
    "Please inspect package count on handover",
    width / 2,
    y + 48
  );

  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Could not generate delivery image."))),
      "image/png"
    );
  });

  return { blob, filename: `Humaiddan-Delivery-${order.id || "ORDER"}.png` };
}

export function buildOrderDeliveryText(order) {
  if (!order) return "";
  const items = Array.isArray(order.items) ? order.items : [];
  const dest = getDeliveryAddress(order);
  return [
    `*Humaiddan Stores - Delivery Slip (${order.id})*`,
    `Deliver To: ${order.customer?.name || "Customer"}`,
    order.customer?.phone ? `Phone: ${order.customer.phone}` : null,
    `Method: ${getDeliveryLabel(order)}`,
    `Destination: ${dest}`,
    order.shippingAddress?.notes ? `Note: ${order.shippingAddress.notes}` : null,
    ``,
    `*Package (${order.totalBundles || 0} ${(order.totalBundles || 0) === 1 ? "item" : "items"}${Number(order.totalPieces) > 0 ? ` / ${order.totalPieces} pcs` : ""}):*`,
    ...items.map((i) => {
      const uType = String(i.unitType || "bundle").toLowerCase();
      if (uType === "bale") {
        return `• ${i.name} x${i.qty || 1} ${Number(i.qty || 1) === 1 ? "bale" : "bales"}${i.baleSizeLabel ? ` (${i.baleSizeLabel})` : ""}`;
      }
      if (uType === "piece") {
        return `• ${i.name} x${i.qty || 1} ${Number(i.qty || 1) === 1 ? "pc" : "pcs"}`;
      }
      return `• ${i.name} x${i.qty || 1} (${i.totalPieces || (i.qty || 1) * (i.bundleSize || 10)} pcs)`;
    }),
    ``,
    `Sender: Humaiddan Stores (${STORE_INFO.phone})`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function buildCustomerWhatsAppUrl(phone = "", text = "") {
  return buildSafeWhatsAppUrl(phone, text);
}

export function canUseNativeFileShare(file) {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") {
    return false;
  }
  if (!file) return false;
  if (typeof navigator.canShare !== "function") return false;
  try {
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export function canCopyImageToClipboard() {
  return (
    typeof navigator !== "undefined" &&
    typeof window !== "undefined" &&
    typeof window.ClipboardItem === "function" &&
    typeof navigator.clipboard?.write === "function"
  );
}

export async function copyImageBlobToClipboard(blob) {
  if (!canCopyImageToClipboard()) {
    throw new Error("Image copy is not supported in this browser.");
  }
  await navigator.clipboard.write([
    new window.ClipboardItem({ "image/png": blob }),
  ]);
}
