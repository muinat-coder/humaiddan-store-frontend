"use client";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";
import {
  INK,
  PDF_FONT_DISPLAY,
  PdfFact,
  PdfFooter,
  PdfMasthead,
  PdfRunningHeader,
  base,
  formatPdfDate,
  formatPdfMoney,
  getOrderPayment,
  getOrderQuantities,
  getOrderRef,
  itemDetails,
  paymentTone,
  sentenceCase,
  uniqueJoin,
} from "@/components/shared/pdf-theme";

const DELIVERY_TEXT = {
  pickup: "Shop pickup, Abulegba",
  dispatch: "Lagos dispatch rider",
  park: "Interstate park waybill",
};

const SOURCE_LABELS = {
  web: "Website",
  whatsapp: "WhatsApp",
  walkin: "Walk-in",
  phone: "Phone call",
  custom: "Custom",
  admin: "Manual admin",
};

const s = StyleSheet.create({
  parties: {
    marginTop: 10,
    flexDirection: "row",
  },
  partyGap: {
    width: 12,
  },
  tableTitle: {
    marginTop: 12,
    marginBottom: 8,
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 10,
    color: INK.navy,
  },
  colItem: { flex: 1, paddingRight: 12 },
  colBundles: { width: 48, textAlign: "right" },
  colPieces: { width: 44, textAlign: "right" },
  colUnit: { width: 80, textAlign: "right" },
  colTotal: { width: 80, textAlign: "right" },
  summary: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "flex-start",
  },
  payPanel: {
    flex: 1,
    marginRight: 24,
    backgroundColor: INK.ivory,
    borderWidth: 0.75,
    borderColor: INK.hairline,
    borderRadius: 8,
    padding: 14,
  },
  payGrid: {
    flexDirection: "row",
    marginTop: 2,
  },
  payCol: {
    flex: 1,
    paddingRight: 10,
  },
  accountNumber: {
    fontSize: 13,
    fontWeight: 600,
    color: INK.navy,
    letterSpacing: 0.6,
  },
  payNote: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 0.5,
    borderTopColor: INK.hairlineStrong,
    fontSize: 8,
    color: INK.secondary,
    lineHeight: 1.5,
  },
  totals: {
    width: 216,
    paddingTop: 4,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 3,
  },
  totalLabel: {
    fontSize: 8.5,
    color: INK.secondary,
  },
  totalValue: {
    fontSize: 9,
    fontWeight: 500,
    color: INK.text,
  },
  grandRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 0.75,
    borderTopColor: INK.navy,
  },
  grandLabel: {
    fontSize: 9.5,
    fontWeight: 600,
    color: INK.navy,
  },
  grandValue: {
    fontSize: 11,
    fontWeight: 600,
    color: INK.navy,
  },
  amountCard: {
    marginTop: 12,
    backgroundColor: INK.navy,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  amountLabel: {
    fontSize: 8,
    color: INK.goldSoft,
  },
  amountValue: {
    marginTop: 6,
    fontSize: 20,
    lineHeight: 1.15,
    fontWeight: 600,
    color: "#FFFFFF",
  },
  amountSub: {
    marginTop: 6,
    fontSize: 7.5,
    color: "#AEB6C8",
  },
  closing: {
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: INK.mist,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  closingMark: {
    width: 3,
    alignSelf: "stretch",
    backgroundColor: INK.gold,
    borderRadius: 1.5,
    marginRight: 14,
  },
  thanks: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 11,
    color: INK.navy,
  },
  thanksSub: {
    marginTop: 2,
    fontSize: 8,
    color: INK.secondary,
  },
});

function deliveryLines(order) {
  const method = order?.deliveryMethod;
  const addr = order?.shippingAddress || {};
  if (method === "pickup") {
    return [STORE_INFO.address, "Monday to Friday, 9 AM to 6 PM"];
  }
  if (method === "park") {
    const lines = [
      addr.preferredPark ? `Park: ${addr.preferredPark}` : "",
      uniqueJoin([addr.city, addr.state]),
      "Leaves Lagos on Tuesdays and Fridays",
    ].filter(Boolean);
    return lines;
  }
  const line = uniqueJoin([addr.street, addr.city, addr.state]);
  return [line || "Address confirmed at dispatch"];
}

