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
    month: "short",
    year: "numeric",
  });
}

const DELIVERY_META = {
  pickup: { label: "SHOP PICKUP", subtitle: "Abulegba Warehouse Collection" },
  dispatch: { label: "DISPATCH RIDER", subtitle: "Doorstep Delivery" },
  park: { label: "PARK DELIVERY", subtitle: "Interstate Waybill (Tue & Fri)" },
};

const SOURCE_LABELS = {
  web: "Website",
  whatsapp: "WhatsApp",
  walkin: "Walk-in",
  phone: "Phone Call",
  custom: "Custom",
  admin: "Manual Admin",
};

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
  logo: {
    width: 132,
    height: 62,
    objectFit: "contain",
    marginBottom: 6,
  },
  brandTitleFallback: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
    marginBottom: 6,
  },
  brandSub: {
    fontSize: 7.8,
    color: "#4B5563",
    lineHeight: 1.4,
  },
  rightHeader: {
    alignItems: "flex-end",
  },
  docEyebrow: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#9A7A2E",
    letterSpacing: 1.8,
  },
  orderRefBig: {
    marginTop: 5,
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  dateLine: {
    marginTop: 4,
    fontSize: 8,
    color: "#6B7280",
  },
  methodBadge: {
    marginTop: 8,
    backgroundColor: "#0D1A3D",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 4,
  },
  methodBadgeText: {
    fontSize: 7.5,
    fontFamily: "Helvetica-Bold",
    color: "#EAD08B",
    letterSpacing: 0.9,
  },
  body: {
    paddingHorizontal: 32,
    paddingTop: 20,
  },
  labelGrid: {
    flexDirection: "row",
    gap: 14,
    marginBottom: 16,
  },
  recipientBox: {
    flex: 1.35,
    backgroundColor: "#FAF8F4",
    borderWidth: 1.5,
    borderColor: "#0D1A3D",
    borderRadius: 6,
    padding: 14,
  },
  senderBox: {
    flex: 0.85,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DFD9CD",
    borderRadius: 6,
    padding: 14,
  },
  sectionEyebrow: {
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    color: "#9A7A2E",
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  recipientName: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
    marginBottom: 3,
  },
  recipientBusiness: {
    fontSize: 9.2,
    fontFamily: "Helvetica-Bold",
    color: "#374151",
    marginBottom: 4,
  },
  recipientPhone: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
    marginTop: 4,
    marginBottom: 5,
  },
  addressLine: {
    fontSize: 8.8,
    color: "#1F2937",
    lineHeight: 1.45,
  },
  parkTag: {
    marginTop: 6,
    alignSelf: "flex-start",
    backgroundColor: "#FEF8EA",
    borderWidth: 1,
    borderColor: "#E9D5A1",
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  parkTagText: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#8E6514",
  },
  noteBox: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#E5E0D5",
    paddingTop: 6,
  },
  noteLabel: {
    fontSize: 6.5,
    fontFamily: "Helvetica-Bold",
    color: "#6B7280",
    letterSpacing: 0.7,
    marginBottom: 2,
  },
  noteText: {
    fontSize: 8.2,
    color: "#111827",
    lineHeight: 1.4,
  },
  senderText: {
    fontSize: 8.2,
    color: "#4B5563",
    lineHeight: 1.45,
    marginBottom: 2,
  },
  senderBold: {
    fontSize: 9.2,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
    marginBottom: 3,
  },
  statsStrip: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#E9E4DA",
    borderRadius: 6,
    backgroundColor: "#FFFFFF",
    paddingVertical: 10,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  statCol: {
    flex: 1,
    paddingRight: 8,
  },
  statLabel: {
    fontSize: 6.3,
    fontFamily: "Helvetica-Bold",
    color: "#6B7280",
    letterSpacing: 0.8,
  },
  statValue: {
    marginTop: 3,
    fontSize: 10.2,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  statAlert: {
    marginTop: 3,
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#047857",
  },
  tableTitle: {
    fontSize: 7.2,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
    letterSpacing: 1,
    marginBottom: 6,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#0D1A3D",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
    alignItems: "center",
  },
  th: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#FFFFFF",
    letterSpacing: 0.6,
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#EFECE4",
    alignItems: "center",
  },
  tableRowAlt: {
    backgroundColor: "#FAF9F6",
  },
  colCheck: { width: 28 },
  colProduct: { flex: 3.4, paddingRight: 8 },
  colPerBundle: { flex: 1, textAlign: "right" },
  colBundles: { flex: 0.9, textAlign: "right" },
  colPieces: { flex: 0.9, textAlign: "right" },
  checkbox: {
    width: 11,
    height: 11,
    borderWidth: 1.2,
    borderColor: "#94A3B8",
    borderRadius: 2,
  },
  itemName: {
    fontSize: 8.8,
    fontFamily: "Helvetica-Bold",
    color: "#111827",
  },
  itemMeta: {
    marginTop: 1.5,
    fontSize: 7.3,
    color: "#6B7280",
  },
  cellText: {
    fontSize: 8.3,
    color: "#374151",
  },
  cellBold: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: "#0D1A3D",
  },
  tableFooterRow: {
    flexDirection: "row",
    backgroundColor: "#FAF8F4",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#E9E4DA",
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    alignItems: "center",
  },
  sigGrid: {
    marginTop: 22,
    flexDirection: "row",
    gap: 12,
  },
  sigBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E5E0D5",
    borderRadius: 5,
    padding: 10,
    minHeight: 74,
    justifyContent: "space-between",
  },
  sigTitle: {
    fontSize: 6.8,
    fontFamily: "Helvetica-Bold",
    color: "#9A7A2E",
    letterSpacing: 0.8,
  },
  sigLine: {
    borderBottomWidth: 1,
    borderBottomColor: "#CBD5E1",
    marginTop: 26,
    marginBottom: 4,
  },
  sigHint: {
    fontSize: 6.8,
    color: "#6B7280",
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

export function OrderDeliveryDocument({ order, logoSrc = "" }) {
  const ref = order?.orderRef || order?.id || order?._id || "ORDER";
  const methodKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const deliveryMeta = DELIVERY_META[methodKey] || DELIVERY_META.dispatch;
  const channelLabel =
    SOURCE_LABELS[String(order?.source || "web").toLowerCase()] || "Website";
  const addr = order?.shippingAddress || {};
  const items = Array.isArray(order?.items) ? order.items : [];
  const paymentStatus = String(order?.paymentStatus || "Awaiting Verification");
  const total = Number(order?.total || 0);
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
      (sum, i) =>
        sum +
        (Number(i.totalPieces) ||
          (Number(i.quantity || i.qty) || 1) * (Number(i.bundleSize) || 10)),
      0
    );

  const releaseNote =
    paymentStatus === "Paid"
      ? { text: "PREPAID - READY TO RELEASE", color: "#047857" }
      : paymentStatus === "Part Payment" && balanceDue > 0
        ? { text: `BALANCE: ${formatPdfMoney(balanceDue)}`, color: "#4338CA" }
        : paymentStatus === "Verified"
          ? { text: "VERIFIED - CLEAR TO PACK", color: "#0369A1" }
          : { text: "CONFIRM PAYMENT FIRST", color: "#B45309" };

  return (
    <Document
      title={`Humaiddan Stores Delivery Slip ${ref}`}
      author="Humaiddan Stores"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.topBar} />
        <View style={styles.goldHairline} />

        {/* Header */}
        <View style={styles.header}>
          <View>
            {logoSrc ? (
              <Image src={logoSrc} style={styles.logo} />
            ) : (
              <Text style={styles.brandTitleFallback}>HUMAIDDAN STORES</Text>
            )}
            <Text style={styles.brandSub}>
              Quality Wholesale Fashion · Abulegba, Lagos, Nigeria
            </Text>
          </View>

          <View style={styles.rightHeader}>
            <Text style={styles.docEyebrow}>DELIVERY SLIP / WAYBILL</Text>
            <Text style={styles.orderRefBig}>{String(ref)}</Text>
            <Text style={styles.dateLine}>
              Date: {formatPdfDate(order?.createdAt || order?.date)}
              {order?.shippedAt ? `  ·  Dispatched: ${formatPdfDate(order.shippedAt)}` : ""}
            </Text>
            <View style={styles.methodBadge}>
              <Text style={styles.methodBadgeText}>{deliveryMeta.label}</Text>
            </View>
          </View>
        </View>

        <View style={styles.body}>
          {/* High-Contrast Shipping Label Grid */}
          <View style={styles.labelGrid}>
            <View style={styles.recipientBox}>
              <Text style={styles.sectionEyebrow}>DELIVER TO / RECIPIENT</Text>
              <Text style={styles.recipientName}>
                {order?.customer?.name || "Customer"}
              </Text>
              {order?.customer?.businessName ? (
                <Text style={styles.recipientBusiness}>
                  {order.customer.businessName}
                </Text>
              ) : null}
              {order?.customer?.phone ? (
                <Text style={styles.recipientPhone}>
                  Tel: {order.customer.phone}
                </Text>
              ) : null}
              {methodKey === "pickup" ? (
                <Text style={styles.addressLine}>
                  Customer collecting in person at Abulegba Warehouse, Lagos (Mon-Fri, 9 AM-6 PM).
                </Text>
              ) : (
                <>
                  {addr.street ? (
                    <Text style={styles.addressLine}>{addr.street}</Text>
                  ) : null}
                  {(addr.city || addr.state) ? (
                    <Text style={[styles.addressLine, { fontFamily: "Helvetica-Bold" }]}>
                      {[addr.city, addr.state]
                        .filter((v, i, arr) => v && arr.indexOf(v) === i)
                        .join(", ")}
                    </Text>
                  ) : null}
                  {methodKey === "park" && addr.preferredPark ? (
                    <View style={styles.parkTag}>
                      <Text style={styles.parkTagText}>
                        PARK: {addr.preferredPark}
                      </Text>
                    </View>
                  ) : null}
                </>
              )}
              {addr.notes ? (
                <View style={styles.noteBox}>
                  <Text style={styles.noteLabel}>DELIVERY NOTE</Text>
                  <Text style={styles.noteText}>{addr.notes}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.senderBox}>
              <Text style={styles.sectionEyebrow}>FROM / SENDER</Text>
              <Text style={styles.senderBold}>Humaiddan Stores</Text>
              <Text style={styles.senderText}>{STORE_INFO.address}</Text>
              <Text style={styles.senderText}>Tel: {STORE_INFO.phone}</Text>
              <Text style={styles.senderText}>{STORE_INFO.email}</Text>
              <View style={[styles.noteBox, { marginTop: 10 }]}>
                <Text style={styles.noteLabel}>CHANNEL</Text>
                <Text style={styles.noteText}>{channelLabel}</Text>
              </View>
              <View style={styles.noteBox}>
                <Text style={styles.noteLabel}>SERVICE</Text>
                <Text style={styles.noteText}>{deliveryMeta.subtitle}</Text>
              </View>
            </View>
          </View>

          {/* Shipment Summary Strip */}
          <View style={styles.statsStrip}>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>TOTAL BUNDLES</Text>
              <Text style={styles.statValue}>{totalBundles}</Text>
            </View>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>TOTAL PIECES</Text>
              <Text style={styles.statValue}>{totalPieces}</Text>
            </View>
            <View style={styles.statCol}>
              <Text style={styles.statLabel}>PAYMENT STATUS</Text>
              <Text style={styles.statValue}>{paymentStatus}</Text>
            </View>
            <View style={[styles.statCol, { flex: 1.45, paddingRight: 0 }]}>
              <Text style={styles.statLabel}>DISPATCH INSTRUCTION</Text>
              <Text style={[styles.statAlert, { color: releaseNote.color }]}>
                {releaseNote.text}
              </Text>
            </View>
          </View>

          {/* Packing Checklist Table */}
          <Text style={styles.tableTitle}>PACKING CHECKLIST (TICK BEFORE SEALING)</Text>
          <View style={styles.tableHeader}>
            <Text style={[styles.th, styles.colCheck]}>OK</Text>
            <Text style={[styles.th, styles.colProduct]}>PRODUCT / SKU</Text>
            <Text style={[styles.th, styles.colPerBundle]}>PCS / BDL</Text>
            <Text style={[styles.th, styles.colBundles]}>BUNDLES</Text>
            <Text style={[styles.th, styles.colPieces]}>TOTAL PCS</Text>
          </View>

          {items.map((item, idx) => {
            const qty = Number(item.quantity || item.qty || 1);
            const bundleSize = Number(item.bundleSize || 10);
            const pcs = Number(item.totalPieces || qty * bundleSize);
            return (
              <View
                key={`${item.productId || item.sku || idx}`}
                style={[styles.tableRow, idx % 2 === 1 && styles.tableRowAlt]}
                wrap={false}
              >
                <View style={styles.colCheck}>
                  <View style={styles.checkbox} />
                </View>
                <View style={styles.colProduct}>
                  <Text style={styles.itemName}>{item.name || "Product Item"}</Text>
                  {item.sku ? <Text style={styles.itemMeta}>SKU: {item.sku}</Text> : null}
                </View>
                <Text style={[styles.cellText, styles.colPerBundle]}>{bundleSize}</Text>
                <Text style={[styles.cellBold, styles.colBundles]}>{qty}</Text>
                <Text style={[styles.cellBold, styles.colPieces]}>{pcs}</Text>
              </View>
            );
          })}

          <View style={styles.tableFooterRow} wrap={false}>
            <View style={styles.colCheck} />
            <Text style={[styles.itemName, styles.colProduct]}>
              TOTAL ({items.length} {items.length === 1 ? "line item" : "line items"})
            </Text>
            <Text style={[styles.cellText, styles.colPerBundle]}>-</Text>
            <Text style={[styles.cellBold, styles.colBundles]}>{totalBundles}</Text>
            <Text style={[styles.cellBold, styles.colPieces]}>{totalPieces}</Text>
          </View>

          {/* Signatures Block */}
          <View style={styles.sigGrid} wrap={false}>
            <View style={styles.sigBox}>
              <Text style={styles.sigTitle}>PACKED & CHECKED BY</Text>
              <View>
                <View style={styles.sigLine} />
                <Text style={styles.sigHint}>Staff name, signature & date</Text>
              </View>
            </View>
            <View style={styles.sigBox}>
              <Text style={styles.sigTitle}>
                {methodKey === "pickup" ? "RELEASED BY" : "RIDER / PARK DRIVER"}
              </Text>
              <View>
                <View style={styles.sigLine} />
                <Text style={styles.sigHint}>
                  {methodKey === "pickup"
                    ? "Name, signature & date"
                    : "Name, phone & signature"}
                </Text>
              </View>
            </View>
            <View style={styles.sigBox}>
              <Text style={styles.sigTitle}>RECEIVED IN GOOD CONDITION</Text>
              <View>
                <View style={styles.sigLine} />
                <Text style={styles.sigHint}>Buyer name, signature & date</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer} fixed>
          <Text style={styles.footerText}>
            Handle with care · Keep dry · Verify bundle count before signing.
          </Text>
          <Text style={styles.footerBold}>
            {STORE_INFO.website || "humaiddanstore.com"}  ·  {STORE_INFO.phone}
          </Text>
        </View>
      </Page>
    </Document>
  );
}
