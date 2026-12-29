"use client";

import {
  Document,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";
import { formatDisplayPhone } from "@/lib/format";
import {
  PDF_FONT_BODY,
  PDF_FONT_DISPLAY,
  formatPdfDate,
  getOrderRef,
  uniqueJoin,
} from "@/components/shared/pdf-theme";

// Aligned with A5 pdf-theme palette (Navy, Slate Blue, Sage - no harsh warning yellow)
const DELIVERY_META = {
  park: {
    label: "PARK",
    bg: "#EEF2F8",
    border: "#C4D0E3",
    text: "#0D1A3D",
  },
  dispatch: {
    label: "RIDER",
    bg: "#EFF5FA",
    border: "#C2D5E6",
    text: "#2B5680",
  },
  pickup: {
    label: "PICKUP",
    bg: "#EFF7F2",
    border: "#B7DEC9",
    text: "#2F7A55",
  },
};

const STORE_WEBSITE = "www.humaiddanstore.com";

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

// Standalone A6-proportion label (105 x 74.25 mm)
const SINGLE_W = 297.64;
const SINGLE_H = 210.47;

// Printable head width for 80mm mini thermal printers (72mm = 204.09pt; prevents clipping & downscaling)
const THERMAL_80_W = 204.09;

function formatLocalNigerianPhone(raw = "") {
  return formatDisplayPhone(raw);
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
      const formatted = formatLocalNigerianPhone(part);
      const digits = formatted.replace(/\D/g, "");
      if (digits.length < 7 || seen.has(digits)) continue;
      seen.add(digits);
      list.push(formatted);
    }
  }
  return list;
}

function estimateThermalDeliveryHeight(order, isColor = false) {
  const methodKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const isPickup = methodKey === "pickup";
  const addr = order?.shippingAddress || {};
  const hasLocation =
    !isPickup && Boolean(addr.preferredPark || addr.street || addr.city || addr.state);

  const phones = extractPhones(order).slice(0, 3);
  const nameLen = String(order?.customer?.name || "Customer").length;
  const nameLines = Math.max(1, Math.ceil(nameLen / 15));
  const locText = `${addr.preferredPark || ""} ${addr.street || ""} ${addr.city || ""} ${addr.state || ""}`
    .trim();
  const locLines = hasLocation ? Math.max(1, Math.ceil(locText.length / 17)) : 0;

  let height = 46; // top strip + top padding + rule
  height += 16 + nameLines * 19 + 4; // label + bold 14pt name (tighter gap to phone)
  if (phones.length > 0) height += phones.length * 25 + 14; // big bold 18pt / 16.5pt phones + breathing room
  if (hasLocation) height += locLines * 16 + 30; // crisp destination box
  height += 16; // extra breathing room before SENDER
  height += 162; // sender + bigger phone + order# + bigger gap + HM mark + brand + website
  if (isColor) height += 14;
  else height += 54; // generous white space + tear/cut line + cutter clearance feed
  return Math.max(350, Math.ceil(height) + 28);
}

function getPalette(colorMode) {
  if (colorMode === "color") {
    return {
      isColor: true,
      primary: "#0D1A3D",
      phone: "#0D1A3D",
      secondary: "#525B6B",
      muted: "#6E7787",
      cardBorder: "#CFD7E6",
      rule: "#DCE2EC",
      accentGold: "#B8913E",
      destBg: "#F3F5F9",
      destBorder: "#D2DBE8",
      dashed: "#CFD7E6",
    };
  }
  // 203-DPI thermal safe: PURE BLACK only (zero halftone gray dithering)
  return {
    isColor: false,
    primary: "#000000",
    phone: "#000000",
    secondary: "#000000",
    muted: "#000000",
    cardBorder: "#000000",
    rule: "#000000",
    accentGold: "#000000",
    destBg: "#FFFFFF",
    destBorder: "#000000",
    dashed: "#000000",
  };
}

