"use client";

import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";

function formatPdfMoney(value) {
  const num = Math.round(Number(value) || 0);
  return `NGN ${num.toLocaleString("en-NG")}`;
}

function formatPdfDate(dateStr) {
  if (!dateStr) return "-";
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
  park: "Interstate Park Waybill (Tuesdays & Fridays)",
};

const SOURCE_LABELS = {
  web: "Website",
  whatsapp: "WhatsApp",
  walkin: "Walk-in",
  phone: "Phone Call",
  custom: "Custom",
  admin: "Manual Admin",
};

function getPaymentBadgeColors(status = "") {
  const key = String(status).toLowerCase();
  if (key === "paid") return { bg: "#ECFDF5", text: "#047857", border: "#A7F3D0" };
  if (key === "part payment") return { bg: "#EEF2FF", text: "#4338CA", border: "#C7D2FE" };
  if (key === "verified") return { bg: "#F0F9FF", text: "#0369A1", border: "#BAE6FD" };
  if (key === "rejected" || key === "refunded") {
    return { bg: "#FFF1F2", text: "#BE123C", border: "#FECDD3" };
  }
  return { bg: "#FEF8EA", text: "#8E6514", border: "#E9D5A1" };
}

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#111827",
    backgroundColor: "#FFFFFF",
    paddingBottom: 52,
  },
  topBar: {
    height: 6,
    backgroundColor: "#0D1A3D",
  },
  goldHairline: {
    height: 2,
    backgroundColor: "#C9A24B",
  },
  header: {
    paddingHorizontal: 32,
    paddingTop: 22,
    paddingBottom: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: "#E9E4DA",
  },
  brandCol: {
    maxWidth: 290,
  },
  logo: {
    width: 132,
    height: 62,
    objectFit: "contain",
    marginBottom: 8,
  },
  brandTitleFallback: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  brandMeta: {
    fontSize: 7.8,
    color: "#4B5563",
    lineHeight: 1.45,
  },
  docBadgeWrap: {
    alignItems: "flex-end",
    paddingTop: 2,
  },
  docTypeLabel: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#9A7A2E",
    letterSpacing: 1.8,
  },
  docRef: {
    marginTop: 5,
    fontSize: 16,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  docDate: {
    marginTop: 4,
    fontSize: 8,
    color: "#6B7280",
  },
  statusPill: {
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 0.6,
  },
  body: {
    paddingHorizontal: 32,
    paddingTop: 20,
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
    paddingRight: 8,
  },
  metaLabel: {
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    color: "#6B7280",
    letterSpacing: 0.8,
  },
  metaValue: {
    marginTop: 3,
    fontSize: 9.2,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  metaValueAccent: {
    marginTop: 3,
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  infoGrid: {
    flexDirection: "row",
    gap: 20,
    marginBottom: 20,
  },
  infoCol: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#ECE8DF",
    borderRadius: 6,
    padding: 12,
  },
  sectionEyebrow: {
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    color: "#9A7A2E",
    letterSpacing: 1.1,
    marginBottom: 6,
  },
  infoPrimary: {
    fontSize: 10.5,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
    marginBottom: 3,
  },
  infoText: {
    fontSize: 8.3,
    color: "#4B5563",
    lineHeight: 1.45,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#0D1A3D",
    paddingVertical: 8.5,
    paddingHorizontal: 12,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  th: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#FFFFFF",
    letterSpacing: 0.7,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EFECE4",
    alignItems: "center",
  },
  tableRowAlt: {
    backgroundColor: "#FAF9F6",
  },
  colProduct: { flex: 3.2, paddingRight: 8 },
  colBundles: { flex: 0.8, textAlign: "right" },
  colPieces: { flex: 0.8, textAlign: "right" },
  colUnit: { flex: 1.25, textAlign: "right" },
  colTotal: { flex: 1.35, textAlign: "right" },
  itemName: {
    fontSize: 8.8,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  itemMeta: {
    marginTop: 2,
    fontSize: 7.3,
    color: "#6B7280",
  },
  cellText: {
    fontSize: 8.3,
    color: "#374151",
  },
  cellBold: {
    fontSize: 8.6,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  bottomGrid: {
    marginTop: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 18,
    alignItems: "flex-start",
  },
  paymentCard: {
    flex: 1.15,
    backgroundColor: "#FAF8F4",
    borderWidth: 1,
    borderColor: "#E9E4DA",
    borderRadius: 6,
    padding: 12,
  },
  paymentText: {
    fontSize: 8.1,
    color: "#374151",
    lineHeight: 1.5,
  },
  paymentBold: {
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  totalsBox: {
    flex: 0.85,
    minWidth: 205,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E9E4DA",
    borderRadius: 6,
    padding: 12,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5.5,
  },
  totalLabel: {
    fontSize: 8.3,
    color: "#4B5563",
  },
  totalVal: {
    fontSize: 8.4,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  discountText: {
    fontSize: 8.3,
    color: "#047857",
    fontFamily: "Helvetica-Bold",
  },
  grandDivider: {
    height: 1.5,
    backgroundColor: "#C9A24B",
    marginVertical: 7,
  },
  grandLabel: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  grandVal: {
    fontSize: 12.5,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  balanceRow: {
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: "#EFECE4",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 32,
    right: 32,
    borderTopWidth: 1,
    borderTopColor: "#E9E4DA",
    paddingTop: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerText: {
    fontSize: 7.2,
    color: "#6B7280",
  },
  footerBold: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
});

export function OrderReceiptDocument({ order, docType = "receipt", logoSrc = "" }) {
  const isInvoice = docType === "invoice";
  const ref = order?.orderRef || order?.id || order?._id || "ORDER";
  const issuedDate = formatPdfDate(order?.createdAt || order?.date);
  const paymentStatus = order?.paymentStatus || "Awaiting Verification";
  const orderStatus = order?.status || "Order Placed";
  const channelLabel =
    SOURCE_LABELS[String(order?.source || "web").toLowerCase()] || "Website";
  const deliveryLabel =
    DELIVERY_TEXT[order?.deliveryMethod] || order?.deliveryMethod || "Standard delivery";
  const items = Array.isArray(order?.items) ? order.items : [];
  const addr = order?.shippingAddress || {};
  const badgeColors = getPaymentBadgeColors(paymentStatus);

  const subtotal = Number(order?.subtotal ?? 0);
  const discount = Number(order?.discount ?? 0);
  const total = Number(order?.total ?? 0);
  const deliveryFee =
    Number.isFinite(Number(order?.deliveryFee)) && Number(order?.deliveryFee) > 0
      ? Number(order.deliveryFee)
      : Math.max(0, total - Math.max(0, subtotal - discount));
  const amountPaid =
    paymentStatus === "Paid" ? total : Math.max(0, Number(order?.amountPaid) || 0);
  const balanceDue =
    paymentStatus === "Paid"
      ? 0
      : order?.balanceDue !== null && order?.balanceDue !== undefined
        ? Math.max(0, Number(order.balanceDue))
        : Math.max(0, total - amountPaid);

  const totalBundles =
    Number(order?.totalBundles) ||
    items.reduce((sum, i) => sum + (Number(i.quantity || i.qty) || 1), 0);
  const totalPieces =
    Number(order?.totalPieces) ||
    items.reduce(
      (sum, i) => sum + (Number(i.totalPieces) || (Number(i.quantity || i.qty) || 1) * (Number(i.bundleSize) || 10)),
      0
    );

  return (
    <Document
      title={`Humaiddan Stores ${isInvoice ? "Invoice" : "Receipt"} ${ref}`}
      author="Humaiddan Stores"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.topBar} />
        <View style={styles.goldHairline} />

        {/* Editorial Light Header with Real Brand Logo */}
        <View style={styles.header}>
          <View style={styles.brandCol}>
            {logoSrc ? (
              <Image src={logoSrc} style={styles.logo} />
            ) : (
              <Text style={styles.brandTitleFallback}>HUMAIDDAN STORES</Text>
            )}
            <Text style={styles.brandMeta}>
              No 89, Transformer Agbelekale, Ekoro road, Abulegba, Lagos, Nigeria
            </Text>
            <Text style={styles.brandMeta}>
              {STORE_INFO.phone}  |  {STORE_INFO.email}
            </Text>
          </View>

          <View style={styles.docBadgeWrap}>
            <Text style={styles.docTypeLabel}>
              {isInvoice ? "ORDER INVOICE" : "OFFICIAL RECEIPT"}
            </Text>
            <Text style={styles.docRef}>{String(ref)}</Text>
            <Text style={styles.docDate}>Issued {issuedDate}</Text>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: badgeColors.bg,
                  borderColor: badgeColors.border,
                },
              ]}
            >
              <Text style={[styles.statusPillText, { color: badgeColors.text }]}>
                {String(paymentStatus).toUpperCase()}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.body}>
          {/* Order Meta Strip */}
          <View style={styles.metaBox}>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>ORDER CHANNEL</Text>
              <Text style={styles.metaValue}>{channelLabel}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>FULFILLMENT</Text>
              <Text style={styles.metaValue}>{orderStatus}</Text>
            </View>
            <View style={styles.metaCol}>
              <Text style={styles.metaLabel}>TOTAL ITEMS</Text>
              <Text style={styles.metaValue}>
                {totalBundles} {totalBundles === 1 ? "bdl" : "bdls"} ({totalPieces} pcs)
              </Text>
            </View>
            <View style={[styles.metaCol, { paddingRight: 0 }]}>
              <Text style={styles.metaLabel}>
                {balanceDue > 0 && isInvoice ? "BALANCE DUE" : "ORDER TOTAL"}
              </Text>
              <Text style={styles.metaValueAccent}>
                {formatPdfMoney(balanceDue > 0 && isInvoice ? balanceDue : total)}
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
              {order?.customer?.phone ? (
                <Text style={styles.infoText}>{order.customer.phone}</Text>
              ) : null}
              {order?.customer?.email ? (
                <Text style={styles.infoText}>{order.customer.email}</Text>
              ) : null}
            </View>

            <View style={styles.infoCol}>
              <Text style={styles.sectionEyebrow}>DELIVERY DETAILS</Text>
              <Text style={styles.infoPrimary}>{deliveryLabel}</Text>
              {order?.deliveryMethod === "pickup" ? (
                <Text style={styles.infoText}>
                  Collect at {STORE_INFO.address} (Mon-Fri, 9 AM-6 PM)
                </Text>
              ) : order?.deliveryMethod === "park" ? (
                <Text style={styles.infoText}>
                  {[
                    addr.preferredPark ? `Park: ${addr.preferredPark}` : "",
                    [addr.city, addr.state]
                      .filter((v, i, arr) => v && arr.indexOf(v) === i)
                      .join(", "),
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Interstate park delivery (Tuesdays & Fridays)"}
                </Text>
              ) : (
                <Text style={styles.infoText}>
                  {[addr.street, addr.city, addr.state]
                    .filter((v, i, arr) => v && arr.indexOf(v) === i)
                    .join(", ") || "Address confirmed at dispatch"}
                </Text>
              )}
              {addr.notes ? <Text style={styles.infoText}>{addr.notes}</Text> : null}
            </View>
          </View>

          {/* Items Table */}
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.colProduct]}>PRODUCT</Text>
            <Text style={[styles.th, styles.colBundles]}>BUNDLES</Text>
            <Text style={[styles.th, styles.colPieces]}>PIECES</Text>
            <Text style={[styles.th, styles.colUnit]}>UNIT PRICE</Text>
            <Text style={[styles.th, styles.colTotal]}>LINE TOTAL</Text>
          </View>

          {items.map((item, idx) => {
            const qty = Number(item.quantity || item.qty || 1);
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
                  <Text style={styles.itemMeta}>
                    {[item.sku ? `SKU: ${item.sku}` : "", `${bundleSize} pcs / bundle`]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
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

          {/* Payment Info + Totals Breakdown */}
          <View style={styles.bottomGrid} wrap={false}>
            <View style={styles.paymentCard}>
              <Text style={styles.sectionEyebrow}>PAYMENT INFORMATION</Text>
              <Text style={styles.paymentText}>
                Method:{" "}
                <Text style={styles.paymentBold}>
                  {order?.paymentMethod || "Bank Transfer"}
                </Text>
              </Text>
              <Text style={[styles.paymentText, { marginTop: 3 }]}>
                {STORE_INFO.bankAccount.bankName} · {STORE_INFO.bankAccount.accountNumber}
              </Text>
              <Text style={styles.paymentText}>{STORE_INFO.bankAccount.accountName}</Text>
              {order?.transferReference ? (
                <Text style={[styles.paymentText, { marginTop: 5 }]}>
                  Reference:{" "}
                  <Text style={styles.paymentBold}>{order.transferReference}</Text>
                </Text>
              ) : null}
              {isInvoice && balanceDue > 0 ? (
                <Text style={[styles.paymentText, { marginTop: 6, color: "#6B7280" }]}>
                  Please use order ref {String(ref)} or your full name as your transfer description.
                </Text>
              ) : null}
            </View>

            <View style={styles.totalsBox}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Subtotal</Text>
                <Text style={styles.totalVal}>{formatPdfMoney(subtotal || total)}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Delivery</Text>
                <Text style={styles.totalVal}>
                  {deliveryFee > 0
                    ? formatPdfMoney(deliveryFee)
                    : order?.deliveryMethod === "pickup"
                      ? "Free (Pickup)"
                      : "Confirmed separately"}
                </Text>
              </View>
              {discount > 0 ? (
                <View style={styles.totalRow}>
                  <Text style={styles.discountText}>
                    {order?.promoCode ? `Discount (${order.promoCode})` : "Discount"}
                  </Text>
                  <Text style={styles.discountText}>-{formatPdfMoney(discount)}</Text>
                </View>
              ) : null}
              <View style={styles.grandDivider} />
              <View style={styles.totalRow}>
                <Text style={styles.grandLabel}>TOTAL</Text>
                <Text style={styles.grandVal}>{formatPdfMoney(total)}</Text>
              </View>
              {amountPaid > 0 && balanceDue > 0 ? (
                <>
                  <View style={styles.balanceRow}>
                    <Text style={[styles.totalLabel, { color: "#047857" }]}>
                      Amount paid
                    </Text>
                    <Text style={[styles.totalVal, { color: "#047857" }]}>
                      {formatPdfMoney(amountPaid)}
                    </Text>
                  </View>
                  <View style={[styles.totalRow, { marginBottom: 0 }]}>
                    <Text style={[styles.totalLabel, { color: "#4338CA", fontFamily: "Helvetica-Bold" }]}>
                      Balance due
                    </Text>
                    <Text style={[styles.totalVal, { color: "#4338CA" }]}>
                      {formatPdfMoney(balanceDue)}
                    </Text>
                  </View>
                </>
              ) : null}
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            Thank you for shopping with Humaiddan Stores. Goods sold in good condition are final sale.
          </Text>
          <Text style={styles.footerBold}>
            {STORE_INFO.website || "humaiddanstore.com"}  ·  {STORE_INFO.phone}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
