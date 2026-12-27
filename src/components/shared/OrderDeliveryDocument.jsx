"use client";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";
import {
  INK,
  PDF_FONT_BODY,
  PDF_FONT_DISPLAY,
  formatPdfDate,
  getOrderPayment,
  getOrderRef,
  paymentTone,
  tint,
  uniqueJoin,
} from "@/components/shared/pdf-theme";

const DELIVERY_META = {
  pickup: { badge: "PICKUP", dot: "#93C5FD", pillText: "#FFFFFF" },
  dispatch: { badge: "LAGOS RIDER", dot: "#7DD3FC", pillText: "#FFFFFF" },
  park: { badge: "PARK WAYBILL", dot: "#FCD34D", pillText: "#FDE68A" },
};

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

// Standalone label matches exact 2x4 cell proportion (105 x 74.25 mm)
const SINGLE_W = 297.64;
const SINGLE_H = 210.47;

const s = StyleSheet.create({
  a4Page: {
    fontFamily: PDF_FONT_BODY,
    color: INK.text,
    backgroundColor: "#FFFFFF",
    width: A4_WIDTH,
    height: A4_HEIGHT,
    position: "relative",
  },
  singlePage: {
    fontFamily: PDF_FONT_BODY,
    color: INK.text,
    backgroundColor: "#FFFFFF",
    padding: 8,
  },
  gridRow: {
    flexDirection: "row",
    width: A4_WIDTH,
  },
  cell: {
    padding: 9,
  },
  cutVertical: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: A4_WIDTH / 2,
    borderLeftWidth: 0.65,
    borderLeftColor: "#94A3B8",
    borderLeftStyle: "dashed",
  },
  cutHorizontal: {
    position: "absolute",
    left: 0,
    right: 0,
    borderTopWidth: 0.65,
    borderTopColor: "#94A3B8",
    borderTopStyle: "dashed",
  },
  crossV: {
    position: "absolute",
    width: 1,
    height: 10,
    backgroundColor: "#64748B",
  },
  crossH: {
    position: "absolute",
    width: 10,
    height: 1,
    backgroundColor: "#64748B",
  },
  emptySlot: {
    flex: 1,
    borderRadius: 6,
    borderWidth: 0.5,
    borderStyle: "dashed",
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyText: {
    fontSize: 6.2,
    color: "#CBD5E1",
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  card: {
    flex: 1,
    borderWidth: 0.9,
    borderColor: INK.navy,
    borderRadius: 6.5,
    backgroundColor: "#FFFFFF",
    flexDirection: "column",
    justifyContent: "space-between",
  },
  topBand: {
    backgroundColor: INK.navy,
    paddingHorizontal: 14,
    paddingVertical: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopLeftRadius: 5.5,
    borderTopRightRadius: 5.5,
  },
  topBandCompact: {
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  refText: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 9.5,
    color: "#FFFFFF",
    letterSpacing: 0.45,
  },
  refTextCompact: {
    fontSize: 8.6,
  },
  modeWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3.5,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: 7.5,
    paddingVertical: 2.2,
  },
  modeDot: {
    width: 4,
    height: 4,
    borderRadius: 99,
  },
  modeText: {
    fontSize: 5.7,
    fontWeight: 600,
    letterSpacing: 0.55,
  },
  body: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  bodyCompact: {
    paddingHorizontal: 11,
    paddingVertical: 6,
  },
  microLabel: {
    fontSize: 5.8,
    fontWeight: 600,
    letterSpacing: 0.9,
    textTransform: "uppercase",
    color: "#94A3B8",
    marginBottom: 2.5,
  },
  toName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 15,
    lineHeight: 1.18,
    color: INK.navy,
    letterSpacing: -0.2,
  },
  toNameCompact: {
    fontSize: 12.6,
    lineHeight: 1.16,
  },
  phonesWrap: {
    marginTop: 5.5,
    flexDirection: "column",
    gap: 3,
  },
  phonesWrapCompact: {
    marginTop: 4.5,
    gap: 2.4,
  },
  phoneRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5.5,
  },
  phoneTag: {
    width: 22,
    textAlign: "center",
    fontSize: 5.4,
    fontWeight: 600,
    letterSpacing: 0.4,
    color: "#475569",
    backgroundColor: "#F1F5F9",
    paddingVertical: 1.5,
    borderRadius: 2.5,
  },
  toPhone: {
    fontSize: 10.2,
    fontWeight: 600,
    color: INK.navy,
    letterSpacing: 0.25,
    lineHeight: 1.2,
  },
  toPhoneCompact: {
    fontSize: 9,
  },
  altPhone: {
    fontSize: 9.2,
    fontWeight: 600,
    color: "#334155",
    letterSpacing: 0.2,
    lineHeight: 1.2,
  },
  altPhoneCompact: {
    fontSize: 8.1,
  },
  destBox: {
    marginTop: 7,
    paddingVertical: 5,
    paddingHorizontal: 8.5,
    backgroundColor: "#F4F7FB",
    borderLeftWidth: 2.5,
    borderLeftColor: INK.navy,
    borderRadius: 3,
  },
  destBoxCompact: {
    marginTop: 5.5,
    paddingVertical: 4.2,
    paddingHorizontal: 7.5,
  },
  destPrimary: {
    fontSize: 8.4,
    fontWeight: 600,
    color: INK.navy,
    lineHeight: 1.32,
  },
  destPrimaryCompact: {
    fontSize: 7.4,
    lineHeight: 1.26,
  },
  destSecondary: {
    marginTop: 1.6,
    fontSize: 7.2,
    color: "#475569",
    lineHeight: 1.28,
  },
  destSecondaryCompact: {
    fontSize: 6.4,
    lineHeight: 1.22,
  },
  pickupNote: {
    marginTop: 6.5,
    fontSize: 7.4,
    color: "#475569",
    lineHeight: 1.3,
  },
  noteLine: {
    marginTop: 3.2,
    fontSize: 6.4,
    color: "#64748B",
    lineHeight: 1.26,
  },
  parcelBand: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 5.5,
    backgroundColor: "#F8FAFC",
    borderTopWidth: 0.6,
    borderTopColor: "#E2E8F0",
    borderBottomWidth: 1.4,
    borderBottomColor: INK.gold,
  },
  parcelBandCompact: {
    paddingHorizontal: 11,
    paddingVertical: 4.6,
  },
  parcelLeft: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  parcelLabel: {
    fontSize: 5.4,
    fontWeight: 600,
    letterSpacing: 0.75,
    textTransform: "uppercase",
    color: "#64748B",
  },
  parcelValue: {
    fontSize: 8.1,
    fontWeight: 600,
    color: INK.navy,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 99,
    borderWidth: 0.6,
    paddingHorizontal: 7.5,
    paddingVertical: 2.2,
    gap: 3.5,
  },
  statusDot: {
    width: 4,
    height: 4,
    borderRadius: 99,
  },
  statusText: {
    fontSize: 5.8,
    fontWeight: 600,
    letterSpacing: 0.45,
  },
  fromBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 6.5,
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 5.5,
    borderBottomRightRadius: 5.5,
  },
  fromBarCompact: {
    paddingHorizontal: 11,
    paddingVertical: 5.2,
  },
  fromLeft: {
    flexDirection: "column",
  },
  fromLabel: {
    fontSize: 5.1,
    fontWeight: 600,
    color: "#94A3B8",
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginBottom: 1.4,
  },
  fromBrand: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 8.8,
    letterSpacing: 0.65,
    color: INK.navy,
  },
  fromBrandCompact: {
    fontSize: 7.8,
  },
  fromRight: {
    alignItems: "flex-end",
  },
  fromPhone: {
    fontSize: 8.4,
    fontWeight: 600,
    color: INK.navy,
    letterSpacing: 0.25,
  },
  fromPhoneCompact: {
    fontSize: 7.5,
  },
  fromDate: {
    marginTop: 1.4,
    fontSize: 5.7,
    color: "#94A3B8",
  },
});