const s = StyleSheet.create({
  a4Page: {
    fontFamily: PDF_FONT_BODY,
    backgroundColor: "#FFFFFF",
    width: A4_WIDTH,
    height: A4_HEIGHT,
    position: "relative",
  },
  singlePage: {
    fontFamily: PDF_FONT_BODY,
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
    borderWidth: 0.85,
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
    flexDirection: "column",
    justifyContent: "space-between",
    overflow: "hidden",
  },
  accentTop: {
    flexDirection: "column",
  },
  accentTopNavy: {
    height: 6,
    backgroundColor: "#0D1A3D",
  },
  accentTopGold: {
    height: 1.8,
    backgroundColor: "#B8913E",
  },
  topStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderBottomWidth: 0.6,
  },
  topStripCompact: {
    paddingHorizontal: 9.5,
    paddingVertical: 4,
  },
  headerSmall: {
    fontSize: 6.2,
    fontWeight: 500,
  },
  headerSmallCompact: {
    fontSize: 5.6,
  },
  modePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderRadius: 3,
    borderWidth: 0.7,
    paddingHorizontal: 5.5,
    paddingVertical: 1.5,
  },
  modeText: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 5.8,
    fontWeight: 700,
    letterSpacing: 0.6,
  },
  modeTextCompact: {
    fontSize: 5.3,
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
    letterSpacing: 0.9,
    textTransform: "uppercase",
    marginBottom: 1.5,
  },
  toName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 10.2,
    lineHeight: 1.2,
  },
  toNameCompact: {
    fontSize: 9.2,
    lineHeight: 1.18,
  },
  phoneBlock: {
    marginTop: 2.5,
  },
  phoneBlockCompact: {
    marginTop: 2,
  },
  phoneLine: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 13.5,
    fontWeight: 700,
    letterSpacing: 0.2,
    lineHeight: 1.24,
  },
  phoneLineCompact: {
    fontSize: 12,
    lineHeight: 1.2,
  },
  destBox: {
    marginTop: 8,
    paddingVertical: 4.5,
    paddingHorizontal: 7.5,
    borderWidth: 0.55,
    borderRadius: 3.5,
  },
  destBoxCompact: {
    marginTop: 5.5,
    paddingVertical: 3.5,
    paddingHorizontal: 6.5,
  },
  destLine: {
    fontSize: 8.6,
    lineHeight: 1.26,
  },
  destLineCompact: {
    fontSize: 7.6,
    lineHeight: 1.22,
  },
  destPrimary: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
  },
  destSecondary: {
    fontFamily: PDF_FONT_BODY,
    fontWeight: 500,
  },
  footer: {
    alignItems: "center",
    paddingHorizontal: 11,
    paddingVertical: 4.5,
    borderTopWidth: 0.55,
    borderTopStyle: "dashed",
  },
  footerCompact: {
    paddingHorizontal: 9.5,
    paddingVertical: 3.5,
  },
  hmMark: {
    width: 17,
    height: 15.8,
    objectFit: "contain",
    marginTop: 10,
    marginBottom: 2,
  },
  hmMarkCompact: {
    width: 14,
    height: 13,
    marginTop: 7,
    marginBottom: 1.5,
  },
  sentFromLabel: {
    fontSize: 5,
    fontWeight: 700,
    letterSpacing: 0.9,
    textTransform: "uppercase",
  },
  fromBrand: {
    marginTop: 1.5,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 7.4,
    letterSpacing: 0.55,
  },
  fromBrandCompact: {
    fontSize: 6.8,
  },
  fromPhone: {
    marginTop: 1,
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 10.2,
    fontWeight: 600,
    letterSpacing: 0.25,
  },
  fromPhoneCompact: {
    fontSize: 9.2,
  },
  orderRefSmall: {
    marginTop: 1.2,
    fontSize: 5.8,
    fontWeight: 600,
    letterSpacing: 0.25,
  },
  websiteUrl: {
    marginTop: 1.5,
    fontSize: 5.4,
    fontWeight: 600,
    letterSpacing: 0.2,
  },
});

