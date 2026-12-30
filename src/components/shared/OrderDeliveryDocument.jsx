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

function isLongPhone(phone = "") {
  return String(phone).length > 14;
}

function getThermalPhoneSize(phone = "") {
  const baseSize = 15;
  const text = String(phone || "");
  if (!isLongPhone(text)) return baseSize;
  const maxWidth = THERMAL_80_W - 14;
  return Math.max(10.5, Math.min(baseSize, Number((maxWidth / (text.length * 0.59)).toFixed(1))));
}

function estimateThermalDeliveryHeight(order, isColor = false) {
  const methodKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const isPickup = methodKey === "pickup";
  const addr = order?.shippingAddress || {};
  const hasLocation =
    !isPickup && Boolean(addr.preferredPark || addr.street || addr.city || addr.state);

  const phones = extractPhones(order).slice(0, 3);
  const nameLen = String(order?.customer?.name || "Customer").length;
  const nameLines = Math.max(1, Math.ceil(nameLen / 19));
  const parkText = methodKey === "park" ? String(addr.preferredPark || "").trim() : "";
  const streetText = String(addr.street || "").trim();
  const cityState = uniqueJoin([addr.city, addr.state]);
  const destPrimary = parkText || streetText || cityState;
  const destSecondary = parkText
    ? uniqueJoin([streetText, cityState], ", ")
    : streetText
      ? cityState
      : "";
  const primaryLocLines = hasLocation && destPrimary ? Math.max(1, Math.ceil(destPrimary.length / 21)) : 0;
  const secondaryLocLines = hasLocation && destSecondary ? Math.max(1, Math.ceil(destSecondary.length / 26)) : 0;

  let height = 30; // top padding + top strip (7.2pt) + bottom rule
  if (isColor) height += 12; // navy + gold accent bar
  height += 14 + 12; // body vertical padding
  height += 13 + nameLines * 16 + 4; // RECEIVER label (7.2pt) + 12pt name + gap
  if (phones.length > 0) {
    height += phones.reduce((sum, ph, idx) => {
      const sz = getThermalPhoneSize(ph);
      return sum + Math.ceil(sz * 1.24) + (idx > 0 ? 3 : 0);
    }, 6);
  }
  if (hasLocation) {
    height += 12 + 18 + primaryLocLines * 16 + (secondaryLocLines > 0 ? 3 + secondaryLocLines * 14 : 0);
  }
  height += 14; // breathing room before dashed divider
  height += 142; // SENDER (7.2pt) + 14pt store phone + Order# (7.4pt) + gap + 22pt HM logo + 9pt brand + 7.4pt website
  if (!isColor) height += 46; // clean space + tear/cut line + cutter feed clearance
  height += 14; // bottom padding
  return Math.max(320, Math.ceil(height) + 24);
}