function getStatusBadgeLabel(paymentStatus) {
  const st = String(paymentStatus || "").toLowerCase();
  if (st === "paid") return "PAID";
  if (st === "verified") return "VERIFIED";
  if (st === "part payment") return "PART PAID";
  if (st === "rejected") return "REJECTED";
  if (st === "refunded") return "REFUNDED";
  return "UNPAID";
}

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
      const cleaned = part.trim();
      const digits = cleaned.replace(/\D/g, "");
      if (digits.length < 7 || seen.has(digits)) continue;
      seen.add(digits);
      list.push(cleaned);
    }
  }
  return list;
}

function getCleanNote(order, max = 64) {
  const raw = String(order?.shippingAddress?.notes || "");
  if (!raw) return "";
  const cleaned = raw
    .split(/\s*·\s*/)
    .map((p) => p.trim())
    .filter((p) => p && !/^alt(?:\s+phone)?\s*[:=-]/i.test(p))
    .join(" · ");
  if (!cleaned) return "";
  return cleaned.length > max ? `${cleaned.slice(0, max - 3)}...` : cleaned;
}

/**
 * Clean luxury shipping label card — ZERO prices, full typographic sender wordmark,
 * elevated destination callout box, and all customer phone numbers.
 */
export function ShippingLabelCard({ order, compact = false }) {
  const ref = getOrderRef(order);
  const methodKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const isPickup = methodKey === "pickup";
  const meta = DELIVERY_META[methodKey] || DELIVERY_META.dispatch;
  const addr = order?.shippingAddress || {};
  const customer = order?.customer || {};
  const phones = extractPhones(order);
  const { paymentStatus } = getOrderPayment(order);
  const tone = paymentTone(paymentStatus);
  const badgeFg = tone === INK.gold ? "#475569" : tone;
  const badgeBorder = tone === INK.gold ? "#CBD5E1" : tint(tone, 0.35);
  const badgeBg = tone === INK.gold ? "#F1F5F9" : tint(tone, 0.09);
  const orderDate = formatPdfDate(order?.createdAt || order?.date);
  const cityState = uniqueJoin([addr.city, addr.state]);
  const lineCount = Array.isArray(order?.items) ? order.items.length : 0;

  const street = String(addr.street || "").trim();
  const park = methodKey === "park" ? String(addr.preferredPark || "").trim() : "";

  const destPrimary = park
    ? `Park: ${park}`
    : street || cityState || "Address to be confirmed";
  const destSecondary = park
    ? uniqueJoin([street, cityState], ", ")
    : street
      ? cityState
      : "";

  const shortNote = getCleanNote(order, compact ? 42 : 68);
  const totalItemsLabel = `${lineCount} ${lineCount === 1 ? "item" : "items"}`;

  return (
    <View style={s.card}>
      {/* Deep Navy Header Band */}
      <View style={[s.topBand, compact && s.topBandCompact]}>
        <Text style={[s.refText, compact && s.refTextCompact]}>#{ref}</Text>
        <View style={s.modeWrap}>
          <View style={[s.modeDot, { backgroundColor: meta.dot }]} />
          <Text style={[s.modeText, { color: meta.pillText }]}>{meta.badge}</Text>
        </View>
      </View>

      {/* Main Content: Recipient + All Phones + Destination Callout */}
      <View style={[s.body, compact && s.bodyCompact]}>
        <Text style={s.microLabel}>{isPickup ? "Customer" : "Deliver to"}</Text>
        <Text style={[s.toName, compact && s.toNameCompact]}>
          {customer.name || "Customer"}
        </Text>

        {phones.length > 0 ? (
          <View style={[s.phonesWrap, compact && s.phonesWrapCompact]}>
            {phones.slice(0, 3).map((phone, idx) => (
              <View key={`ph-${idx}`} style={s.phoneRow}>
                <Text style={s.phoneTag}>{idx === 0 ? "TEL" : "ALT"}</Text>
                <Text
                  style={
                    idx === 0
                      ? [s.toPhone, compact && s.toPhoneCompact]
                      : [s.altPhone, compact && s.altPhoneCompact]
                  }
                >
                  {phone}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {isPickup ? (
          <Text style={s.pickupNote}>
            {shortNote ? `Note: ${shortNote}` : "Customer collects in person"}
          </Text>
        ) : (
          <View style={[s.destBox, compact && s.destBoxCompact]}>
            <Text style={[s.destPrimary, compact && s.destPrimaryCompact]}>
              {destPrimary}
            </Text>
            {destSecondary ? (
              <Text style={[s.destSecondary, compact && s.destSecondaryCompact]}>
                {destSecondary}
              </Text>
            ) : null}
            {shortNote ? (
              <Text style={s.noteLine}>Note: {shortNote}</Text>
            ) : null}
          </View>
        )}
      </View>

      {/* Total Items Band (Zero Prices, No Item Details) */}
      <View style={[s.parcelBand, compact && s.parcelBandCompact]}>
        <View style={s.parcelLeft}>
          <Text style={s.parcelLabel}>Total items</Text>
          <Text style={s.parcelValue}>{totalItemsLabel}</Text>
        </View>
        <View
          style={[
            s.statusPill,
            { backgroundColor: badgeBg, borderColor: badgeBorder },
          ]}
        >
          <View style={[s.statusDot, { backgroundColor: badgeFg }]} />
          <Text style={[s.statusText, { color: badgeFg }]}>
            {getStatusBadgeLabel(paymentStatus)}
          </Text>
        </View>
      </View>

      {/* Clean White Sender Footer: Full Wordmark + Phone Only */}
      <View style={[s.fromBar, compact && s.fromBarCompact]}>
        <View style={s.fromLeft}>
          <Text style={s.fromLabel}>From</Text>
          <Text style={[s.fromBrand, compact && s.fromBrandCompact]}>
            HUMAIDDAN STORES
          </Text>
        </View>
        <View style={s.fromRight}>
          <Text style={[s.fromPhone, compact && s.fromPhoneCompact]}>
            {STORE_INFO.phone}
          </Text>
          {orderDate ? <Text style={s.fromDate}>{orderDate}</Text> : null}
        </View>
      </View>
    </View>
  );
}

/**
 * Single-order compact shipping label PDF (105 x 74 mm).
 * Zero prices — crisp typographic wordmark, matches WhatsApp PNG 1:1.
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
