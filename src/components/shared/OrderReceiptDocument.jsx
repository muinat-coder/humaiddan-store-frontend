"use client";

import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";
import {
  INK,
  PDF_FONT_BODY,
  PDF_FONT_DISPLAY,
  formatCompactQty,
  formatPdfDate,
  formatPdfMoney,
  getOrderPayment,
  getOrderRef,
  getOrderUnitSummary,
  itemCompactDetails,
  paymentTone,
  sentenceCase,
  uniqueJoin,
} from "@/components/shared/pdf-theme";

const DELIVERY_TEXT = {
  pickup: "Shop pickup, Abule Egba",
  dispatch: "Lagos dispatch rider",
  park: "Interstate park waybill",
};

const SOURCE_LABELS = {
  web: "Website",
  whatsapp: "WhatsApp",
  walkin: "Walk-in",
  phone: "Phone call",
  custom: "Custom",
  admin: "Manual",
};

const s = StyleSheet.create({
  page: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8.5,
    lineHeight: 1.38,
    color: INK.text,
    backgroundColor: "#FFFFFF",
    paddingTop: 26,
    paddingHorizontal: 26,
    paddingBottom: 42,
  },
  masthead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 14,
  },
  brandStack: {
    width: 118,
    alignItems: "center",
  },
  logo: {
    width: 108,
    height: 48.6,
    objectFit: "contain",
  },
  logoPhone: {
    marginTop: 4,
    fontSize: 6.9,
    fontWeight: 500,
    color: "#475569",
    letterSpacing: 0.25,
    textAlign: "center",
  },
  wordmark: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 13.5,
    letterSpacing: 1,
    color: INK.navy,
  },
  docRight: {
    alignItems: "flex-end",
  },
  docTitle: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 17.5,
    letterSpacing: 1.6,
    color: INK.navy,
    lineHeight: 1,
  },
  docRef: {
    marginTop: 5,
    fontSize: 9.2,
    fontWeight: 600,
    color: "#334155",
    letterSpacing: 0.3,
  },
  accentBar: {
    flexDirection: "row",
    height: 2,
    marginBottom: 12,
  },
  accentGold: {
    width: 56,
    height: 2,
    backgroundColor: INK.gold,
  },
  accentNavy: {
    flex: 1,
    height: 2,
    backgroundColor: INK.navy,
  },
  metaStrip: {
    flexDirection: "row",
    borderBottomWidth: 0.6,
    borderBottomColor: "#E2E8F0",
    paddingBottom: 10,
    marginBottom: 13,
  },
  metaCol: {
    flex: 1,
  },
  metaColDivided: {
    flex: 1,
    paddingLeft: 12,
    borderLeftWidth: 0.6,
    borderLeftColor: "#E2E8F0",
  },
  metaLabel: {
    fontSize: 5.9,
    fontWeight: 600,
    color: "#94A3B8",
    letterSpacing: 0.75,
    textTransform: "uppercase",
    marginBottom: 2.5,
  },
  metaValue: {
    fontSize: 8.1,
    fontWeight: 600,
    color: INK.navy,
  },
  statusInline: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 99,
    marginRight: 4.5,
  },
  infoGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 20,
    marginBottom: 15,
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 5.9,
    fontWeight: 600,
    color: "#94A3B8",
    letterSpacing: 0.75,
    textTransform: "uppercase",
    marginBottom: 3,
  },
  infoName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 9.8,
    color: INK.navy,
    marginBottom: 2,
  },
  infoLine: {
    fontSize: 7.6,
    color: "#475569",
    lineHeight: 1.42,
  },
  tableWrap: {
    borderWidth: 0.6,
    borderColor: "#DCE4F0",
    borderRadius: 5,
  },
  tableHead: {
    flexDirection: "row",
    backgroundColor: INK.navy,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderTopLeftRadius: 4.5,
    borderTopRightRadius: 4.5,
  },
  th: {
    fontSize: 6.1,
    fontWeight: 600,
    color: "#FFFFFF",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 7.5,
    paddingHorizontal: 10,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E5EAF1",
  },
  rowAlt: {
    backgroundColor: "#F4F7FB",
  },
  colItem: { flex: 1, paddingRight: 10 },
  colQty: { width: 58, textAlign: "right" },
  colUnit: { width: 58, textAlign: "right" },
  colAmount: { width: 66, textAlign: "right" },
  itemName: {
    fontSize: 8.3,
    fontWeight: 600,
    color: INK.navy,
    lineHeight: 1.28,
  },
  itemMeta: {
    fontSize: 6.5,
    color: "#7E8A9C",
    marginTop: 1.5,
  },
  cellText: {
    fontSize: 7.8,
    color: "#475569",
  },
  cellAmount: {
    fontSize: 8.1,
    fontWeight: 600,
    color: INK.navy,
  },
  tableSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: "#F8FAFC",
    borderBottomLeftRadius: 4.5,
    borderBottomRightRadius: 4.5,
    fontSize: 7.2,
    fontWeight: 600,
    color: "#334155",
  },
  bottomGrid: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 20,
  },
  payNotes: {
    flex: 1,
    paddingTop: 1,
  },
  noteHeading: {
    fontSize: 5.9,
    fontWeight: 600,
    color: "#94A3B8",
    letterSpacing: 0.75,
    textTransform: "uppercase",
    marginBottom: 4,
  },
  noteText: {
    fontSize: 7.3,
    color: "#475569",
    lineHeight: 1.5,
  },
  bankCard: {
    marginTop: 9,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: "#F8FAFC",
    borderWidth: 0.5,
    borderColor: "#E2E8F0",
    borderLeftWidth: 2.5,
    borderLeftColor: INK.gold,
    borderRadius: 4,
  },
  bankLabel: {
    fontSize: 5.8,
    fontWeight: 600,
    color: "#64748B",
    letterSpacing: 0.7,
    textTransform: "uppercase",
    marginBottom: 2.5,
  },
  bankNumber: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 10.5,
    fontWeight: 600,
    color: INK.navy,
    letterSpacing: 0.6,
  },
  bankMeta: {
    marginTop: 2,
    fontSize: 7.1,
    color: "#475569",
  },
  totals: {
    width: 168,
  },
  tRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2.6,
    paddingHorizontal: 4,
  },
  tLabel: {
    fontSize: 7.8,
    color: "#64748B",
  },
  tVal: {
    fontSize: 8,
    fontWeight: 500,
    color: INK.text,
  },
  grandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 5,
    paddingVertical: 7,
    paddingHorizontal: 8,
    backgroundColor: "#EEF2F8",
    borderTopWidth: 1.25,
    borderTopColor: INK.navy,
    borderRadius: 4,
  },
  grandLabel: {
    fontSize: 8.6,
    fontWeight: 600,
    color: INK.navy,
    letterSpacing: 0.2,
  },
  grandVal: {
    fontFamily: PDF_FONT_DISPLAY,
    fontSize: 12.8,
    fontWeight: 600,
    color: INK.navy,
  },
  balanceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 5,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: "#FFFFFF",
    borderWidth: 0.75,
    borderColor: "#CBD5E1",
  },
  balanceLabel: {
    fontSize: 7.5,
    fontWeight: 600,
    color: "#334155",
  },
  balanceVal: {
    fontSize: 9.4,
    fontWeight: 600,
    color: INK.navy,
  },
  paidRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 5,
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: "#EFF8F3",
    borderWidth: 0.6,
    borderColor: "#B7DEC9",
  },
  paidLabel: {
    fontSize: 7.3,
    fontWeight: 600,
    color: "#1E6040",
    letterSpacing: 0.2,
  },
  paidVal: {
    fontSize: 8.8,
    fontWeight: 600,
    color: "#1E6040",
  },
  footer: {
    position: "absolute",
    left: 26,
    right: 26,
    bottom: 16,
    paddingTop: 7,
    borderTopWidth: 0.5,
    borderTopColor: "#E2E8F0",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerText: {
    fontSize: 6.7,
    color: "#94A3B8",
  },
  footerPhone: {
    fontSize: 6.9,
    fontWeight: 600,
    color: "#475569",
  },
});