function getCardPhoneSize(phone = "", baseSize = 16, maxWidth = 250) {
  const text = String(phone || "");
  if (!isLongPhone(text)) return baseSize;
  return Math.max(9.5, Math.min(baseSize, Number((maxWidth / (text.length * 0.59)).toFixed(1))));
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
    paddingVertical: 4.5,
    borderBottomWidth: 0.6,
  },
  topStripSpacious: {
    paddingHorizontal: 13,
    paddingVertical: 5.5,
  },
  topStripCompact: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  headerSmall: {
    fontSize: 7.2,
    fontWeight: 500,
  },
  headerSmallSpacious: {
    fontSize: 8,
  },
  headerSmallCompact: {
    fontSize: 7,
  },
  modePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    borderRadius: 3,
    borderWidth: 0.8,
    paddingHorizontal: 6.5,
    paddingVertical: 1.5,
  },
  modeText: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 7,
    fontWeight: 700,
    letterSpacing: 0.6,
  },
  modeTextSpacious: {
    fontSize: 7.8,
  },
  modeTextCompact: {
    fontSize: 6.8,
  },
  body: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  bodySpacious: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bodyCompact: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  microLabel: {
    fontSize: 6.8,
    fontWeight: 700,
    letterSpacing: 0.9,
    textTransform: "uppercase",
    textAlign: "center",
    marginBottom: 2,
  },
  microLabelSpacious: {
    fontSize: 7.5,
    marginBottom: 3,
  },
  microLabelCompact: {
    fontSize: 6.6,
    marginBottom: 1.5,
  },
  toName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 13.5,
    lineHeight: 1.18,
    textAlign: "center",
  },
  toNameSpacious: {
    fontSize: 16.5,
    lineHeight: 1.2,
  },
  toNameCompact: {
    fontSize: 12.5,
    lineHeight: 1.16,
  },
  phoneBlock: {
    marginTop: 3,
    alignItems: "center",
  },
  phoneBlockRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "nowrap",
    gap: 6,
  },
  phoneBlockSpacious: {
    marginTop: 4,
  },
  phoneBlockCompact: {
    marginTop: 2.5,
  },
  phoneSep: {
    fontSize: 12,
    fontWeight: 700,
  },
  phoneLine: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 16,
    fontWeight: 700,
    letterSpacing: 0.2,
    lineHeight: 1.16,
    textAlign: "center",
  },
  phoneLineSpacious: {
    fontSize: 19,
    lineHeight: 1.18,
  },
  phoneLineCompact: {
    fontSize: 15,
    lineHeight: 1.14,
  },
  destBox: {
    width: "100%",
    marginTop: 7,
    paddingVertical: 4.5,
    paddingHorizontal: 8.5,
    borderWidth: 0.7,
    borderRadius: 4,
    alignItems: "center",
  },
  destBoxSpacious: {
    marginTop: 10,
    paddingVertical: 6.5,
    paddingHorizontal: 10,
  },
  destBoxCompact: {
    marginTop: 6,
    paddingVertical: 4,
    paddingHorizontal: 7.5,
  },
  destPrimaryLine: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 10.8,
    lineHeight: 1.2,
    textAlign: "center",
  },
  destPrimaryLineSpacious: {
    fontSize: 12.5,
    lineHeight: 1.22,
  },
  destPrimaryLineCompact: {
    fontSize: 10.2,
    lineHeight: 1.18,
  },
  destSecondaryLine: {
    marginTop: 1.5,
    fontFamily: PDF_FONT_BODY,
    fontWeight: 500,
    fontSize: 9.2,
    lineHeight: 1.2,
    textAlign: "center",
  },
  destSecondaryLineSpacious: {
    marginTop: 2,
    fontSize: 10.5,
    lineHeight: 1.22,
  },
  destSecondaryLineCompact: {
    marginTop: 1.2,
    fontSize: 8.8,
    lineHeight: 1.18,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderTopWidth: 0.65,
    borderTopStyle: "dashed",
  },
  footerSpacious: {
    paddingHorizontal: 14,
    paddingVertical: 7.5,
  },
  footerCompact: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  footerLeft: {
    flexDirection: "column",
    alignItems: "flex-start",
  },
  footerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  footerRightSpacious: {
    gap: 7,
  },
  footerBrandStack: {
    flexDirection: "column",
    alignItems: "flex-end",
  },
  hmMark: {
    width: 18,
    height: 16.8,
    objectFit: "contain",
  },
  hmMarkSpacious: {
    width: 22,
    height: 20.5,
  },
  hmMarkCompact: {
    width: 16,
    height: 14.9,
  },
  sentFromLabel: {
    fontSize: 6.5,
    fontWeight: 700,
    letterSpacing: 0.9,
    textTransform: "uppercase",
  },
  sentFromLabelSpacious: {
    fontSize: 7,
  },
  sentFromLabelCompact: {
    fontSize: 6.2,
  },
  fromBrand: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 7.8,
    letterSpacing: 0.35,
  },
  fromBrandSpacious: {
    fontSize: 8.8,
    letterSpacing: 0.42,
  },
  fromPhone: {
    marginTop: 1,
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: 0.25,
  },
  fromPhoneSpacious: {
    fontSize: 12.5,
    marginTop: 1.5,
  },
  fromPhoneCompact: {
    fontSize: 10.5,
  },
  orderRefSmall: {
    marginTop: 1,
    fontSize: 6.8,
    fontWeight: 600,
    letterSpacing: 0.18,
  },
  orderRefSmallSpacious: {
    fontSize: 7.2,
    marginTop: 1.5,
  },
  orderRefSmallCompact: {
    fontSize: 6.5,
  },
  websiteUrl: {
    marginTop: 1,
    fontSize: 6.4,
    fontWeight: 600,
    letterSpacing: 0.09,
  },
  websiteUrlSpacious: {
    fontSize: 7.2,
    letterSpacing: 0.12,
    marginTop: 1.2,
  },
});

