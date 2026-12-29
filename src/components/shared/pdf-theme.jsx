"use client";

import { Font, Image, StyleSheet, Text, View } from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";

export const PDF_FONT_BODY = "HumaiddanInter";
export const PDF_FONT_DISPLAY = "HumaiddanJakarta";

let registeredFontBase = "";

/**
 * Registers the subset brand fonts shipped in /public/fonts/pdf. Inter's
 * figures are pre-frozen to tabular widths so money columns line up.
 */
export function registerPdfFonts(baseUrl) {
  if (!baseUrl || registeredFontBase === baseUrl) return;
  const base = baseUrl.replace(/\/$/, "");
  Font.register({
    family: PDF_FONT_BODY,
    fonts: [
      { src: `${base}/Inter-Regular.ttf`, fontWeight: 400 },
      { src: `${base}/Inter-Medium.ttf`, fontWeight: 500 },
      { src: `${base}/Inter-SemiBold.ttf`, fontWeight: 600 },
    ],
  });
  Font.register({
    family: PDF_FONT_DISPLAY,
    fonts: [
      { src: `${base}/PlusJakartaSans-Medium.ttf`, fontWeight: 500 },
      { src: `${base}/PlusJakartaSans-SemiBold.ttf`, fontWeight: 600 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
  registeredFontBase = baseUrl;
}

export const INK = {
  navy: "#0D1A3D",
  text: "#1D2433",
  secondary: "#525B6B",
  muted: "#8A909C",
  hairline: "#E6E1D7",
  hairlineStrong: "#CFC7B8",
  paper: "#FAF7F1",
  gold: "#B8913E",
  goldSoft: "#D9BE7F",
  goldText: "#7F6122",
  // Soft section fills: warm ivory for brand moments, cool mist for data.
  ivory: "#FBF8F2",
  stripe: "#F7F4EE",
  mist: "#F3F5F9",
  mistStrong: "#E9EDF4",
  mistLine: "#DCE2EC",
};

/** Mixes a hex colour toward white; amount 0.1 keeps 10% of the colour. */
export function tint(hex, amount = 0.1) {
  const n = parseInt(String(hex).replace("#", ""), 16);
  const mix = (c) => Math.round(255 - (255 - c) * amount);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1).toUpperCase()}`;
}

const STATUS_TONES = {
  paid: "#2F7A55",
  verified: "#3C6E9E",
  "part payment": "#4A5AA8",
  rejected: "#B4463F",
  refunded: "#B4463F",
};

export function paymentTone(status) {
  return STATUS_TONES[String(status || "").toLowerCase()] || INK.gold;
}

export function formatPdfMoney(value) {
  const num = Math.round(Number(value) || 0);
  return `₦${num.toLocaleString("en-NG")}`;
}

export function formatPdfDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function sentenceCase(value) {
  const s = String(value || "").trim();
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export function uniqueJoin(parts, separator = ", ") {
  return parts
    .map((p) => String(p || "").trim())
    .filter((v, i, arr) => v && arr.indexOf(v) === i)
    .join(separator);
}

export function getOrderRef(order) {
  return String(order?.orderRef || order?.id || order?._id || "ORDER");
}

export function getOrderQuantities(order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  const totalBundles =
    Number(order?.totalBundles) ||
    items.reduce((sum, i) => sum + (Number(i.quantity || i.qty) || 1), 0);
  const totalPieces =
    order?.totalPieces !== undefined && order?.totalPieces !== null
      ? Number(order.totalPieces)
      : items.reduce((sum, i) => {
          const uType = String(i.unitType || "bundle").toLowerCase();
          if (uType === "bale") return sum;
          const qty = Number(i.quantity || i.qty) || 1;
          const bSize = uType === "piece" ? 1 : Number(i.bundleSize) || 10;
          return sum + (Number(i.totalPieces) || qty * bSize);
        }, 0);
  return { items, totalBundles, totalPieces };
}

export function getOrderPayment(order) {
  const paymentStatus = String(order?.paymentStatus || "Awaiting Verification");
  const total = Number(order?.total ?? 0);
  const amountPaid =
    paymentStatus === "Paid" ? total : Math.max(0, Number(order?.amountPaid) || 0);
  const balanceDue =
    paymentStatus === "Paid"
      ? 0
      : order?.balanceDue !== null && order?.balanceDue !== undefined
        ? Math.max(0, Number(order.balanceDue))
        : Math.max(0, total - amountPaid);
  return { paymentStatus, total, amountPaid, balanceDue };
}

const PAYMENT_TYPE_LABELS = {
  deposit: "Deposit",
  balance: "Balance payment",
  order_payment: "Payment received",
  delivery_fee: "Delivery fee",
  credit: "Store credit",
  custom: "Payment",
};

/**
 * Builds a reconciled, chronological payment ledger for A5 Invoices & Receipts.
 * Combines linked PaymentRecord entries with Order.amountPaid so part payments
 * always appear and always reconcile cleanly to the exact Naira.
 */
export function getOrderPaymentBreakdown(order) {
  const { paymentStatus, total, amountPaid, balanceDue } = getOrderPayment(order);
  const rawPayments = Array.isArray(order?.payments) ? order.payments : [];
  const ref = getOrderRef(order);

  const normalized = rawPayments
    .map((p, idx) => {
      const status = String(p?.status || "Awaiting Verification");
      const amount = Math.max(0, Number(p?.amount) || 0);
      const typeKey = String(p?.type || "order_payment").toLowerCase();
      return {
        id: String(p?.id || p?._id || p?.paymentRef || `pay-${idx}`),
        paymentRef: String(p?.paymentRef || ""),
        label: String(p?.title || "").trim() || PAYMENT_TYPE_LABELS[typeKey] || "Payment",
        method: String(p?.paymentMethod || "Bank Transfer"),
        reference: String(p?.transferReference || p?.paymentRef || "").trim(),
        date: p?.paidAt || p?.createdAt || null,
        status,
        amount,
      };
    })
    .filter((p) => p.amount > 0)
    .sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));

  const confirmed = normalized.filter((p) =>
    ["Paid", "Verified"].includes(p.status)
  );
  const pending = normalized.filter(
    (p) => p.status === "Awaiting Verification"
  );

  const isPartPayment =
    paymentStatus === "Part Payment" || (amountPaid > 0 && balanceDue > 0);

  const ledger = [...confirmed];
  const confirmedSum = ledger.reduce((sum, p) => sum + p.amount, 0);

  if (ledger.length === 0 && amountPaid > 0) {
    ledger.push({
      id: "order-summary-payment",
      paymentRef: "",
      label: isPartPayment ? "Part payment" : "Payment received",
      method: String(order?.paymentMethod || "Bank Transfer"),
      reference: String(order?.transferReference || ref).trim(),
      date: order?.paidAt || order?.updatedAt || order?.createdAt || null,
      status: paymentStatus === "Paid" ? "Paid" : "Part Payment",
      amount: amountPaid,
    });
  } else if (amountPaid > confirmedSum) {
    const gap = Math.round(amountPaid - confirmedSum);
    if (gap > 0) {
      ledger.unshift({
        id: "earlier-payment",
        paymentRef: "",
        label: "Earlier payment",
        method: String(order?.paymentMethod || "Bank Transfer"),
        reference: String(order?.transferReference || ref).trim(),
        date: order?.createdAt || null,
        status: "Paid",
        amount: gap,
      });
    }
  }

  const totalConfirmedPaid =
    ledger.length > 0
      ? Math.max(amountPaid, ledger.reduce((sum, p) => sum + p.amount, 0))
      : amountPaid;

  const effectiveBalance =
    paymentStatus === "Paid"
      ? 0
      : Math.max(0, total > 0 ? total - totalConfirmedPaid : balanceDue);

  const showHistoryTable =
    isPartPayment || ledger.length > 1 || pending.length > 0;

  return {
    paymentStatus,
    total,
    amountPaid: totalConfirmedPaid,
    balanceDue: effectiveBalance,
    isPartPayment,
    confirmed: ledger,
    pending,
    showHistoryTable,
  };
}

export function formatCompactQty(item) {
  const qty = Number(item?.quantity || item?.qty || 1);
  const uType = String(item?.unitType || "bundle").toLowerCase();
  if (uType === "bale") return `${qty} ${qty === 1 ? "bale" : "bales"}`;
  if (uType === "piece") return `${qty} ${qty === 1 ? "piece" : "pieces"}`;
  return `${qty} ${qty === 1 ? "bundle" : "bundles"}`;
}

export function getOrderUnitSummary(order) {
  const items = Array.isArray(order?.items) ? order.items : [];
  let bundles = 0;
  let bales = 0;
  let pieces = 0;
  let loosePieces = 0;
  for (const item of items) {
    const qty = Number(item?.quantity || item?.qty || 1);
    const uType = String(item?.unitType || "bundle").toLowerCase();
    if (uType === "bale") {
      bales += qty;
    } else if (uType === "piece") {
      loosePieces += qty;
      pieces += qty;
    } else {
      bundles += qty;
      const bSize = Number(item?.bundleSize || 10);
      pieces += Number(item?.totalPieces) || qty * bSize;
    }
  }
  const parts = [];
  if (bundles > 0) parts.push(`${bundles} ${bundles === 1 ? "bundle" : "bundles"}`);
  if (bales > 0) parts.push(`${bales} ${bales === 1 ? "bale" : "bales"}`);
  if (loosePieces > 0) parts.push(`${loosePieces} ${loosePieces === 1 ? "piece" : "pieces"}`);
  const summaryLabel = parts.join(", ") || "0 items";
  return { bundles, bales, loosePieces, totalPieces: pieces, summaryLabel };
}

export function itemCompactDetails(item) {
  const uType = String(item?.unitType || "bundle").toLowerCase();
  const bundleSize = Number(item?.bundleSize || 10);
  const unitNote =
    uType === "piece"
      ? "Sold per piece"
      : uType === "bale"
        ? item?.baleSizeLabel
          ? `Bale (${item.baleSizeLabel})`
          : "Whole bale"
        : `${bundleSize} ${bundleSize === 1 ? "piece" : "pieces"} per bundle`;
  return uniqueJoin(
    [
      item?.sku ? item.sku : "",
      item?.size ? `Size ${item.size}` : "",
      item?.color ? sentenceCase(item.color) : "",
      unitNote,
    ],
    " · "
  );
}

export function itemDetails(item) {
  const uType = String(item?.unitType || "bundle").toLowerCase();
  const bundleSize = Number(item?.bundleSize || 10);
  const unitNote =
    uType === "piece"
      ? "Single piece"
      : uType === "bale"
        ? item?.baleSizeLabel
          ? `Bale · ${item.baleSizeLabel}`
          : "Whole bale"
        : `${bundleSize} pcs per bundle`;
  return uniqueJoin(
    [
      item?.sku ? `SKU ${item.sku}` : "",
      item?.size ? `Size ${item.size}` : "",
      item?.color ? sentenceCase(item.color) : "",
      unitNote,
    ],
    "  ·  "
  );
}

export const base = StyleSheet.create({
  page: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9,
    lineHeight: 1.4,
    color: INK.text,
    backgroundColor: "#FFFFFF",
    paddingTop: 36,
    paddingHorizontal: 44,
    paddingBottom: 56,
  },
  mastheadBand: {
    marginTop: -36,
    marginHorizontal: -44,
    paddingTop: 28,
    paddingHorizontal: 44,
    backgroundColor: INK.ivory,
  },
  masthead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingBottom: 16,
  },
  logo: {
    width: 128,
    height: 60,
    objectFit: "contain",
    marginBottom: 8,
  },
  wordmark: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 15,
    color: INK.navy,
    marginBottom: 10,
  },
  storeLine: {
    fontSize: 8,
    color: INK.secondary,
    lineHeight: 1.5,
  },
  titleCol: {
    alignItems: "flex-end",
  },
  docTitle: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 28,
    lineHeight: 1,
    color: INK.navy,
    letterSpacing: -0.6,
  },
  docRef: {
    marginTop: 8,
    fontSize: 10,
    fontWeight: 500,
    color: INK.text,
  },
  docSub: {
    marginTop: 3,
    fontSize: 8,
    color: INK.muted,
  },
  goldRule: {
    height: 1.5,
    marginHorizontal: -44,
    backgroundColor: INK.gold,
  },
  rule: {
    height: 0.5,
    backgroundColor: INK.hairline,
  },
  label: {
    fontSize: 7.5,
    color: INK.muted,
    marginBottom: 4,
  },
  value: {
    fontSize: 9.5,
    fontWeight: 500,
    color: INK.text,
  },
  factsRow: {
    marginTop: 14,
    flexDirection: "row",
    backgroundColor: INK.mist,
    borderRadius: 8,
    paddingVertical: 10,
  },
  factCol: {
    flex: 1,
    paddingHorizontal: 14,
    borderLeftWidth: 0.75,
    borderLeftColor: INK.mistLine,
  },
  factColFirst: {
    borderLeftWidth: 0,
  },
  card: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  tableHead: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: INK.mistStrong,
    borderRadius: 6,
    paddingVertical: 7,
    paddingHorizontal: 10,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  tableRowStriped: {
    backgroundColor: INK.stripe,
  },
  tableTotal: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 2,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopWidth: 0.75,
    borderTopColor: INK.navy,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 6,
  },
  sectionTitle: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 10,
    color: INK.navy,
    marginBottom: 10,
  },
  partyName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 12,
    color: INK.navy,
    marginBottom: 4,
  },
  partyLine: {
    fontSize: 8.5,
    color: INK.secondary,
    lineHeight: 1.55,
  },
  th: {
    fontSize: 7.5,
    fontWeight: 600,
    color: INK.navy,
  },
  itemName: {
    fontSize: 9.5,
    fontWeight: 500,
    color: INK.text,
  },
  itemMeta: {
    marginTop: 3,
    fontSize: 7.5,
    color: INK.muted,
  },
  cell: {
    fontSize: 9,
    color: INK.secondary,
  },
  cellStrong: {
    fontSize: 9,
    fontWeight: 500,
    color: INK.text,
  },
  footer: {
    position: "absolute",
    // A4 is 841.89pt tall; anchoring from the top avoids react-pdf's bottom offset bug.
    top: 796,
    left: 44,
    right: 44,
    paddingTop: 10,
    borderTopWidth: 0.5,
    borderTopColor: INK.hairline,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  runningHeader: {
    position: "absolute",
    top: 16,
    left: 44,
    right: 44,
    fontSize: 7.5,
    color: INK.muted,
    textAlign: "right",
  },
  footerText: {
    fontSize: 7.5,
    color: INK.muted,
  },
  footerStrong: {
    fontSize: 7.5,
    fontWeight: 500,
    color: INK.secondary,
  },
});

export function PdfMasthead({ logoSrc, title, reference, subline }) {
  return (
    <View>
      <View style={base.mastheadBand}>
        <View style={base.masthead}>
          <View style={{ maxWidth: 280 }}>
            {logoSrc ? (
              // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop
              <Image src={logoSrc} style={base.logo} />
            ) : (
              <Text style={base.wordmark}>{STORE_INFO.name}</Text>
            )}
            <Text style={base.storeLine}>
              {STORE_INFO.phone}  ·  {STORE_INFO.email}
            </Text>
          </View>
          <View style={base.titleCol}>
            <Text style={base.docTitle}>{title}</Text>
            <Text style={base.docRef}>{reference}</Text>
            {subline ? <Text style={base.docSub}>{subline}</Text> : null}
          </View>
        </View>
      </View>
      <View style={base.goldRule} />
    </View>
  );
}

export function PdfFact({ label, value, tone, first, style }) {
  return (
    <View style={[base.factCol, first && base.factColFirst, style]}>
      <Text style={base.label}>{label}</Text>
      {tone ? (
        <View style={base.statusRow}>
          <View style={[base.dot, { backgroundColor: tone }]} />
          <Text style={base.value}>{value}</Text>
        </View>
      ) : (
        <Text style={base.value}>{value}</Text>
      )}
    </View>
  );
}

export function PdfRunningHeader({ text }) {
  return (
    <Text
      style={base.runningHeader}
      fixed
      render={({ pageNumber }) => (pageNumber > 1 ? `${text}  ·  continued` : "")}
    />
  );
}

export function PdfFooter({ note }) {
  return (
    <View style={base.footer} fixed>
      <Text style={base.footerText}>{note}</Text>
      <Text
        style={base.footerStrong}
        render={({ pageNumber, totalPages }) =>
          `${STORE_INFO.website || "humaiddanstore.com"}  ·  ${STORE_INFO.phone}  ·  Page ${pageNumber} of ${totalPages}`
        }
      />
    </View>
  );
}