function getDeliverySummaryLines(order) {
  const methodKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const addr = order?.shippingAddress || {};
  if (methodKey === "pickup") {
    return [STORE_INFO.address];
  }
  const street = String(addr.street || "").trim();
  const cityState = uniqueJoin([addr.city, addr.state]);
  const park = methodKey === "park" && addr.preferredPark ? `Park: ${addr.preferredPark}` : "";
  const lines = [street, cityState, park].filter(Boolean);
  return lines.length > 0 ? lines : ["Address confirmed at dispatch"];
}

/**
 * World-class minimalist A5 Invoice & Payment Receipt (148 x 210 mm).
 * Features true-color logo, Swiss hairline metadata strip, Navy striped table,
 * crisp tabular totals, and clean neutral banking instructions.
 */
export function OrderReceiptDocument({ order, docType = "receipt", logoSrc = "" }) {
  const isInvoice = docType === "invoice";
  const ref = getOrderRef(order);
  const customer = order?.customer || {};
  const addr = order?.shippingAddress || {};
  const items = Array.isArray(order?.items) ? order.items : [];
  const { summaryLabel, totalPieces } = getOrderUnitSummary(order);
  const { paymentStatus, total, amountPaid, balanceDue } = getOrderPayment(order);
  const tone = paymentTone(paymentStatus);
  const statusFg = tone === INK.gold ? "#475569" : tone;
  const issuedDate = formatPdfDate(order?.createdAt || order?.date);
  const paidDate = formatPdfDate(order?.paidAt || order?.verifiedAt);
  const orderStatus = String(order?.status || "Order Placed");
  const channelLabel = SOURCE_LABELS[String(order?.source || "web").toLowerCase()] || "Website";
  const deliveryLabel =
    DELIVERY_TEXT[String(order?.deliveryMethod || "dispatch").toLowerCase()] ||
    "Lagos dispatch rider";

  const subtotal = Number(order?.subtotal ?? 0);
  const discount = Number(order?.discount ?? 0);
  const deliveryFee = Number(order?.deliveryFee ?? 0);
  const isUnpaidInvoice = isInvoice && balanceDue > 0;

  return (
    <Document
      title={`Humaiddan Stores ${isInvoice ? "Invoice" : "Receipt"} ${ref}`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      <Page size="A5" style={s.page}>
        {/* Clean Brand Header (phone centered optically under logo) */}
        <View style={s.masthead} fixed>
          <View style={s.brandStack}>
            {logoSrc ? (
              <Image src={logoSrc} style={s.logo} />
            ) : (
              <Text style={s.wordmark}>HUMAIDDAN STORES</Text>
            )}
            <Text style={s.logoPhone}>{STORE_INFO.phone}</Text>
          </View>
          <View style={s.docRight}>
            <Text style={s.docTitle}>{isInvoice ? "INVOICE" : "RECEIPT"}</Text>
            <Text style={s.docRef}>#{ref}</Text>
          </View>
        </View>

        {/* Signature Gold + Navy Accent Rule */}
        <View style={s.accentBar} fixed>
          <View style={s.accentGold} />
          <View style={s.accentNavy} />
        </View>

        {/* Swiss Hairline Metadata Strip */}
        <View style={s.metaStrip} wrap={false}>
          <View style={s.metaCol}>
            <Text style={s.metaLabel}>Date issued</Text>
            <Text style={s.metaValue}>{issuedDate || "-"}</Text>
          </View>
          <View style={s.metaColDivided}>
            <Text style={s.metaLabel}>Payment status</Text>
            <View style={s.statusInline}>
              <View style={[s.statusDot, { backgroundColor: statusFg }]} />
              <Text style={[s.metaValue, { color: statusFg }]}>
                {sentenceCase(paymentStatus)}
              </Text>
            </View>
          </View>
          <View style={s.metaColDivided}>
            <Text style={s.metaLabel}>Fulfilment</Text>
            <Text style={s.metaValue}>{orderStatus}</Text>
          </View>
          <View style={s.metaColDivided}>
            <Text style={s.metaLabel}>Channel</Text>
            <Text style={s.metaValue}>{channelLabel}</Text>
          </View>
        </View>

        {/* Billed To & Delivery */}
        <View style={s.infoGrid} wrap={false}>
          <View style={s.infoCol}>
            <Text style={s.infoLabel}>Billed to</Text>
            <Text style={s.infoName}>{customer.name || "Customer"}</Text>
            {customer.businessName ? (
              <Text style={s.infoLine}>{customer.businessName}</Text>
            ) : null}
            {customer.phone ? <Text style={s.infoLine}>{customer.phone}</Text> : null}
            {customer.email ? <Text style={s.infoLine}>{customer.email}</Text> : null}
          </View>

          <View style={s.infoCol}>
            <Text style={s.infoLabel}>Delivery</Text>
            <Text style={s.infoName}>{deliveryLabel}</Text>
            {getDeliverySummaryLines(order).map((line) => (
              <Text key={line} style={s.infoLine}>
                {line}
              </Text>
            ))}
            {addr.notes ? (
              <Text style={[s.infoLine, { color: "#7E8A9C", marginTop: 2 }]}>
                Note: {addr.notes}
              </Text>
            ) : null}
          </View>
        </View>

        {/* Navy-Headed Striped Table (Explicit Corner Radius for react-pdf) */}
        <View style={s.tableWrap}>
          <View style={s.tableHead}>
            <Text style={[s.th, s.colItem]}>Item</Text>
            <Text style={[s.th, s.colQty]}>Qty</Text>
            <Text style={[s.th, s.colUnit]}>Price</Text>
            <Text style={[s.th, s.colAmount]}>Amount</Text>
          </View>

          {items.map((item, idx) => {
            const qty = Number(item.quantity || item.qty || 1);
            const unitPrice = Number(item.unitPrice || 0);
            const lineTotal = Number(item.lineTotal ?? unitPrice * qty);
            return (
              <View
                key={`${item.productId || item.sku || "item"}-${idx}`}
                style={[s.row, idx % 2 === 1 && s.rowAlt]}
                wrap={false}
              >
                <View style={s.colItem}>
                  <Text style={s.itemName}>{item.name || "Product item"}</Text>
                  <Text style={s.itemMeta}>{itemCompactDetails(item)}</Text>
                </View>
                <Text style={[s.cellText, s.colQty]}>{formatCompactQty(item)}</Text>
                <Text style={[s.cellText, s.colUnit]}>{formatPdfMoney(unitPrice)}</Text>
                <Text style={[s.cellAmount, s.colAmount]}>{formatPdfMoney(lineTotal)}</Text>
              </View>
            );
          })}

          <View style={s.tableSummary} wrap={false}>
            <Text>
              {items.length} {items.length === 1 ? "item" : "items"} · {summaryLabel}
              {totalPieces > 0 && summaryLabel !== `${totalPieces} ${totalPieces === 1 ? "piece" : "pieces"}`
                ? ` (${totalPieces} ${totalPieces === 1 ? "piece" : "pieces"} total)`
                : ""}
            </Text>
            <Text>Subtotal: {formatPdfMoney(subtotal || total)}</Text>
          </View>
        </View>

        {/* Totals & Payment Details */}
        <View style={s.bottomGrid} wrap={false}>
          <View style={s.payNotes}>
            <Text style={s.noteHeading}>
              {isInvoice ? (balanceDue > 0 ? "How to pay" : "Settlement") : "Payment received"}
            </Text>
            {isInvoice ? (
              <Text style={s.noteText}>
                {balanceDue > 0
                  ? `Use #${ref} as your transfer description, then share your receipt on WhatsApp.`
                  : `Order #${ref} is paid in full. No further payment is required.`}
                {order?.transferReference ? `\nReference: ${order.transferReference}` : ""}
              </Text>
            ) : (
              <Text style={s.noteText}>
                {uniqueJoin(
                  [
                    `Method: ${order?.paymentMethod || "Bank transfer"}`,
                    paidDate ? `Paid on: ${paidDate}` : "",
                    order?.transferReference ? `Reference: ${order.transferReference}` : `Reference: ${ref}`,
                  ],
                  "\n"
                )}
              </Text>
            )}

            {isUnpaidInvoice ? (
              <View style={s.bankCard}>
                <Text style={s.bankLabel}>Bank transfer details</Text>
                <Text style={s.bankNumber}>{STORE_INFO.bankAccount.accountNumber}</Text>
                <Text style={s.bankMeta}>
                  {STORE_INFO.bankAccount.bankName} · {STORE_INFO.bankAccount.accountName}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={s.totals}>
            <View style={s.tRow}>
              <Text style={s.tLabel}>Subtotal</Text>
              <Text style={s.tVal}>{formatPdfMoney(subtotal || total)}</Text>
            </View>
            <View style={s.tRow}>
              <Text style={s.tLabel}>Delivery</Text>
              <Text style={s.tVal}>
                {deliveryFee > 0
                  ? formatPdfMoney(deliveryFee)
                  : order?.deliveryMethod === "pickup"
                    ? "Free"
                    : "Pay rider"}
              </Text>
            </View>
            {discount > 0 ? (
              <View style={s.tRow}>
                <Text style={s.tLabel}>
                  {order?.promoCode ? `Discount (${order.promoCode})` : "Discount"}
                </Text>
                <Text style={[s.tVal, { color: "#1E6040" }]}>
                  -{formatPdfMoney(discount)}
                </Text>
              </View>
            ) : null}

            <View style={s.grandRow}>
              <Text style={s.grandLabel}>Total</Text>
              <Text style={s.grandVal}>{formatPdfMoney(total)}</Text>
            </View>

            {amountPaid > 0 && balanceDue > 0 ? (
              <View style={[s.tRow, { marginTop: 3 }]}>
                <Text style={s.tLabel}>Paid so far</Text>
                <Text style={[s.tVal, { color: "#1E6040" }]}>
                  -{formatPdfMoney(amountPaid)}
                </Text>
              </View>
            ) : null}

            {balanceDue > 0 ? (
              <View style={s.balanceRow}>
                <Text style={s.balanceLabel}>Balance due</Text>
                <Text style={s.balanceVal}>{formatPdfMoney(balanceDue)}</Text>
              </View>
            ) : (
              <View style={s.paidRow}>
                <Text style={s.paidLabel}>Paid in full</Text>
                <Text style={s.paidVal}>{formatPdfMoney(amountPaid || total)}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Minimal Footer */}
        <View style={s.footer} fixed>
          <Text style={s.footerText}>Thank you for shopping with Humaiddan Stores</Text>
          <Text style={s.footerPhone}>WhatsApp {STORE_INFO.phone}</Text>
        </View>
      </Page>
    </Document>
  );
}