const t = StyleSheet.create({
  page: {
    fontFamily: PDF_FONT_BODY,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 5,
    paddingTop: 10,
    paddingBottom: 16,
  },
  slipWrap: {
    width: "100%",
  },
  accentTop: {
    flexDirection: "column",
    marginHorizontal: -5,
    marginTop: -10,
    marginBottom: 8,
  },
  accentTopNavy: {
    height: 8.5,
    backgroundColor: "#0D1A3D",
  },
  accentTopGold: {
    height: 2,
    backgroundColor: "#B8913E",
  },
  topStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 6,
    borderBottomWidth: 1.1,
  },
  headerSmall: {
    fontSize: 7.6,
    fontWeight: 600,
  },
  modePill: {
    borderRadius: 3,
    borderWidth: 1.1,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  modeText: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 7.4,
    fontWeight: 600,
    letterSpacing: 0.65,
  },
  body: {
    paddingTop: 13,
    paddingBottom: 12,
    alignItems: "center",
  },
  microLabel: {
    fontSize: 7.6,
    fontWeight: 600,
    letterSpacing: 1.2,
    textTransform: "uppercase",
    textAlign: "center",
    marginBottom: 2.5,
  },
  toName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 14,
    lineHeight: 1.22,
    textAlign: "center",
  },
  phoneBlock: {
    marginTop: 3,
    alignItems: "center",
  },
  phonePrimary: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 17,
    lineHeight: 1.22,
    letterSpacing: 0.25,
    textAlign: "center",
  },
  phoneSecondary: {
    marginTop: 2,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 15.5,
    lineHeight: 1.22,
    letterSpacing: 0.2,
    textAlign: "center",
  },
  destBox: {
    width: "100%",
    marginTop: 13,
    paddingVertical: 8,
    paddingHorizontal: 8.5,
    borderWidth: 1.2,
    borderRadius: 3.5,
    alignItems: "center",
  },
  destPrimary: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 11.8,
    lineHeight: 1.28,
    textAlign: "center",
  },
  destSecondary: {
    marginTop: 2.5,
    fontSize: 9.2,
    fontWeight: 600,
    lineHeight: 1.3,
    textAlign: "center",
  },
  footer: {
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1.1,
    borderTopStyle: "dashed",
    alignItems: "center",
  },
  sentFromLabel: {
    fontSize: 7.2,
    fontWeight: 600,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    textAlign: "center",
  },
  fromPhone: {
    marginTop: 2.5,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 12,
    letterSpacing: 0.3,
    textAlign: "center",
  },
  orderRefSmall: {
    marginTop: 2.5,
    fontSize: 7.8,
    fontWeight: 600,
    letterSpacing: 0.25,
    textAlign: "center",
  },
  hmMark: {
    width: 24,
    height: 22.4,
    objectFit: "contain",
    marginTop: 22,
  },
  fromBrand: {
    marginTop: 3.5,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 9.4,
    letterSpacing: 0.65,
    textAlign: "center",
  },
  websiteUrl: {
    marginTop: 2.5,
    fontSize: 7.2,
    fontWeight: 600,
    letterSpacing: 0.15,
    textAlign: "center",
  },
  tearRow: {
    marginTop: 22,
    paddingTop: 6,
    paddingBottom: 6,
    borderTopWidth: 1.1,
    borderTopColor: "#000000",
    borderTopStyle: "dashed",
    alignItems: "center",
  },
  tearText: {
    fontSize: 7.2,
    fontWeight: 600,
    letterSpacing: 0.9,
    textTransform: "uppercase",
    color: "#000000",
  },
});

