"use client";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";

function formatPdfMoney(value) {
  const num = Math.round(Number(value) || 0);
  return `NGN ${num.toLocaleString("en-NG")}`;
}

function formatPdfDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const DELIVERY_TEXT = {
  pickup: "Shop Pickup (Abulegba, Lagos)",
  dispatch: "Lagos Dispatch Rider",
  park: "Interstate Park Waybill (Tuesdays & Fridays only)",
};

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#111827",
    backgroundColor: "#FFFFFF",
    paddingBottom: 42,
  },
  header: {
    backgroundColor: "#0D1A3D",
    paddingHorizontal: 32,
    paddingTop: 26,
    paddingBottom: 22,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  accentBar: {
    height: 3,
    backgroundColor: "#C9A24B",
  },
  brandTitle: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  brandSub: {
    marginTop: 5,
    fontSize: 8,
    color: "#D6DEEE",
    lineHeight: 1.4,
    maxWidth: 280,
  },
  docBadgeWrap: {
    alignItems: "flex-end",
  },
  docTypeLabel: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#EAD08B",
    letterSpacing: 1.4,
  },
  docRef: {
    marginTop: 4,
    fontSize: 13,
    fontFamily: "Helvetica-Bold",
    color: "#FFFFFF",
  },
  docDate: {
    marginTop: 4,
    fontSize: 8,
    color: "#D6DEEE",
  },
  body: {
    paddingHorizontal: 32,
    paddingTop: 22,
  },
  metaBox: {
    flexDirection: "row",
    backgroundColor: "#FAF8F4",
    borderWidth: 1,
    borderColor: "#E9E4DA",
    borderRadius: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    marginBottom: 20,
  },
  metaCol: {
    flex: 1,
  },
  metaLabel: {
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    color: "#6B7280",
    letterSpacing: 0.8,
  },
  metaValue: {
    marginTop: 3,
    fontSize: 9.5,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  metaValueAccent: {
    marginTop: 3,
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#122A6B",
  },
  infoGrid: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 20,
  },
  infoCol: {
    flex: 1,
  },
  sectionEyebrow: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#9A7A2E",
    letterSpacing: 1,
    marginBottom: 5,
  },
  infoPrimary: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
    marginBottom: 3,
  },
  infoText: {
    fontSize: 8.5,
    color: "#4B5563",
    lineHeight: 1.45,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#0D1A3D",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  th: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 8.5,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EFECE4",
    alignItems: "center",
  },
  tableRowAlt: {
    backgroundColor: "#FAF8F4",
  },
  colProduct: { flex: 3.1, paddingRight: 8 },
  colBundles: { flex: 0.85, textAlign: "right" },
  colPieces: { flex: 0.8, textAlign: "right" },
  colUnit: { flex: 1.25, textAlign: "right" },
  colTotal: { flex: 1.35, textAlign: "right" },
  itemName: {
    fontSize: 8.8,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  itemMeta: {
    marginTop: 1.5,
    fontSize: 7.5,
    color: "#6B7280",
  },
  cellText: {
    fontSize: 8.3,
    color: "#374151",
  },
  cellBold: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  totalsWrap: {
    marginTop: 16,
    alignItems: "flex-end",
  },
  totalsBox: {
    width: 220,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  totalLabel: {
    fontSize: 8.5,
    color: "#4B5563",
  },
  totalVal: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  discountText: {
    fontSize: 8.5,
    color: "#047857",
    fontFamily: "Helvetica-Bold",
  },
  grandDivider: {
    height: 1.5,
    backgroundColor: "#C9A24B",
    marginVertical: 6,
  },
  grandLabel: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  grandVal: {
    fontSize: 12.5,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  paymentCard: {
    marginTop: 22,
    backgroundColor: "#FAF8F4",
    borderWidth: 1,
    borderColor: "#E9E4DA",
    borderRadius: 6,
    padding: 12,
  },
  paymentText: {
    fontSize: 8.3,
    color: "#374151",
    lineHeight: 1.45,
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 32,
    right: 32,
    borderTopWidth: 1,
    borderTopColor: "#E9E4DA",
    paddingTop: 8,
    alignItems: "center",
  },
  footerText: {
    fontSize: 7.5,
    color: "#6B7280",
    marginBottom: 2,
  },
});

export function OrderReceiptDocument({ order, docType = "receipt" }) {
  const isInvoice = docType === "invoice";
  const ref = order?.orderRef || order?.id || order?._id || "ORDER";
  const issuedDate = formatPdfDate(order?.createdAt || order?.date);
  const paymentStatus = order?.paymentStatus || "Awaiting Verification";
  const orderStatus = order?.status || "Pending";
  const deliveryLabel =
    DELIVERY_TEXT[order?.deliveryMethod] || order?.deliveryMethod || "Standard delivery";
  const items = Array.isArray(order?.items) ? order.items : [];
  const addr = order?.shippingAddress || {};

  return (
    <Document
      title={`Humaiddan Stores ${isInvoice ? "Invoice" : "Receipt"} ${ref}`}
      author="Humaiddan Stores"
    >
      <Page size="A4" style={styles.page}>
        {/* Header Band */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>HUMAIDDAN STORES</Text>
            <Text style={styles.brandSub}>
              No 89, Transformer Agbelekale, Ekoro road, Abulegba, Lagos State, Nigeria
            </Text>
            <Text style={styles.brandSub}>
              {STORE_INFO.phone}  |  {STORE_INFO.email}
            </Text>
          </View>
          <View style={styles.docBadgeWrap}>
            <Text style={styles.docTypeLabel}>
              {isInvoice ? "ORDER INVOICE" : "OFFICIAL RECEIPT"}
            </Text>
            <Text style={styles.docRef}>{String(ref)}</Text>
            <Text style={styles.docDate}>Issued: {issuedDate}</Text>
          </View>
        </View>
        <View style={styles.accentBar} />

        <View style={styles.body}>
          {/* Order Meta Strip */}
          <View style={styles.metaBox}>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>REFERENCE</Text>
              <Text style={styles.metaValue}>{String(ref)}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>ORDER STATUS</Text>
              <Text style={styles.metaValue}>{orderStatus}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>PAYMENT STATUS</Text>
              <Text style={styles.metaValue}>{paymentStatus}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>
                {isInvoice ? "AMOUNT DUE" : "TOTAL AMOUNT"}
              </Text>
              <Text style={styles.metaValueAccent}>
                {formatPdfMoney(order?.total || 0)}
              </Text>
            </View>
          </View>

          {/* Customer & Delivery Details */}
          <View style={styles.infoGrid}>
            <View style={styles.infoCol}>
              <Text style={styles.sectionEyebrow}>BILLED TO</Text>
              <Text style={styles.infoPrimary}>
                {order?.customer?.name || "Customer"}
              </Text>
              {order?.customer?.businessName ? (
                <Text style={styles.infoText}>{order.customer.businessName}</Text>
              ) : null}
              {order?.customer?.email ? (
                <Text style={styles.infoText}>{order.customer.email}</Text>
              ) : null}
              {order?.customer?.phone ? (
                <Text style={styles.infoText}>{order.customer.phone}</Text>
              ) : null}
            </View>

            <View style={styles.infoCol}>
              <Text style={styles.sectionEyebrow}>DELIVERY DETAILS</Text>
              <Text style={styles.infoPrimary}>{deliveryLabel}</Text>
              {order?.deliveryMethod === "pickup" ? (
                <Text style={styles.infoText}>
                  Collect at {STORE_INFO.address} (Mon–Fri, 9 AM–5 PM)
                </Text>
              ) : order?.deliveryMethod === "park" ? (
                <Text style={styles.infoText}>
                  {[
                    addr.preferredPark ? `Park: ${addr.preferredPark}` : "",
                    [addr.city, addr.state].filter(Boolean).join(", "),
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Interstate park delivery (Tuesdays & Fridays only)"}
                </Text>
              ) : (
                <Text style={styles.infoText}>
                  {[addr.street, addr.city, addr.state].filter(Boolean).join(", ") ||
                    "Address confirmed at dispatch"}
                </Text>
              )}
              {addr.notes ? <Text style={styles.infoText}>{addr.notes}</Text> : null}
            </View>
          </View>

          {/* Items Table */}
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.colProduct]}>PRODUCT</Text>
            <Text style={[styles.th, styles.colBundles]}>QTY</Text>
            <Text style={[styles.th, styles.colPieces]}>PIECES</Text>
            <Text style={[styles.th, styles.colUnit]}>UNIT PRICE</Text>
            <Text style={[styles.th, styles.colTotal]}>LINE TOTAL</Text>
          </View>

          {items.map((item, idx) => {
            const qty = Number(item.quantity || 1);
            const bundleSize = Number(item.bundleSize || 10);
            const pcs = Number(item.totalPieces || qty * bundleSize);
            const unitPrice = Number(item.unitPrice || 0);
            const lineTotal = Number(item.lineTotal ?? unitPrice * qty);
            return (
              <View
                key={`${item.productId || item.sku || idx}`}
                style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                wrap={false}
              >
                <View style={styles.colProduct}>
                  <Text style={styles.itemName}>{item.name || "Product Item"}</Text>
                  {item.sku ? <Text style={styles.itemMeta}>SKU: {item.sku}</Text> : null}
                </View>
                <Text style={[styles.cellText, styles.colBundles]}>{qty}</Text>
                <Text style={[styles.cellText, styles.colPieces]}>{pcs}</Text>
                <Text style={[styles.cellText, styles.colUnit]}>
                  {formatPdfMoney(unitPrice)}
                </Text>
                <Text style={[styles.cellBold, styles.colTotal]}>
                  {formatPdfMoney(lineTotal)}
                </Text>
              </View>
            );
          })}

          {/* Totals Block */}
          <View style={styles.totalsWrap} wrap={false}>
            <View style={styles.totalsBox}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Subtotal</Text>
                <Text style={styles.totalVal}>
                  {formatPdfMoney(order?.subtotal ?? order?.total ?? 0)}
                </Text>
              </View>
              {Number(order?.discount) > 0 ? (
                <View style={styles.totalRow}>
                  <Text style={styles.discountText}>
                    {order?.promoCode ? `Discount (${order.promoCode})` : "Discount"}
                  </Text>
                  <Text style={styles.discountText}>
                    -{formatPdfMoney(order.discount)}
                  </Text>
                </View>
              ) : null}
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Delivery</Text>
                <Text style={styles.totalVal}>
                  {order?.deliveryMethod === "pickup"
                    ? "Free (Pickup)"
                    : "Paid separately"}
                </Text>
              </View>
              <View style={styles.grandDivider} />
              <View style={styles.totalRow}>
                <Text style={styles.grandLabel}>
                  {isInvoice ? "TOTAL DUE" : "TOTAL"}
                </Text>
                <Text style={styles.grandVal}>
                  {formatPdfMoney(order?.total || 0)}
                </Text>
              </View>
            </View>
          </View>

          {/* Bank Transfer Info */}
          <View style={styles.paymentCard} wrap={false}>
            <Text style={styles.sectionEyebrow}>PAYMENT INFORMATION</Text>
            <Text style={styles.paymentText}>
              Bank Transfer · {STORE_INFO.bankAccount.bankName} ·{" "}
              {STORE_INFO.bankAccount.accountNumber} ·{" "}
              {STORE_INFO.bankAccount.accountName}
            </Text>
            {order?.transferReference ? (
              <Text style={styles.paymentText}>
                Transfer Reference: {order.transferReference}
              </Text>
            ) : null}
            {isInvoice ? (
              <Text style={[styles.paymentText, { marginTop: 4, color: "#6B7280" }]}>
                Please use your order reference ({String(ref)}) or full name as your transfer note.
              </Text>
            ) : null}
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            Thank you for shopping with Humaiddan Stores. Goods sold in good condition are final sale.
          </Text>
          <Text style={styles.footerText}>
            {STORE_INFO.website || "https://humaiddanstore.com"}  ·  {STORE_INFO.phone}  ·  {STORE_INFO.email}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