export function OrderReceiptDocument({ order, docType = "receipt", logoSrc = "" }) {
  const isInvoice = docType === "invoice";
  const ref = getOrderRef(order);
  const issuedDate = formatPdfDate(order?.createdAt || order?.date) || "Not dated";
  const paidDate = formatPdfDate(order?.paidAt);
  const orderStatus = sentenceCase(order?.status || "Order placed");
  const channelLabel =
    SOURCE_LABELS[String(order?.source || "web").toLowerCase()] || "Website";
  const deliveryLabel =
    DELIVERY_TEXT[order?.deliveryMethod] || sentenceCase(order?.deliveryMethod) || "Standard delivery";
  const addr = order?.shippingAddress || {};
  const customer = order?.customer || {};
  const { items, totalBundles, totalPieces } = getOrderQuantities(order);
  const { paymentStatus, total, amountPaid, balanceDue } = getOrderPayment(order);
  const tone = paymentTone(paymentStatus);

  const subtotal = Number(order?.subtotal ?? 0);
  const discount = Number(order?.discount ?? 0);
  const deliveryFee =
    Number.isFinite(Number(order?.deliveryFee)) && Number(order?.deliveryFee) > 0
      ? Number(order.deliveryFee)
      : Math.max(0, total - Math.max(0, subtotal - discount));

  let amountCard;
  if (isInvoice) {
    amountCard =
      balanceDue > 0
        ? {
            label: amountPaid > 0 ? "Balance due" : "Amount due",
            value: balanceDue,
            sub: `Pay to ${STORE_INFO.bankAccount.bankName} · ${STORE_INFO.bankAccount.accountNumber}`,
          }
        : {
            label: "Paid in full",
            value: total,
            sub: paidDate ? `Settled on ${paidDate}` : "No further payment needed",
          };
  } else {
    const received = amountPaid > 0 ? amountPaid : total;
    amountCard = {
      label: amountPaid > 0 ? "Amount received" : "Order total",
      value: received,
      sub:
        balanceDue > 0
          ? `${formatPdfMoney(balanceDue)} balance outstanding`
          : paidDate
            ? `Received on ${paidDate}`
            : "Payment confirmed",
    };
  }

  const subline = isInvoice
    ? `Issued ${issuedDate}`
    : paidDate
      ? `Paid ${paidDate}`
      : `Issued ${issuedDate}`;

  return (
    <Document
      title={`Humaiddan Stores ${isInvoice ? "Invoice" : "Receipt"} ${ref}`}
      author="Humaiddan Stores"
      creator="Humaiddan Stores"
    >
      <Page size="A4" style={base.page}>
        <PdfRunningHeader text={`${isInvoice ? "Invoice" : "Receipt"} ${ref}`} />
        <PdfMasthead
          logoSrc={logoSrc}
          title={isInvoice ? "Invoice" : "Receipt"}
          reference={ref}
          subline={subline}
        />

        <View style={base.factsRow}>
          <PdfFact first label="Order date" value={issuedDate} />
          <PdfFact label="Payment" value={sentenceCase(paymentStatus)} tone={tone} />
          <PdfFact label="Fulfilment" value={orderStatus} />
          <PdfFact label="Channel" value={channelLabel} />
        </View>

        <View style={s.parties}>
          <View style={[base.card, { backgroundColor: INK.ivory }]}>
            <Text style={base.label}>Billed to</Text>
            <Text style={base.partyName}>{customer.name || "Customer"}</Text>
            {customer.businessName ? (
              <Text style={base.partyLine}>{customer.businessName}</Text>
            ) : null}
            {customer.phone ? <Text style={base.partyLine}>{customer.phone}</Text> : null}
            {customer.email ? <Text style={base.partyLine}>{customer.email}</Text> : null}
          </View>
          <View style={s.partyGap} />
          <View style={[base.card, { backgroundColor: INK.ivory }]}>
            <Text style={base.label}>Delivery</Text>
            <Text style={base.partyName}>{deliveryLabel}</Text>
            {deliveryLines(order).map((line) => (
              <Text key={line} style={base.partyLine}>
                {line}
              </Text>
            ))}
            {addr.notes ? (
              <Text style={[base.partyLine, { color: INK.muted, marginTop: 2 }]}>
                Note: {addr.notes}
              </Text>
            ) : null}
          </View>
        </View>

        <Text style={s.tableTitle}>Order items</Text>
        <View>
          <View style={base.tableHead}>
            <Text style={[base.th, s.colItem]}>Item</Text>
            <Text style={[base.th, s.colBundles]}>Bundles</Text>
            <Text style={[base.th, s.colPieces]}>Pieces</Text>
            <Text style={[base.th, s.colUnit]}>Price / bundle</Text>
            <Text style={[base.th, s.colTotal]}>Amount</Text>
          </View>

          {items.map((item, idx) => {
            const qty = Number(item.quantity || item.qty || 1);
            const bundleSize = Number(item.bundleSize || 10);
            const pcs = Number(item.totalPieces || qty * bundleSize);
            const unitPrice = Number(item.unitPrice || 0);
            const lineTotal = Number(item.lineTotal ?? unitPrice * qty);
            return (
              <View
                key={`${item.productId || item.sku || "item"}-${idx}`}
                style={[base.tableRow, idx % 2 === 1 && base.tableRowStriped]}
                wrap={false}
                minPresenceAhead={idx === items.length - 1 ? 40 : 0}
              >
                <View style={s.colItem}>
                  <Text style={base.itemName}>{item.name || "Product item"}</Text>
                  <Text style={base.itemMeta}>{itemDetails(item)}</Text>
                </View>
                <Text style={[base.cell, s.colBundles]}>{qty}</Text>
                <Text style={[base.cell, s.colPieces]}>{pcs}</Text>
                <Text style={[base.cell, s.colUnit]}>{formatPdfMoney(unitPrice)}</Text>
                <Text style={[base.cellStrong, s.colTotal]}>{formatPdfMoney(lineTotal)}</Text>
              </View>
            );
          })}

          <View style={base.tableTotal} wrap={false}>
            <Text style={[base.cell, s.colItem, { color: INK.secondary }]}>
              Total, {items.length} {items.length === 1 ? "line" : "lines"}
            </Text>
            <Text style={[base.cell, s.colBundles, { color: INK.secondary }]}>{totalBundles}</Text>
            <Text style={[base.cell, s.colPieces, { color: INK.secondary }]}>{totalPieces}</Text>
            <Text style={s.colUnit} />
            <Text style={s.colTotal} />
          </View>
        </View>

        <View style={s.summary} wrap={false}>
          <View style={s.payPanel}>
            <Text style={base.sectionTitle}>
              {isInvoice ? "How to pay" : "Payment details"}
            </Text>
            {isInvoice ? (
              <>
                <Text style={base.label}>Account number</Text>
                <Text style={s.accountNumber}>{STORE_INFO.bankAccount.accountNumber}</Text>
                <View style={[s.payGrid, { marginTop: 10 }]}>
                  <View style={s.payCol}>
                    <Text style={base.label}>Bank</Text>
                    <Text style={base.value}>{STORE_INFO.bankAccount.bankName}</Text>
                  </View>
                  <View style={s.payCol}>
                    <Text style={base.label}>Account name</Text>
                    <Text style={base.value}>{STORE_INFO.bankAccount.accountName}</Text>
                  </View>
                </View>
                <Text style={s.payNote}>
                  {balanceDue > 0
                    ? `Use ${ref} or your full name as the transfer description, then share your receipt on WhatsApp at ${STORE_INFO.phone}.`
                    : "This invoice is settled. No further payment is needed."}
                  {order?.transferReference
                    ? `  Transfer reference on file: ${order.transferReference}.`
                    : ""}
                </Text>
              </>
            ) : (
              <>
                <View style={s.payGrid}>
                  <View style={s.payCol}>
                    <Text style={base.label}>Method</Text>
                    <Text style={base.value}>{order?.paymentMethod || "Bank transfer"}</Text>
                  </View>
                  <View style={s.payCol}>
                    <Text style={base.label}>Paid on</Text>
                    <Text style={base.value}>{paidDate || "On confirmation"}</Text>
                  </View>
                </View>
                <View style={[s.payGrid, { marginTop: 10 }]}>
                  <View style={s.payCol}>
                    <Text style={base.label}>Received into</Text>
                    <Text style={base.value}>{STORE_INFO.bankAccount.bankName}</Text>
                    <Text style={[base.partyLine, { marginTop: 1 }]}>
                      {STORE_INFO.bankAccount.accountNumber}
                    </Text>
                  </View>
                  <View style={s.payCol}>
                    <Text style={base.label}>Reference</Text>
                    <Text style={base.value}>{order?.transferReference || ref}</Text>
                  </View>
                </View>
                <Text style={s.payNote}>
                  This receipt confirms payment received by {STORE_INFO.name} for order {ref}.
                </Text>
              </>
            )}
          </View>

          <View style={s.totals}>
            <View style={s.totalRow}>
              <Text style={s.totalLabel}>Subtotal</Text>
              <Text style={s.totalValue}>{formatPdfMoney(subtotal || total)}</Text>
            </View>
            <View style={s.totalRow}>
              <Text style={s.totalLabel}>Delivery</Text>
              <Text style={s.totalValue}>
                {deliveryFee > 0
                  ? formatPdfMoney(deliveryFee)
                  : order?.deliveryMethod === "pickup"
                    ? "Free, pickup"
                    : "Confirmed separately"}
              </Text>
            </View>
            {discount > 0 ? (
              <View style={s.totalRow}>
                <Text style={s.totalLabel}>
                  {order?.promoCode ? `Discount (${order.promoCode})` : "Discount"}
                </Text>
                <Text style={[s.totalValue, { color: "#2F7A55" }]}>
                  −{formatPdfMoney(discount)}
                </Text>
              </View>
            ) : null}
            <View style={[s.grandRow, { backgroundColor: INK.mist, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 7, borderTopWidth: 1.5, borderTopColor: INK.gold }]}>
              <Text style={[s.grandLabel, { color: INK.navy, fontWeight: 600 }]}>Total</Text>
              <Text style={[s.grandValue, { color: INK.navy, fontWeight: 700 }]}>{formatPdfMoney(total)}</Text>
            </View>
            {amountPaid > 0 && balanceDue > 0 ? (
              <View style={[s.totalRow, { marginTop: 4 }]}>
                <Text style={s.totalLabel}>Amount paid</Text>
                <Text style={s.totalValue}>−{formatPdfMoney(amountPaid)}</Text>
              </View>
            ) : null}

            <View style={s.amountCard}>
              <Text style={s.amountLabel}>{amountCard.label}</Text>
              <Text style={s.amountValue}>{formatPdfMoney(amountCard.value)}</Text>
              <Text style={s.amountSub}>{amountCard.sub}</Text>
            </View>
          </View>
        </View>

        <View style={s.closing} wrap={false}>
          <View style={s.closingMark} />
          <View style={{ flex: 1 }}>
            <Text style={s.thanks}>Thank you for shopping with Humaiddan Stores</Text>
            <Text style={s.thanksSub}>
              Goods sold in good condition are final sale. Questions? Call or WhatsApp{" "}
              {STORE_INFO.phone}.
            </Text>
          </View>
        </View>

        <PdfFooter
          note={`${STORE_INFO.name}  ·  ${isInvoice ? "Invoice" : "Receipt"} ${ref}`}
        />
      </Page>
    </Document>
  );
}
