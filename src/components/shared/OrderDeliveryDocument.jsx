"use client";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";
import {
  INK,
  PDF_FONT_BODY,
  PDF_FONT_DISPLAY,
  formatPdfDate,
  getOrderRef,
  uniqueJoin,
} from "@/components/shared/pdf-theme";

// Distinct monochrome-safe badge styles so PARK, RIDER, and PICKUP read
// unmistakably on both screen and black-and-white laser/thermal printers.
const DELIVERY_META = {
  park: {
    badge: "PARK",
    bg: "#FFFFFF",
    text: INK.navy,
    border: "#FFFFFF",
  },
  dispatch: {
    badge: "RIDER",
    bg: "transparent",
    text: "#FFFFFF",
    border: "#FFFFFF",
  },
  pickup: {
    badge: "PICKUP",
    bg: "#FFFFFF",
    text: INK.navy,
    border: "#FFFFFF",
  },
};

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

// Standalone label matches exact 2x4 cell proportion (105 x 74.25 mm)
const SINGLE_W = 297.64;
const SINGLE_H = 210.47;

function formatLocalNigerianPhone(raw = "") {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("234") && digits.length === 13) {
    return `0${digits.slice(3)}`;
  }
  if (digits.length === 10 && /^[789]/.test(digits)) {
    return `0${digits}`;
  }
  return digits.startsWith("0") ? digits : String(raw || "").trim();
}

const s = StyleSheet.create({
  a4Page: {
    fontFamily: PDF_FONT_BODY,
    color: INK.navy,
    backgroundColor: "#FFFFFF",
    width: A4_WIDTH,
    height: A4_HEIGHT,
    position: "relative",
  },
  singlePage: {
    fontFamily: PDF_FONT_BODY,
    color: INK.navy,
    backgroundColor: "#FFFFFF",
    padding: 7,
  },
  gridRow: {
    flexDirection: "row",
    width: A4_WIDTH,
  },
  cell: {
    padding: 8.5,
  },
  cutVertical: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: A4_WIDTH / 2,
    borderLeftWidth: 0.7,
    borderLeftColor: "#64748B",
    borderLeftStyle: "dashed",
  },
  cutHorizontal: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopWidth: 0.7,
    borderTopColor: "#64748B",
    borderTopStyle: "dashed",
  },
  crossV: {
    position: "absolute",
    width: 1,
    height: 10,
    backgroundColor: "#334155",
  },
  crossH: {
    position: "absolute",
    width: 10,
    height: 1,
    backgroundColor: "#334155",
  },
  emptySlot: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 0.6,
    borderStyle: "dashed",
    borderColor: "#CBD5E1",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 6.2,
    color: "#94A3B8",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  card: {
    width: "100%",
    height: "100%",
    borderWidth: 1.2,
    borderColor: INK.navy,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
    flexDirection: "column",
    justifyContent: "space-between",
    overflow: "hidden",
  },
  topBand: {
    backgroundColor: INK.navy,
    paddingHorizontal: 12,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopLeftRadius: 4.5,
    borderTopRightRadius: 4.5,
  },
  topBandCompact: {
    paddingHorizontal: 10,
    paddingVertical: 4.5,
  },
  topLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6.5,
  },
  refText: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 9.2,
    color: "#FFFFFF",
    letterSpacing: 0.4,
  },
  refTextCompact: {
    fontSize: 8.2,
  },
  modePill: {
    borderRadius: 99,
    borderWidth: 0.9,
    paddingHorizontal: 7,
    paddingVertical: 1.5,
  },
  modeText: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 6,
    fontWeight: 700,
    letterSpacing: 0.7,
  },
  topDate: {
    fontSize: 6.4,
    fontWeight: 500,
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  topDateCompact: {
    fontSize: 5.7,
  },
  body: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  bodyCompact: {
    paddingHorizontal: 10,
    paddingVertical: 4.5,
  },
  microLabel: {
    fontSize: 5.4,
    fontWeight: 700,
    letterSpacing: 1,
    textTransform: "uppercase",
    color: "#334155",
    marginBottom: 1.5,
  },
  toName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 16.5,
    lineHeight: 1.15,
    color: INK.navy,
    letterSpacing: -0.25,
  },
  toNameCompact: {
    fontSize: 14,
    lineHeight: 1.14,
  },
  phoneRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  phoneRowCompact: {
    marginTop: 4.5,
    gap: 5,
  },
  phoneTag: {
    width: 24,
    textAlign: "center",
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 5.4,
    fontWeight: 700,
    letterSpacing: 0.45,
    color: "#FFFFFF",
    backgroundColor: INK.navy,
    paddingVertical: 1.9,
    borderRadius: 2.5,
  },
  phoneLine: {
    flex: 1,
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 10.6,
    fontWeight: 700,
    color: INK.navy,
    letterSpacing: 0.25,
    lineHeight: 1.2,
  },
  phoneLineCompact: {
    fontSize: 9.2,
  },
  destBox: {
    marginTop: 7,
    paddingVertical: 5.5,
    paddingHorizontal: 8.5,
    backgroundColor: "#FFFFFF",
    borderWidth: 0.85,
    borderColor: "#334155",
    borderRadius: 4,
  },
  destBoxCompact: {
    marginTop: 5,
    paddingVertical: 4.5,
    paddingHorizontal: 7.5,
  },
  destLine: {
    fontSize: 9,
    lineHeight: 1.28,
    color: INK.navy,
  },
  destLineCompact: {
    fontSize: 7.9,
    lineHeight: 1.24,
  },
  destPrimary: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    color: INK.navy,
  },
  destSecondary: {
    fontFamily: PDF_FONT_BODY,
    fontWeight: 500,
    color: "#334155",
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1.2,
    borderTopColor: INK.navy,
    borderBottomLeftRadius: 4.5,
    borderBottomRightRadius: 4.5,
  },
  footerCompact: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  fromCol: {
    flexDirection: "column",
    justifyContent: "center",
  },
  fromBrand: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 8.4,
    letterSpacing: 0.75,
    color: INK.navy,
  },
  fromBrandCompact: {
    fontSize: 7.4,
  },
  fromPhone: {
    marginTop: 1.5,
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 10,
    fontWeight: 700,
    color: INK.navy,
    letterSpacing: 0.3,
  },
  fromPhoneCompact: {
    fontSize: 8.6,
  },
  totalPill: {
    borderWidth: 0.85,
    borderColor: INK.navy,
    borderRadius: 99,
    paddingHorizontal: 7.5,
    paddingVertical: 2.5,
    alignItems: "center",
    justifyContent: "center",
  },
  totalText: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 7,
    fontWeight: 700,
    color: INK.navy,
    letterSpacing: 0.25,
  },
  totalTextCompact: {
    fontSize: 6.2,
  },
});