const t = StyleSheet.create({
  page: {
    fontFamily: PDF_FONT_BODY,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 5,
    paddingTop: 10,
    paddingBottom: 14,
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
    borderBottomWidth: 1,
  },
  headerSmall: {
    fontSize: 7.2,
    fontWeight: 600,
  },
  modePill: {
    borderRadius: 3,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 1.8,
  },
  modeText: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 7.2,
    fontWeight: 600,
    letterSpacing: 0.6,
  },
  body: {
    paddingTop: 14,
    paddingBottom: 12,
    alignItems: "center",
  },
  microLabel: {
    fontSize: 7.2,
    fontWeight: 600,
    letterSpacing: 1.1,
    textTransform: "uppercase",
    textAlign: "center",
    marginBottom: 3,
  },
  toName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 12,
    lineHeight: 1.24,
    textAlign: "center",
  },
  phoneBlock: {
    marginTop: 4,
    alignItems: "center",
  },
  phonePrimary: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 15,
    lineHeight: 1.22,
    letterSpacing: 0.25,
    textAlign: "center",
  },
  phoneSecondary: {
    marginTop: 2.5,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 15,
    lineHeight: 1.22,
    letterSpacing: 0.25,
    textAlign: "center",
  },
  destBox: {
    width: "100%",
    marginTop: 12,
    paddingVertical: 7.5,
    paddingHorizontal: 9,
    borderWidth: 1.1,
    borderRadius: 4,
    alignItems: "center",
  },
  destPrimary: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 12,
    lineHeight: 1.26,
    textAlign: "center",
  },
  destSecondary: {
    marginTop: 2.5,
    fontSize: 10,
    fontWeight: 600,
    lineHeight: 1.28,
    textAlign: "center",
  },
  footer: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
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
    fontSize: 14,
    letterSpacing: 0.25,
    textAlign: "center",
  },
  orderRefSmall: {
    marginTop: 2.5,
    fontSize: 7.4,
    fontWeight: 600,
    letterSpacing: 0.2,
    textAlign: "center",
  },
  hmMark: {
    width: 22,
    height: 20.5,
    objectFit: "contain",
    marginTop: 18,
  },
  // Paired widths: HUMAIDDAN STORES (8.8pt, +0.42 tracking) = 97.21pt;
  // www.humaiddanstore.com (7.2pt, +0.12 tracking) = 97.14pt.
  fromBrand: {
    marginTop: 3.5,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 8.8,
    letterSpacing: 0.42,
    textAlign: "center",
  },
  websiteUrl: {
    marginTop: 2,
    fontSize: 7.2,
    fontWeight: 600,
    letterSpacing: 0.12,
    textAlign: "center",
  },
  tearRow: {
    marginTop: 18,
    paddingTop: 6,
    paddingBottom: 6,
    borderTopWidth: 0.9,
    borderTopColor: "#000000",
    borderTopStyle: "dashed",
    alignItems: "center",
  },
  tearText: {
    fontSize: 6,
    fontWeight: 600,
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: "#000000",
  },
});

