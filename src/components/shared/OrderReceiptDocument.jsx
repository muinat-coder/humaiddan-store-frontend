"use client";

import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";
import { formatDisplayPhone } from "@/lib/format";
import {
  INK,
  PDF_FONT_BODY,
  PDF_FONT_DISPLAY,
  formatCompactQty,
  formatPdfDate,
  formatPdfMoney,
  getOrderPaymentBreakdown,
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
  payHistoryWrap: {
    marginTop: 12,
    borderWidth: 0.6,
    borderColor: "#D8E4DF",
    borderRadius: 5,
    overflow: "hidden",
  },
  payHistoryHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#F2F7F4",
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: "#D8E4DF",
  },
  payHistoryTitle: {
    fontSize: 6.1,
    fontWeight: 600,
    color: "#1E6040",
    letterSpacing: 0.7,
    textTransform: "uppercase",
  },
  payHistoryCount: {
    fontSize: 6.6,
    fontWeight: 600,
    color: "#334155",
  },
  payRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5.5,
    paddingHorizontal: 10,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 0.5,
    borderBottomColor: "#EDF2F7",
  },
  payRowAlt: {
    backgroundColor: "#FAFBFD",
  },
  payColDate: {
    width: 62,
    fontSize: 7.2,
    color: "#64748B",
  },
  payColDesc: {
    flex: 1,
    paddingRight: 8,
  },
  payDescTitle: {
    fontSize: 7.4,
    fontWeight: 600,
    color: INK.navy,
  },
  payDescMeta: {
    fontSize: 6.4,
    color: "#7E8A9C",
    marginTop: 0.5,
  },
  payColAmt: {
    width: 64,
    textAlign: "right",
    fontSize: 7.8,
    fontWeight: 600,
    color: "#1E6040",
  },
  payPendingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 10,
    backgroundColor: "#FEFBF3",
  },
  payPendingText: {
    fontSize: 6.8,
    color: "#8E6514",
  },
  payPendingAmt: {
    fontSize: 7.2,
    fontWeight: 600,
    color: "#8E6514",
  },
  bankTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 2.5,
  },
  bankDueBadge: {
    fontSize: 6.4,
    fontWeight: 600,
    color: "#8E6514",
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
 * Single A5 Invoice or Payment Receipt page (shared by single & batch documents).
 */
function OrderReceiptPage({ order, docType = "receipt", logoSrc = "", pageKey }) {
  const isInvoice = docType === "invoice";
  const ref = getOrderRef(order);
  const customer = order?.customer || {};
  const addr = order?.shippingAddress || {};
  const items = Array.isArray(order?.items) ? order.items : [];
  const { summaryLabel, totalPieces } = getOrderUnitSummary(order);
  const {
    paymentStatus,
    total,
    amountPaid,
    balanceDue,
    isPartPayment,
    confirmed: confirmedPayments,
    pending: pendingPayments,
    showHistoryTable,
  } = getOrderPaymentBreakdown(order);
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
      <Page key={pageKey} size="A5" style={s.page}>
        {/* Clean Brand Header (phone centered optically under logo) */}
        <View style={s.masthead} fixed>
          <View style={s.brandStack}>
            {logoSrc ? (
              <Image src={logoSrc} style={s.logo} />
            ) : (
              <Text style={s.wordmark}>HUMAIDDAN STORES</Text>
            )}
            <Text style={s.logoPhone}>{formatDisplayPhone(STORE_INFO.phone)}</Text>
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
            {customer.phone ? (
              <Text style={s.infoLine}>{formatDisplayPhone(customer.phone)}</Text>
            ) : null}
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

        {/* Payment History Table (Part Payments, Multiple Instalments & Pending Proofs) */}
        {showHistoryTable ? (
          <View style={s.payHistoryWrap} wrap={false}>
            <View style={s.payHistoryHead}>
              <Text style={s.payHistoryTitle}>Payments made</Text>
              <Text style={s.payHistoryCount}>
                {confirmedPayments.length}{" "}
                {confirmedPayments.length === 1 ? "payment" : "payments"} · Total paid:{" "}
                {formatPdfMoney(amountPaid)}
              </Text>
            </View>

            {confirmedPayments.map((pay, idx) => (
              <View
                key={pay.id}
                style={[s.payRow, idx % 2 === 1 && s.payRowAlt]}
              >
                <Text style={s.payColDate}>{formatPdfDate(pay.date) || "-"}</Text>
                <View style={s.payColDesc}>
                  <Text style={s.payDescTitle}>{pay.label}</Text>
                  <Text style={s.payDescMeta}>
                    {uniqueJoin([
                      pay.method,
                      pay.reference ? `Ref: ${pay.reference}` : "",
                    ], " · ")}
                  </Text>
                </View>
                <Text style={s.payColAmt}>{formatPdfMoney(pay.amount)}</Text>
              </View>
            ))}

            {pendingPayments.map((pay) => (
              <View key={pay.id} style={s.payPendingRow}>
                <Text style={s.payPendingText}>
                  Awaiting confirmation:{" "}
                  {uniqueJoin([
                    pay.label,
                    pay.method,
                    pay.reference ? `Ref: ${pay.reference}` : "",
                  ], " · ")}
                </Text>
                <Text style={s.payPendingAmt}>{formatPdfMoney(pay.amount)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Totals & Payment Details */}
        <View style={s.bottomGrid} wrap={false}>
          <View style={s.payNotes}>
            <Text style={s.noteHeading}>
              {isInvoice
                ? balanceDue > 0
                  ? isPartPayment
                    ? "Balance payment"
                    : "How to pay"
                  : "Settlement"
                : isPartPayment
                  ? "Part payment received"
                  : "Payment received"}
            </Text>
            {isInvoice ? (
              <Text style={s.noteText}>
                {balanceDue > 0
                  ? isPartPayment
                    ? `Part payment of ${formatPdfMoney(amountPaid)} received. Balance due is ${formatPdfMoney(balanceDue)}. Use #${ref} as your transfer description, then share your receipt on WhatsApp.`
                    : `Use #${ref} as your transfer description, then share your receipt on WhatsApp.`
                  : `Order #${ref} is paid in full. No further payment is required.`}
                {order?.transferReference ? `\nReference: ${order.transferReference}` : ""}
              </Text>
            ) : (
              <Text style={s.noteText}>
                {uniqueJoin(
                  [
                    isPartPayment
                      ? `Paid so far: ${formatPdfMoney(amountPaid)} · Balance due: ${formatPdfMoney(balanceDue)}`
                      : `Method: ${order?.paymentMethod || "Bank transfer"}`,
                    !isPartPayment && paidDate ? `Paid on: ${paidDate}` : "",
                    order?.transferReference
                      ? `Reference: ${order.transferReference}`
                      : `Reference: ${ref}`,
                  ],
                  "\n"
                )}
              </Text>
            )}

            {isUnpaidInvoice ? (
              <View style={s.bankCard}>
                <View style={s.bankTopRow}>
                  <Text style={s.bankLabel}>Bank transfer details</Text>
                  {isPartPayment ? (
                    <Text style={s.bankDueBadge}>
                      Pay balance: {formatPdfMoney(balanceDue)}
                    </Text>
                  ) : null}
                </View>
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
                    : formatPdfMoney(0)}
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
                <Text style={s.tLabel}>Paid to date</Text>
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
          <Text style={s.footerPhone}>WhatsApp {formatDisplayPhone(STORE_INFO.phone)}</Text>
        </View>
      </Page>
  );
}

/**
 * Single-order A5 Invoice & Payment Receipt (148 x 210 mm).
 */
export function OrderReceiptDocument({ order, docType = "receipt", logoSrc = "" }) {
  const isInvoice = docType === "invoice";
  const ref = getOrderRef(order);
  return (
    <Document
      title={`Humaiddan Stores ${isInvoice ? "Invoice" : "Receipt"} ${ref}`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      <OrderReceiptPage
        order={order}
        docType={docType}
        logoSrc={logoSrc}
        pageKey={`rcpt-${ref}`}
      />
    </Document>
  );
}

/**
 * Multi-order A5 Receipts / Invoices PDF (one clean page per order).
 */
export function OrderReceiptBatchDocument({ orders = [], docType = "receipt", logoSrc = "" }) {
  const isInvoice = docType === "invoice";
  return (
    <Document
      title={`Humaiddan Stores ${isInvoice ? "Invoices" : "Receipts"} (${orders.length})`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      {orders.map((order, idx) => (
        <OrderReceiptPage
          key={`b-rcpt-${getOrderRef(order)}-${idx}`}
          order={order}
          docType={docType}
          logoSrc={logoSrc}
          pageKey={`b-rcpt-${getOrderRef(order)}-${idx}`}
        />
      ))}
    </Document>
  );
}

// Printable head width for 80mm mini thermal printers (72mm = 204.09pt; prevents clipping & downscaling)
const THERMAL_80_W = 204.09;

function estimateThermalReceiptHeight(order, docType, isColor = false) {
  const isInvoice = docType === "invoice";
  const items = Array.isArray(order?.items) ? order.items : [];
  const { balanceDue, confirmed, pending, showHistoryTable } =
    getOrderPaymentBreakdown(order);
  const discount = Number(order?.discount ?? 0);
  const deliveryLines = getDeliverySummaryLines(order);

  // Generous 203-DPI line height accounting so a single receipt/invoice NEVER splits mid-page
  let h = 112; // centered emblem + wordmark + phone + badge + rule + top pad
  h += 58; // meta rows (Date, Payment, Delivery)
  h += 30 + Math.max(1, deliveryLines.length) * 12 + 16; // customer 2-col block
  h += 24; // items heading

  for (const item of items) {
    const nmLines = Math.max(1, Math.ceil(String(item?.name || "Item").length / 16));
    const metaLines = Math.max(1, Math.ceil(itemCompactDetails(item).length / 24));
    h += nmLines * 12.5 + 12 + metaLines * 11 + 16;
  }

  h += 68 + (discount > 0 ? 15 : 0) + (balanceDue > 0 ? 38 : 30); // totals + boxes
  if (showHistoryTable) {
    h += 30 + confirmed.length * 32 + pending.length * 24;
  }
  if (isInvoice && balanceDue > 0) {
    h += 68; // bank transfer card
  }
  h += 86; // footer + WhatsApp + order # + website URL
  h += isColor ? 18 : 56; // mono: generous white space + tear/cut line + cutter clearance
  return Math.max(380, Math.ceil(h) + 38);
}

const tr = StyleSheet.create({
  page: {
    fontFamily: PDF_FONT_BODY,
    color: "#000000",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 5,
    paddingTop: 10,
    paddingBottom: 16,
  },
  sheetWrap: {
    width: "100%",
  },
  header: {
    alignItems: "center",
    paddingBottom: 4,
  },
  emblem: {
    width: 24,
    height: 22.5,
    objectFit: "contain",
    marginBottom: 2.5,
  },
  accentBar: {
    flexDirection: "column",
    marginHorizontal: -5,
    marginTop: -10,
    marginBottom: 8,
  },
  accentBarNavy: {
    height: 8.5,
    backgroundColor: "#0D1A3D",
  },
  accentBarGold: {
    height: 2,
    backgroundColor: "#B8913E",
  },
  logo: {
    width: 74,
    height: 32,
    objectFit: "contain",
    marginBottom: 2,
  },
  brand: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 10,
    letterSpacing: 0.65,
    color: "#000000",
  },
  brandSub: {
    marginTop: 1.5,
    fontSize: 7.2,
    fontWeight: 600,
    color: "#000000",
  },
  docBadge: {
    marginTop: 4,
    borderWidth: 1.1,
    borderColor: "#000000",
    borderRadius: 2,
    paddingHorizontal: 7,
    paddingVertical: 2,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 7.2,
    letterSpacing: 1,
    color: "#000000",
  },
  footerOrderRef: {
    marginTop: 3,
    fontSize: 7.2,
    fontWeight: 600,
    letterSpacing: 0.25,
  },
  footerWebsite: {
    marginTop: 2.5,
    fontSize: 7.2,
    fontWeight: 600,
    letterSpacing: 0.15,
    textAlign: "center",
  },
  customerToItemsRule: {
    marginTop: 10,
    marginBottom: 8,
    borderTopWidth: 1.05,
    borderTopColor: "#000000",
    borderTopStyle: "dashed",
  },
  dashedRule: {
    marginVertical: 6,
    borderTopWidth: 1.05,
    borderTopColor: "#000000",
    borderTopStyle: "dashed",
  },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    paddingVertical: 1.5,
    gap: 6,
  },
  kvLabel: {
    fontSize: 7.6,
    fontWeight: 600,
    color: "#000000",
  },
  kvVal: {
    fontSize: 7.8,
    fontWeight: 600,
    color: "#000000",
    textAlign: "right",
  },
  sectionLabel: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 7.2,
    letterSpacing: 0.7,
    textTransform: "uppercase",
    color: "#000000",
    marginBottom: 2.5,
  },
  customerGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  customerLeft: {
    flex: 1,
  },
  customerRight: {
    maxWidth: "48%",
    alignItems: "flex-end",
  },
  partyName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 8.2,
    lineHeight: 1.24,
    color: "#000000",
  },
  partyLine: {
    marginTop: 1,
    fontSize: 7.2,
    fontWeight: 600,
    lineHeight: 1.26,
    color: "#000000",
  },
  partyLineRight: {
    fontSize: 7.2,
    fontWeight: 600,
    lineHeight: 1.26,
    textAlign: "right",
    color: "#000000",
  },
  itemBlock: {
    paddingVertical: 2,
  },
  itemDivider: {
    marginVertical: 4.5,
    borderTopWidth: 0.95,
    borderTopColor: "#000000",
    borderTopStyle: "solid",
  },
  itemTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 6,
  },
  itemName: {
    flex: 1,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 8.4,
    lineHeight: 1.24,
    color: "#000000",
  },
  itemAmt: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 8.4,
    color: "#000000",
    textAlign: "right",
  },
  itemSubLine: {
    marginTop: 1.4,
    fontSize: 7.4,
    fontWeight: 600,
    lineHeight: 1.26,
    color: "#000000",
  },
  itemMetaLine: {
    marginTop: 1,
    fontSize: 7,
    fontWeight: 600,
    lineHeight: 1.26,
    color: "#000000",
  },
  grandBox: {
    marginTop: 4.5,
    paddingVertical: 5,
    borderTopWidth: 1.4,
    borderBottomWidth: 1.4,
    borderColor: "#000000",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  grandLabel: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 9.2,
    letterSpacing: 0.4,
    color: "#000000",
  },
  grandVal: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 11,
    color: "#000000",
  },
  dueBox: {
    marginTop: 4.5,
    paddingVertical: 4.5,
    paddingHorizontal: 6.5,
    borderWidth: 1.15,
    borderColor: "#000000",
    borderRadius: 2.5,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  dueLabel: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 7.4,
    textTransform: "uppercase",
    color: "#000000",
  },
  dueVal: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 700,
    fontSize: 9,
    color: "#000000",
  },
  payRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    paddingVertical: 2,
    gap: 6,
  },
  payRowLeft: {
    flex: 1,
  },
  payTitle: {
    fontSize: 7.4,
    fontWeight: 600,
    color: "#000000",
  },
  payMeta: {
    fontSize: 7,
    fontWeight: 600,
    color: "#000000",
  },
  payAmt: {
    fontSize: 7.6,
    fontWeight: 600,
    color: "#000000",
    textAlign: "right",
  },
  bankBox: {
    marginTop: 6,
    padding: 6.5,
    borderWidth: 1.15,
    borderColor: "#000000",
    borderRadius: 3,
    alignItems: "center",
  },
  bankNum: {
    marginTop: 2,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 11,
    letterSpacing: 0.5,
    color: "#000000",
  },
  bankMeta: {
    marginTop: 1.5,
    fontSize: 7,
    fontWeight: 600,
    textAlign: "center",
    color: "#000000",
  },
  footer: {
    alignItems: "center",
  },
  footerLine: {
    fontSize: 7.4,
    fontWeight: 600,
    color: "#000000",
    textAlign: "center",
  },
  footerSub: {
    marginTop: 2,
    fontSize: 7.2,
    fontWeight: 600,
    color: "#000000",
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

function formatLocalPhone(raw = "") {
  return formatDisplayPhone(raw);
}

/**
 * Single 80mm thermal POS Receipt / Invoice page (shared by single & batch documents).
 * Supports colorMode="mono" (thermal printer safe) and colorMode="color" (WhatsApp Share).
 */
function ThermalReceiptPage({
  order,
  docType = "receipt",
  logoSrc = "",
  logoMarkSrc = "",
  colorMode = "mono",
  heightBoost = 0,
  pageKey,
}) {
  const isColor = colorMode === "color";
  // Aligned strictly with A5 pdf-theme palette (Navy, Gold, Mist, Ivory, Slate Blue, Sage)
  const c = isColor
    ? {
        primary: "#0D1A3D",
        text: "#1D2433",
        muted: "#6E7787",
        rule: "#D2DBE8",
        mistBg: "#F3F5F9",
        mistBorder: "#C4D0E3",
        gold: "#B8913E",
        goldBorder: "#D9BE7F",
        ivoryBg: "#FBF8F2",
        green: "#2F7A55",
        greenBg: "#EFF7F2",
        greenBorder: "#B7DEC9",
        slateBlue: "#3C6E9E",
      }
    : {
        primary: "#000000",
        text: "#000000",
        muted: "#000000",
        rule: "#000000",
        mistBg: "#FFFFFF",
        mistBorder: "#000000",
        gold: "#000000",
        goldBorder: "#000000",
        ivoryBg: "#FFFFFF",
        green: "#000000",
        greenBg: "#FFFFFF",
        greenBorder: "#000000",
        slateBlue: "#000000",
      };
  const isInvoice = docType === "invoice";
  const ref = getOrderRef(order);
  const customer = order?.customer || {};
  const items = Array.isArray(order?.items) ? order.items : [];
  const { summaryLabel } = getOrderUnitSummary(order);
  const {
    paymentStatus,
    total,
    amountPaid,
    balanceDue,
    isPartPayment,
    confirmed: confirmedPayments,
    pending: pendingPayments,
    showHistoryTable,
  } = getOrderPaymentBreakdown(order);
  const issuedDate = formatPdfDate(order?.createdAt || order?.date);
  const deliveryLabel =
    DELIVERY_TEXT[String(order?.deliveryMethod || "dispatch").toLowerCase()] ||
    "Lagos dispatch rider";
  const subtotal = Number(order?.subtotal ?? 0);
  const discount = Number(order?.discount ?? 0);
  const deliveryFee = Number(order?.deliveryFee ?? 0);
  const pageHeight = estimateThermalReceiptHeight(order, docType, isColor) + heightBoost;

  return (
      <Page key={pageKey} size={[THERMAL_80_W, pageHeight]} style={tr.page}>
        <View style={tr.sheetWrap} wrap={false}>
        {isColor ? (
          <View style={tr.accentBar}>
            <View style={tr.accentBarNavy} />
            <View style={tr.accentBarGold} />
          </View>
        ) : null}

        {/* Centered Masthead: HM Emblem -> HUMAIDDAN STORES -> Phone -> Small Doc Badge */}
        <View style={tr.header}>
          {logoMarkSrc ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop
            <Image src={logoMarkSrc} style={tr.emblem} />
          ) : logoSrc ? (
            // eslint-disable-next-line jsx-a11y/alt-text -- react-pdf Image has no alt prop
            <Image src={logoSrc} style={tr.logo} />
          ) : null}
          <Text style={[tr.brand, { color: c.primary }]}>HUMAIDDAN STORES</Text>
          <Text style={[tr.brandSub, { color: c.muted }]}>
            {formatLocalPhone(STORE_INFO.phone)}
          </Text>
          <Text
            style={[
              tr.docBadge,
              {
                borderColor: isColor ? (isInvoice ? c.mistBorder : c.greenBorder) : "#000000",
                color: isColor ? (isInvoice ? c.primary : c.green) : "#000000",
                backgroundColor: isColor ? (isInvoice ? c.mistBg : c.greenBg) : "#FFFFFF",
              },
            ]}
          >
            {isInvoice ? "INVOICE" : "RECEIPT"}
          </Text>
        </View>

        <View style={[tr.dashedRule, { borderTopColor: c.rule }]} />

        {/* Meta Rows */}
        <View style={tr.kvRow}>
          <Text style={tr.kvLabel}>Date</Text>
          <Text style={tr.kvVal}>{issuedDate || "-"}</Text>
        </View>
        <View style={tr.kvRow}>
          <Text style={tr.kvLabel}>Payment</Text>
          <Text style={tr.kvVal}>{sentenceCase(paymentStatus)}</Text>
        </View>
        <View style={tr.kvRow}>
          <Text style={tr.kvLabel}>Delivery</Text>
          <Text style={tr.kvVal}>{deliveryLabel}</Text>
        </View>

        <View style={[tr.dashedRule, { borderTopColor: c.rule }]} />

        {/* Customer (compact 2-col: name + phone left, location right) */}
        <Text style={tr.sectionLabel}>Customer</Text>
        <View style={tr.customerGrid}>
          <View style={tr.customerLeft}>
            <Text style={[tr.partyName, { color: c.primary }]}>
              {customer.name || "Customer"}
            </Text>
            {customer.phone ? (
              <Text style={[tr.partyLine, { color: c.muted }]}>
                {formatDisplayPhone(customer.phone)}
              </Text>
            ) : null}
          </View>
          {getDeliverySummaryLines(order).length > 0 ? (
            <View style={tr.customerRight}>
              {getDeliverySummaryLines(order).map((line) => (
                <Text key={line} style={[tr.partyLineRight, { color: c.text }]}>
                  {line}
                </Text>
              ))}
            </View>
          ) : null}
        </View>

        <View style={[tr.customerToItemsRule, { borderTopColor: c.rule }]} />

        {/* Items (separate sibling hairline dividers so nothing ever overlaps text) */}
        <View style={tr.kvRow}>
          <Text style={tr.sectionLabel}>Items ({items.length})</Text>
          <Text style={[tr.kvLabel, { fontWeight: 600 }]}>{summaryLabel}</Text>
        </View>
        {items.map((item, idx) => {
          const qty = Number(item.quantity || item.qty || 1);
          const unitPrice = Number(item.unitPrice || 0);
          const lineTotal = Number(item.lineTotal ?? unitPrice * qty);
          const details = itemCompactDetails(item);
          return (
            <View key={`${item.productId || item.sku || "item"}-${idx}`} wrap={false}>
              {idx > 0 ? (
                <View
                  style={[
                    tr.itemDivider,
                    { borderTopColor: isColor ? c.rule : "#000000" },
                  ]}
                />
              ) : null}
              <View style={tr.itemBlock}>
                <View style={tr.itemTop}>
                  <Text style={[tr.itemName, { color: c.primary }]}>
                    {item.name || "Product item"}
                  </Text>
                  <Text style={[tr.itemAmt, { color: c.primary }]}>
                    {formatPdfMoney(lineTotal)}
                  </Text>
                </View>
                <Text style={[tr.itemSubLine, { color: c.text }]}>
                  {formatCompactQty(item)} x {formatPdfMoney(unitPrice)}
                </Text>
                {details ? (
                  <Text style={[tr.itemMetaLine, { color: c.muted }]}>{details}</Text>
                ) : null}
              </View>
            </View>
          );
        })}

        <View style={[tr.dashedRule, { borderTopColor: c.rule }]} />

        {/* Totals */}
        <View style={tr.kvRow}>
          <Text style={tr.kvLabel}>Subtotal</Text>
          <Text style={tr.kvVal}>{formatPdfMoney(subtotal || total)}</Text>
        </View>
        <View style={tr.kvRow}>
          <Text style={tr.kvLabel}>Delivery</Text>
          <Text style={tr.kvVal}>
            {deliveryFee > 0
              ? formatPdfMoney(deliveryFee)
              : order?.deliveryMethod === "pickup"
                ? "Free"
                : formatPdfMoney(0)}
          </Text>
        </View>
        {discount > 0 ? (
          <View style={tr.kvRow}>
            <Text style={tr.kvLabel}>
              {order?.promoCode ? `Discount (${order.promoCode})` : "Discount"}
            </Text>
            <Text style={tr.kvVal}>-{formatPdfMoney(discount)}</Text>
          </View>
        ) : null}

        <View
          style={[
            tr.grandBox,
            {
              borderColor: c.primary,
              backgroundColor: c.mistBg,
              paddingHorizontal: isColor ? 6 : 0,
            },
          ]}
        >
          <Text style={[tr.grandLabel, { color: c.primary }]}>TOTAL</Text>
          <Text style={[tr.grandVal, { color: c.primary }]}>{formatPdfMoney(total)}</Text>
        </View>

        {amountPaid > 0 && balanceDue > 0 ? (
          <View style={[tr.kvRow, { marginTop: 3 }]}>
            <Text style={[tr.kvLabel, { color: c.muted }]}>Paid to date</Text>
            <Text style={[tr.kvVal, { color: c.green }]}>-{formatPdfMoney(amountPaid)}</Text>
          </View>
        ) : null}

        {balanceDue > 0 ? (
          <View
            style={[
              tr.dueBox,
              { backgroundColor: c.mistBg, borderColor: c.mistBorder },
            ]}
          >
            <Text style={[tr.dueLabel, { color: c.primary }]}>Balance due</Text>
            <Text style={[tr.dueVal, { color: c.primary }]}>{formatPdfMoney(balanceDue)}</Text>
          </View>
        ) : (
          <View
            style={[
              tr.dueBox,
              { backgroundColor: c.greenBg, borderColor: c.greenBorder },
            ]}
          >
            <Text style={[tr.dueLabel, { color: c.green }]}>Paid in full</Text>
            <Text style={[tr.dueVal, { color: c.green }]}>{formatPdfMoney(amountPaid || total)}</Text>
          </View>
        )}

        {/* Payments Made (Part Payments / Multiple Instalments) */}
        {showHistoryTable ? (
          <>
            <View style={[tr.dashedRule, { borderTopColor: c.rule }]} />
            <Text style={[tr.sectionLabel, { color: c.primary }]}>
              Payments made ({confirmedPayments.length})
            </Text>
            {confirmedPayments.map((pay, pIdx) => (
              <View key={pay.id} wrap={false}>
                {pIdx > 0 ? (
                  <View
                    style={[
                      tr.itemDivider,
                      { borderTopColor: isColor ? c.rule : "#000000" },
                    ]}
                  />
                ) : null}
                <View style={tr.payRow}>
                  <View style={tr.payRowLeft}>
                    <Text style={[tr.payTitle, { color: c.primary }]}>
                      {pay.label} ({formatPdfDate(pay.date) || "-"})
                    </Text>
                    <Text style={[tr.payMeta, { color: c.muted }]}>
                      {uniqueJoin([pay.method, pay.reference ? `Ref: ${pay.reference}` : ""], " · ")}
                    </Text>
                  </View>
                  <Text style={[tr.payAmt, { color: c.green }]}>{formatPdfMoney(pay.amount)}</Text>
                </View>
              </View>
            ))}
            {pendingPayments.map((pay) => (
              <View key={pay.id} wrap={false}>
                <View
                  style={[
                    tr.itemDivider,
                    { borderTopColor: isColor ? c.rule : "#000000" },
                  ]}
                />
                <View style={tr.payRow}>
                  <View style={tr.payRowLeft}>
                    <Text style={[tr.payTitle, { color: c.slateBlue }]}>Pending: {pay.label}</Text>
                    <Text style={[tr.payMeta, { color: c.muted }]}>Awaiting confirmation</Text>
                  </View>
                  <Text style={[tr.payAmt, { color: c.slateBlue }]}>{formatPdfMoney(pay.amount)}</Text>
                </View>
              </View>
            ))}
          </>
        ) : null}

        {/* Bank Details for Unpaid / Part-Paid Invoices (A5 Ivory & Gold) */}
        {isInvoice && balanceDue > 0 ? (
          <View
            style={[
              tr.bankBox,
              {
                borderColor: c.goldBorder,
                backgroundColor: c.ivoryBg,
              },
            ]}
          >
            <Text style={[tr.sectionLabel, { color: c.primary }]}>
              {isPartPayment ? `Pay balance: ${formatPdfMoney(balanceDue)}` : "Bank transfer"}
            </Text>
            <Text style={[tr.bankNum, { color: c.primary }]}>
              {STORE_INFO.bankAccount.accountNumber}
            </Text>
            <Text style={[tr.bankMeta, { color: c.muted }]}>
              {STORE_INFO.bankAccount.bankName} · {STORE_INFO.bankAccount.accountName}
            </Text>
          </View>
        ) : null}

        <View style={[tr.dashedRule, { borderTopColor: c.rule }]} />

        <View style={tr.footer}>
          <Text style={[tr.footerLine, { color: c.primary }]}>Thank you for shopping with us!</Text>
          <Text style={[tr.footerSub, { color: c.muted }]}>
            WhatsApp {formatLocalPhone(STORE_INFO.phone)}
          </Text>
          <Text style={[tr.footerOrderRef, { color: c.muted }]}>Order #{ref}</Text>
          <Text style={[tr.footerWebsite, { color: c.muted }]}>www.humaiddanstore.com</Text>
        </View>

        {!isColor ? (
          <View style={tr.tearRow}>
            <Text style={tr.tearText}>Tear / cut here</Text>
          </View>
        ) : null}
        </View>
      </Page>
  );
}

/**
 * Single-order 80mm thermal POS Receipt / Invoice PDF.
 */
export function OrderReceiptThermal80Document({
  order,
  docType = "receipt",
  logoSrc = "",
  logoMarkSrc = "",
  colorMode = "mono",
  heightBoost = 0,
}) {
  const isInvoice = docType === "invoice";
  const ref = getOrderRef(order);
  return (
    <Document
      title={`Humaiddan Stores 80mm ${isInvoice ? "Invoice" : "Receipt"} ${ref}`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      <ThermalReceiptPage
        order={order}
        docType={docType}
        logoSrc={logoSrc}
        logoMarkSrc={logoMarkSrc}
        colorMode={colorMode}
        heightBoost={heightBoost}
        pageKey={`trcpt-${ref}`}
      />
    </Document>
  );
}

/**
 * Multi-order 80mm thermal POS Receipts / Invoices PDF (one auto-height page per order).
 */
export function OrderReceiptThermal80BatchDocument({
  orders = [],
  docType = "receipt",
  logoSrc = "",
  logoMarkSrc = "",
  colorMode = "mono",
  heightBoost = 0,
}) {
  const isInvoice = docType === "invoice";
  return (
    <Document
      title={`Humaiddan Stores 80mm ${isInvoice ? "Invoices" : "Receipts"} (${orders.length})`}
      author={STORE_INFO.name}
      creator={STORE_INFO.name}
    >
      {orders.map((order, idx) => (
        <ThermalReceiptPage
          key={`bt-rcpt-${getOrderRef(order)}-${idx}`}
          order={order}
          docType={docType}
          logoSrc={logoSrc}
          logoMarkSrc={logoMarkSrc}
          colorMode={colorMode}
          heightBoost={heightBoost}
          pageKey={`bt-rcpt-${getOrderRef(order)}-${idx}`}
        />
      ))}
    </Document>
  );
}