function extractPhones(order) {
  const rawChunks = [];
  if (order?.customer?.phone) rawChunks.push(String(order.customer.phone));
  if (order?.customer?.altPhone) rawChunks.push(String(order.customer.altPhone));
  if (order?.shippingAddress?.phone) rawChunks.push(String(order.shippingAddress.phone));
  if (order?.shippingAddress?.altPhone) rawChunks.push(String(order.shippingAddress.altPhone));

  const notes = String(order?.shippingAddress?.notes || "");
  const altMatch = notes.match(/alt(?:\s+phone)?\s*[:=-]\s*([^·;\n]+)/i);
  if (altMatch?.[1]) rawChunks.push(altMatch[1]);

  const seen = new Set();
  const list = [];
  for (const chunk of rawChunks) {
    for (const part of chunk.split(/[,;/|\n]+/)) {
      const formatted = formatLocalNigerianPhone(part);
      const digits = formatted.replace(/\D/g, "");
      if (digits.length < 7 || seen.has(digits)) continue;
      seen.add(digits);
      list.push(formatted);
    }
  }
  return list;
}

/**
 * Monochrome-ready shipping label card:
 * - Zero prices, zero payment status, zero notes, zero filler copy.
 * - Nigerian numbers normalized to local 0... format on one clean comma-separated line.
 * - Location on one crisp line inside a borderless-tint dark-hairline box.
 * - Compact total pill, prominent sender phone, zero vertical overflow.
 */