export function ShippingLabelCard({
  order,
  compact = false,
  spacious = false,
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

      <View
        style={[
          s.topStrip,
          spacious && s.topStripSpacious,
          compact && s.topStripCompact,
          { borderBottomColor: pal.rule },
        ]}
      >
        <Text
          style={[
            s.headerSmall,
            spacious && s.headerSmallSpacious,
            compact && s.headerSmallCompact,
            { color: pal.muted },
          ]}
        >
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
              spacious && s.modeTextSpacious,
              compact && s.modeTextCompact,
              { color: pal.isColor ? meta.text : "#000000" },
            ]}
          >
            {meta.label}
          </Text>
        </View>
        <Text
          style={[
            s.headerSmall,
            spacious && s.headerSmallSpacious,
            compact && s.headerSmallCompact,
            { color: pal.muted },
          ]}
        >
          {totalItemsLabel}
        </Text>
      </View>

      <View style={[s.body, spacious && s.bodySpacious, compact && s.bodyCompact]}>
        <Text
          style={[
            s.microLabel,
            spacious && s.microLabelSpacious,
            compact && s.microLabelCompact,
            { color: pal.muted },
          ]}
        >
          {isPickup ? "Collector" : "Receiver"}
        </Text>
        <Text
          style={[
            s.toName,
            spacious && s.toNameSpacious,
            compact && s.toNameCompact,
            { color: pal.primary },
          ]}
        >
          {customer.name || "Customer"}
        </Text>

        {phones.length > 0 ? (() => {
          const canPairInline =
            !spacious &&
            phones.length === 2 &&
            phones.every((ph) => !isLongPhone(ph));
          const basePhoneSize = spacious ? 19 : compact ? 15 : 16;
          const inlinePhoneSize = compact ? 14.5 : 15;
          return (
            <View
              style={[
                s.phoneBlock,
                spacious && s.phoneBlockSpacious,
                compact && s.phoneBlockCompact,
                canPairInline && s.phoneBlockRow,
              ]}
            >
              {phones.map((ph, idx) => (
                <View
                  key={`${ph}-${idx}`}
                  style={canPairInline ? { flexDirection: "row", alignItems: "center", gap: 6 } : undefined}
                >
                  {canPairInline && idx > 0 ? (
                    <Text style={[s.phoneSep, { color: pal.muted }]}>·</Text>
                  ) : null}
                  <Text
                    style={[
                      s.phoneLine,
                      spacious && s.phoneLineSpacious,
                      compact && s.phoneLineCompact,
                      {
                        color: pal.phone,
                        fontSize: canPairInline
                          ? inlinePhoneSize
                          : getCardPhoneSize(ph, basePhoneSize, compact ? 252 : 254),
                      },
                    ]}
                    maxLines={1}
                  >
                    {ph}
                  </Text>
                </View>
              ))}
            </View>
          );
        })() : null}

        {!isPickup && destPrimary ? (
          <View
            style={[
              s.destBox,
              spacious && s.destBoxSpacious,
              compact && s.destBoxCompact,
              { backgroundColor: pal.destBg, borderColor: pal.destBorder },
            ]}
          >
            <Text
              style={[
                s.destPrimaryLine,
                spacious && s.destPrimaryLineSpacious,
                compact && s.destPrimaryLineCompact,
                { color: pal.primary },
              ]}
            >
              {destPrimary}
            </Text>
            {destSecondary ? (
              <Text
                style={[
                  s.destSecondaryLine,
                  spacious && s.destSecondaryLineSpacious,
                  compact && s.destSecondaryLineCompact,
                  { color: pal.secondary },
                ]}
              >
                {destSecondary}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      <View
        style={[
          s.footer,
          spacious && s.footerSpacious,
          compact && s.footerCompact,
          { borderTopColor: pal.dashed },
        ]}
      >
        <View style={s.footerLeft}>
          <Text
            style={[
              s.sentFromLabel,
              spacious && s.sentFromLabelSpacious,
              compact && s.sentFromLabelCompact,
              { color: pal.isColor ? meta.text : pal.muted },
            ]}
          >
            Sender
          </Text>
          <Text
            style={[
              s.fromPhone,
              spacious && s.fromPhoneSpacious,
              compact && s.fromPhoneCompact,
              { color: pal.primary },
            ]}
          >
            {senderPhone}
          </Text>
          <Text
            style={[
              s.orderRefSmall,
              spacious && s.orderRefSmallSpacious,
              compact && s.orderRefSmallCompact,
              { color: pal.muted },
            ]}
          >
            Order #{ref}
          </Text>
        </View>

        <View style={[s.footerRight, spacious && s.footerRightSpacious]}>
          {logoMarkSrc ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop
            <Image
              src={logoMarkSrc}
              style={[
                s.hmMark,
                spacious && s.hmMarkSpacious,
                compact && s.hmMarkCompact,
              ]}
            />
          ) : null}
          <View style={s.footerBrandStack}>
            <Text
              style={[
                s.fromBrand,
                spacious && s.fromBrandSpacious,
                { color: pal.primary },
              ]}
            >
              HUMAIDDAN STORES
            </Text>
            <Text
              style={[
                s.websiteUrl,
                spacious && s.websiteUrlSpacious,
                { color: pal.muted },
              ]}
            >
              {STORE_WEBSITE}
            </Text>
          </View>
        </View>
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
                        spacious={!compact}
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
                    { color: pal.phone, fontSize: getThermalPhoneSize(ph) },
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