export function ShippingLabelCard({
  order,
  compact = false,
  logoMarkSrc = "",
  colorMode = "mono",
}) {
  const pal = getPalette(colorMode);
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
    <View style={[s.card, { borderColor: pal.cardBorder }]}>
      {pal.isColor ? (
        <View style={s.accentTop}>
          <View style={s.accentTopNavy} />
          <View style={s.accentTopGold} />
        </View>
      ) : null}

      <View style={[s.topStrip, compact && s.topStripCompact, { borderBottomColor: pal.rule }]}>
        <Text style={[s.headerSmall, compact && s.headerSmallCompact, { color: pal.muted }]}>
          {orderDate || "-"}
        </Text>
        <View
          style={[
            s.modePill,
            pal.isColor
              ? { backgroundColor: meta.bg, borderColor: meta.border }
              : { backgroundColor: "#FFFFFF", borderColor: "#000000" },
          ]}
        >
          <Text
            style={[
              s.modeText,
              compact && s.modeTextCompact,
              { color: pal.isColor ? meta.text : "#000000" },
            ]}
          >
            {meta.label}
          </Text>
        </View>
        <Text style={[s.headerSmall, compact && s.headerSmallCompact, { color: pal.muted }]}>
          {totalItemsLabel}
        </Text>
      </View>

      <View style={[s.body, compact && s.bodyCompact]}>
        <Text style={[s.microLabel, { color: pal.muted }]}>
          {isPickup ? "Collector" : "Receiver"}
        </Text>
        <Text style={[s.toName, compact && s.toNameCompact, { color: pal.primary }]}>
          {customer.name || "Customer"}
        </Text>

        {phones.length > 0 ? (
          <View style={[s.phoneBlock, compact && s.phoneBlockCompact]}>
            {phones.map((ph, idx) => (
              <Text
                key={`${ph}-${idx}`}
                style={[s.phoneLine, compact && s.phoneLineCompact, { color: pal.phone }]}
                maxLines={1}
              >
                {ph}
              </Text>
            ))}
          </View>
        ) : null}

        {!isPickup && destPrimary ? (
          <View
            style={[
              s.destBox,
              compact && s.destBoxCompact,
              { backgroundColor: pal.destBg, borderColor: pal.destBorder },
            ]}
          >
            <Text style={[s.destLine, compact && s.destLineCompact]}>
              <Text style={[s.destPrimary, { color: pal.primary }]}>{destPrimary}</Text>
              {destSecondary ? (
                <Text style={[s.destSecondary, { color: pal.secondary }]}>
                  {`, ${destSecondary}`}
                </Text>
              ) : null}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={[s.footer, compact && s.footerCompact, { borderTopColor: pal.dashed }]}>
        <Text
          style={[
            s.sentFromLabel,
            { color: pal.isColor ? meta.text : pal.muted },
          ]}
        >
          Sender
        </Text>
        <Text style={[s.fromPhone, compact && s.fromPhoneCompact, { color: pal.primary }]}>
          {senderPhone}
        </Text>
        <Text style={[s.orderRefSmall, { color: pal.muted }]}>Order #{ref}</Text>
        {logoMarkSrc ? (
          // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop
          <Image src={logoMarkSrc} style={[s.hmMark, compact && s.hmMarkCompact]} />
        ) : null}
        <Text style={[s.fromBrand, compact && s.fromBrandCompact, { color: pal.primary }]}>
          HUMAIDDAN STORES
        </Text>
        <Text style={[s.websiteUrl, { color: pal.muted }]}>{STORE_WEBSITE}</Text>
      </View>
    </View>
  );
}

export function OrderDeliveryDocument({
  order,
  logoMarkSrc = "",
  colorMode = "mono",
}) {
  const ref = getOrderRef(order);
  return (
    <Document
      title={`Humaiddan Stores Delivery Slip ${ref}`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      <Page size={[SINGLE_W, SINGLE_H]} style={s.singlePage}>
        <ShippingLabelCard
          order={order}
          compact={false}
          logoMarkSrc={logoMarkSrc}
          colorMode={colorMode}
        />
      </Page>
    </Document>
  );
}

export function OrderDeliveryBatchDocument({
  orders = [],
  perPage = 6,
  logoMarkSrc = "",
  colorMode = "mono",
}) {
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
      title={`Humaiddan Stores Delivery Slips (${orders.length})`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      {pages.map((slots, pageIdx) => (
        <Page key={`sheet-${pageIdx}`} size="A4" style={s.a4Page}>
          {Array.from({ length: rows }).map((_, rowIdx) => (
            <View key={`row-${rowIdx}`} style={[s.gridRow, { height: cellHeight }]}>
              {[0, 1].map((colIdx) => {
                const slot = slots[rowIdx * cols + colIdx];
                return (
                  <View
                    key={`cell-${rowIdx}-${colIdx}`}
                    style={[s.cell, { width: cellWidth, height: cellHeight }]}
                  >
                    {slot ? (
                      <ShippingLabelCard
                        order={slot}
                        compact={compact}
                        logoMarkSrc={logoMarkSrc}
                        colorMode={colorMode}
                      />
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

          <View style={s.cutVertical} fixed />
          {Array.from({ length: rows - 1 }).map((_, idx) => {
            const y = cellHeight * (idx + 1);
            return (
              <View key={`cut-${idx}`}>
                <View style={[s.cutHorizontal, { top: y }]} fixed />
                <View style={[s.crossV, { left: A4_WIDTH / 2 - 0.5, top: y - 5 }]} fixed />
                <View style={[s.crossH, { left: A4_WIDTH / 2 - 5, top: y - 0.5 }]} fixed />
              </View>
            );
          })}
        </Page>
      ))}
    </Document>
  );
}

function ThermalDeliverySlipPage({
  order,
  pageKey,
  logoMarkSrc = "",
  colorMode = "mono",
  heightBoost = 0,
}) {
  const pal = getPalette(colorMode);
  const ref = getOrderRef(order);
  const methodKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const isPickup = methodKey === "pickup";
  const meta = DELIVERY_META[methodKey] || DELIVERY_META.dispatch;
  const addr = order?.shippingAddress || {};
  const customer = order?.customer || {};
  const lineCount = Array.isArray(order?.items) ? order.items.length : 0;
  const phones = extractPhones(order).slice(0, 3);
  const orderDate = formatPdfDate(order?.createdAt || order?.date);
  const cityState = uniqueJoin([addr.city, addr.state]);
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
  const pageHeight = estimateThermalDeliveryHeight(order, pal.isColor) + heightBoost;

  return (
    <Page key={pageKey} size={[THERMAL_80_W, pageHeight]} style={t.page}>
      <View style={t.slipWrap} wrap={false}>
        {pal.isColor ? (
          <View style={t.accentTop}>
            <View style={t.accentTopNavy} />
            <View style={t.accentTopGold} />
          </View>
        ) : null}

        <View style={[t.topStrip, { borderBottomColor: pal.rule }]}>
          <Text style={[t.headerSmall, { color: pal.muted }]}>{orderDate || "-"}</Text>
          <View
            style={[
              t.modePill,
              pal.isColor
                ? { backgroundColor: meta.bg, borderColor: meta.border }
                : { backgroundColor: "#FFFFFF", borderColor: "#000000" },
            ]}
          >
            <Text style={[t.modeText, { color: pal.isColor ? meta.text : "#000000" }]}>
              {meta.label}
            </Text>
          </View>
          <Text style={[t.headerSmall, { color: pal.muted }]}>{totalItemsLabel}</Text>
        </View>

        <View style={t.body}>
          <Text style={[t.microLabel, { color: pal.muted }]}>
            {isPickup ? "Collector" : "Receiver"}
          </Text>
          <Text style={[t.toName, { color: pal.primary }]}>
            {customer.name || "Customer"}
          </Text>

          {phones.length > 0 ? (
            <View style={t.phoneBlock}>
              {phones.map((ph, idx) => (
                <Text
                  key={`${ph}-${idx}`}
                  style={[
                    idx === 0 ? t.phonePrimary : t.phoneSecondary,
                    { color: pal.phone },
                  ]}
                  maxLines={1}
                >
                  {ph}
                </Text>
              ))}
            </View>
          ) : null}

          {!isPickup && destPrimary ? (
            <View
              style={[
                t.destBox,
                { backgroundColor: pal.destBg, borderColor: pal.destBorder },
              ]}
            >
              <Text style={[t.destPrimary, { color: pal.primary }]}>{destPrimary}</Text>
              {destSecondary ? (
                <Text style={[t.destSecondary, { color: pal.secondary }]}>
                  {destSecondary}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        <View style={[t.footer, { borderTopColor: pal.dashed }]}>
          <Text
            style={[
              t.sentFromLabel,
              { color: pal.isColor ? meta.text : pal.muted },
            ]}
          >
            Sender
          </Text>
          <Text style={[t.fromPhone, { color: pal.primary }]}>{senderPhone}</Text>
          <Text style={[t.orderRefSmall, { color: pal.muted }]}>Order #{ref}</Text>
          {logoMarkSrc ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop
            <Image src={logoMarkSrc} style={t.hmMark} />
          ) : null}
          <Text style={[t.fromBrand, { color: pal.primary }]}>HUMAIDDAN STORES</Text>
          <Text style={[t.websiteUrl, { color: pal.muted }]}>{STORE_WEBSITE}</Text>
        </View>

        {!pal.isColor ? (
          <View style={t.tearRow}>
            <Text style={t.tearText}>Tear / cut here</Text>
          </View>
        ) : null}
      </View>
    </Page>
  );
}

export function OrderDeliveryThermal80Document({
  order,
  logoMarkSrc = "",
  colorMode = "mono",
  heightBoost = 0,
}) {
  const ref = getOrderRef(order);
  return (
    <Document
      title={`Humaiddan Stores 80mm Delivery Slip ${ref}`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      <ThermalDeliverySlipPage
        order={order}
        pageKey={`thermal-${ref}`}
        logoMarkSrc={logoMarkSrc}
        colorMode={colorMode}
        heightBoost={heightBoost}
      />
    </Document>
  );
}

export function OrderDeliveryThermal80BatchDocument({
  orders = [],
  logoMarkSrc = "",
  colorMode = "mono",
  heightBoost = 0,
}) {
  return (
    <Document
      title={`Humaiddan Stores 80mm Delivery Slips (${orders.length})`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      {orders.map((order, idx) => (
        <ThermalDeliverySlipPage
          key={`t-slip-${getOrderRef(order)}-${idx}`}
          order={order}
          pageKey={`t-slip-${getOrderRef(order)}-${idx}`}
          logoMarkSrc={logoMarkSrc}
          colorMode={colorMode}
          heightBoost={heightBoost}
        />
      ))}
    </Document>
  );
}