export function ShippingLabelCard({ order, compact = false }) {
  const ref = getOrderRef(order);
  const methodKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const isPickup = methodKey === "pickup";
  const meta = DELIVERY_META[methodKey] || DELIVERY_META.dispatch;
  const addr = order?.shippingAddress || {};
  const customer = order?.customer || {};
  const phones = extractPhones(order).slice(0, 3);
  const orderDate = formatPdfDate(order?.createdAt || order?.date);
  const cityState = uniqueJoin([addr.city, addr.state]);
  const lineCount = Array.isArray(order?.items) ? order.items.length : 0;

  const street = String(addr.street || "").trim();
  const park = methodKey === "park" ? String(addr.preferredPark || "").trim() : "";

  const destPrimary = park || street || cityState;
  const destSecondary = park
    ? uniqueJoin([street, cityState], ", ")
    : street
      ? cityState
      : "";

  const totalItemsLabel = `${lineCount} ${lineCount === 1 ? "item" : "items"}`;
  const senderPhone = formatLocalNigerianPhone(STORE_INFO.phone);

  return (
    <View style={s.card}>
      {/* Solid High-Contrast Header Band */}
      <View style={[s.topBand, compact && s.topBandCompact]}>
        <View style={s.topLeft}>
          <Text style={[s.refText, compact && s.refTextCompact]}>#{ref}</Text>
          <View
            style={[
              s.modePill,
              { backgroundColor: meta.bg, borderColor: meta.border },
            ]}
          >
            <Text style={[s.modeText, { color: meta.text }]}>{meta.badge}</Text>
          </View>
        </View>
        {orderDate ? (
          <Text style={[s.topDate, compact && s.topDateCompact]}>
            {orderDate}
          </Text>
        ) : null}
      </View>

      {/* Main Content: Name + Single-Line Phones + Single-Line Location */}
      <View style={[s.body, compact && s.bodyCompact]}>
        {!isPickup ? <Text style={s.microLabel}>To</Text> : null}
        <Text style={[s.toName, compact && s.toNameCompact]}>
          {customer.name || "Customer"}
        </Text>

        {phones.length > 0 ? (
          <View style={[s.phoneRow, compact && s.phoneRowCompact]}>
            <Text style={s.phoneTag}>TEL</Text>
            <Text
              style={[s.phoneLine, compact && s.phoneLineCompact]}
              maxLines={1}
            >
              {phones.join(", ")}
            </Text>
          </View>
        ) : null}

        {!isPickup && destPrimary ? (
          <View style={[s.destBox, compact && s.destBoxCompact]}>
            <Text
              style={[s.destLine, compact && s.destLineCompact]}
              maxLines={1}
            >
              <Text style={s.destPrimary}>{destPrimary}</Text>
              {destSecondary ? (
                <Text style={s.destSecondary}>{`, ${destSecondary}`}</Text>
              ) : null}
            </Text>
          </View>
        ) : null}
      </View>

      {/* High-Contrast Footer: Sender Wordmark & Local Phone  |  Small Total Pill */}
      <View style={[s.footer, compact && s.footerCompact]}>
        <View style={s.fromCol}>
          <Text style={[s.fromBrand, compact && s.fromBrandCompact]}>
            HUMAIDDAN STORES
          </Text>
          <Text style={[s.fromPhone, compact && s.fromPhoneCompact]}>
            {senderPhone}
          </Text>
        </View>

        <View style={s.totalPill}>
          <Text style={[s.totalText, compact && s.totalTextCompact]}>
            {totalItemsLabel}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * Single-order compact shipping label PDF (105 x 74 mm).
 * Monochrome-ready, zero prices, zero payment status, zero overflow.
 */
export function OrderDeliveryDocument({ order }) {
  const ref = getOrderRef(order);
  return (
    <Document
      title={`Humaiddan Stores Shipping Label ${ref}`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      <Page size={[SINGLE_W, SINGLE_H]} style={s.singlePage}>
        <ShippingLabelCard order={order} compact={false} />
      </Page>
    </Document>
  );
}

/**
 * Batch A4 Shipping Label Sheet.
 * Supports:
 * - perPage = 6 (2x3 grid, spacious)
 * - perPage = 8 (2x4 grid, compact)
 * Dashed cut lines with exact intersection crosshairs.
 */
export function OrderDeliveryBatchDocument({ orders = [], perPage = 6 }) {
  const rows = perPage === 8 ? 4 : 3;
  const cols = 2;
  const slotsPerPage = rows * cols;
  const cellWidth = A4_WIDTH / cols;
  const cellHeight = A4_HEIGHT / rows;
  const compact = rows === 4;

  const pages = [];
  for (let i = 0; i < orders.length; i += slotsPerPage) {
    const slice = orders.slice(i, i + slotsPerPage);
    while (slice.length < slotsPerPage) slice.push(null);
    pages.push(slice);
  }
  if (pages.length === 0) {
    pages.push(Array(slotsPerPage).fill(null));
  }

  return (
    <Document
      title={`Humaiddan Stores Shipping Labels (${orders.length})`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      {pages.map((slots, pageIdx) => (
        <Page key={`sheet-${pageIdx}`} size="A4" style={s.a4Page}>
          {Array.from({ length: rows }).map((_, rowIdx) => (
            <View
              key={`row-${rowIdx}`}
              style={[s.gridRow, { height: cellHeight }]}
            >
              {[0, 1].map((colIdx) => {
                const slot = slots[rowIdx * cols + colIdx];
                return (
                  <View
                    key={`cell-${rowIdx}-${colIdx}`}
                    style={[s.cell, { width: cellWidth, height: cellHeight }]}
                  >
                    {slot ? (
                      <ShippingLabelCard order={slot} compact={compact} />
                    ) : (
                      <View style={s.emptySlot}>
                        <Text style={s.emptyText}>Open slot</Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          ))}

          {/* Hairline dashed cut lines + exact geometric intersection crosshairs */}
          <View style={s.cutVertical} fixed />
          {Array.from({ length: rows - 1 }).map((_, idx) => {
            const y = cellHeight * (idx + 1);
            return (
              <View key={`cut-${idx}`}>
                <View style={[s.cutHorizontal, { top: y }]} fixed />
                <View
                  style={[s.crossV, { left: A4_WIDTH / 2 - 0.5, top: y - 5 }]}
                  fixed
                />
                <View
                  style={[s.crossH, { left: A4_WIDTH / 2 - 5, top: y - 0.5 }]}
                  fixed
                />
              </View>
            );
          })}
        </Page>
      ))}
    </Document>
  );
}
