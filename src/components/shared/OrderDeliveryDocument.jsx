"use client";

import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { STORE_INFO } from "@/lib/constants";
import {
  INK,
  PDF_FONT_DISPLAY,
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
  tint,
  uniqueJoin,
} from "@/components/shared/pdf-theme";

const DELIVERY_META = {
  pickup: { label: "Shop pickup", service: "Collection at the Abulegba warehouse" },
  dispatch: { label: "Dispatch rider", service: "Doorstep delivery within Lagos" },
  park: { label: "Park delivery", service: "Interstate waybill, Tuesdays and Fridays" },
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
  label: {
    marginTop: 16,
    flexDirection: "row",
    borderWidth: 1,
    borderColor: INK.navy,
    borderRadius: 10,
  },
  recipient: {
    flex: 1.6,
    padding: 18,
  },
  sender: {
    flex: 1,
    padding: 18,
    backgroundColor: INK.ivory,
    borderLeftWidth: 0.5,
    borderLeftColor: INK.hairlineStrong,
    borderTopRightRadius: 9,
    borderBottomRightRadius: 9,
  },
  recipientName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 20,
    lineHeight: 1.15,
    color: INK.navy,
    letterSpacing: -0.3,
  },
  recipientBusiness: {
    marginTop: 4,
    fontSize: 9.5,
    fontWeight: 500,
    color: INK.secondary,
  },
  phone: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: 600,
    color: INK.navy,
    letterSpacing: 0.4,
  },
  address: {
    marginTop: 12,
    fontSize: 10,
    color: INK.text,
    lineHeight: 1.5,
  },
  addressStrong: {
    fontSize: 10,
    fontWeight: 600,
    color: INK.text,
    lineHeight: 1.5,
  },
  parkTag: {
    marginTop: 10,
    alignSelf: "flex-start",
    borderWidth: 0.75,
    borderColor: INK.gold,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    fontSize: 8.5,
    fontWeight: 500,
    color: INK.goldText,
  },
  note: {
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 0.5,
    borderTopColor: INK.hairline,
  },
  noteText: {
    fontSize: 8.5,
    color: INK.text,
    lineHeight: 1.5,
  },
  senderName: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 11,
    color: INK.navy,
    marginBottom: 4,
  },
  senderBlock: {
    marginTop: 14,
  },
  stats: {
    marginTop: 14,
    flexDirection: "row",
  },
  stat: {
    flex: 1,
    marginRight: 8,
    backgroundColor: INK.mist,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  statFigure: {
    fontFamily: PDF_FONT_DISPLAY,
    fontWeight: 600,
    fontSize: 18,
    lineHeight: 1.1,
    color: INK.navy,
  },
  instruction: {
    flex: 1.8,
    borderRadius: 8,
    borderWidth: 0.75,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  instructionText: {
    fontSize: 10,
    fontWeight: 600,
    lineHeight: 1.3,
  },
  tableTitleRow: {
    marginTop: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
  },
  tableHint: {
    fontSize: 7.5,
    color: INK.muted,
  },
  colCheck: { width: 24 },
  colItem: { flex: 1, paddingRight: 12 },
  colPerBundle: { width: 64, textAlign: "right" },
  colBundles: { width: 60, textAlign: "right" },
  colPieces: { width: 64, textAlign: "right" },
  checkbox: {
    width: 12,
    height: 12,
    borderWidth: 0.75,
    borderColor: INK.hairlineStrong,
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
  },
  signatures: {
    marginTop: 16,
    flexDirection: "row",
    backgroundColor: INK.ivory,
    borderWidth: 0.75,
    borderColor: INK.hairline,
    borderRadius: 8,
    paddingTop: 4,
    paddingBottom: 14,
    paddingHorizontal: 16,
  },
  sig: {
    flex: 1,
    marginRight: 20,
  },
  sigLine: {
    height: 0.75,
    backgroundColor: INK.hairlineStrong,
    marginTop: 30,
    marginBottom: 6,
  },
  sigTitle: {
    fontSize: 8.5,
    fontWeight: 500,
    color: INK.text,
  },
  sigHint: {
    marginTop: 2,
    fontSize: 7.5,
    color: INK.muted,
  },
});

function releaseInstruction(paymentStatus, balanceDue) {
  if (paymentStatus === "Paid") return "Prepaid. Ready to release";
  if (paymentStatus === "Part Payment" && balanceDue > 0) {
    return `Collect balance of ${formatPdfMoney(balanceDue)} before release`;
  }
  if (paymentStatus === "Verified") return "Payment verified. Clear to pack";
  return "Confirm payment before release";
}

export function OrderDeliveryDocument({ order, logoSrc = "" }) {
  const ref = getOrderRef(order);
  const methodKey = String(order?.deliveryMethod || "dispatch").toLowerCase();
  const meta = DELIVERY_META[methodKey] || DELIVERY_META.dispatch;
  const channelLabel =
    SOURCE_LABELS[String(order?.source || "web").toLowerCase()] || "Website";
  const addr = order?.shippingAddress || {};
  const customer = order?.customer || {};
  const { items, totalBundles, totalPieces } = getOrderQuantities(order);
  const { paymentStatus, balanceDue } = getOrderPayment(order);
  const tone = paymentTone(paymentStatus);
  const orderDate = formatPdfDate(order?.createdAt || order?.date);
  const shippedDate = formatPdfDate(order?.shippedAt);
  const cityState = uniqueJoin([addr.city, addr.state]);

  return (
    <Document
      title={`Humaiddan Stores Delivery Slip ${ref}`}
      author="Humaiddan Stores"
      creator="Humaiddan Stores"
    >
      <Page size="A4" style={base.page}>
        <PdfRunningHeader text={`Delivery slip ${ref}`} />
        <PdfMasthead
          logoSrc={logoSrc}
          title="Delivery slip"
          reference={ref}
          subline={uniqueJoin(
            [orderDate ? `Ordered ${orderDate}` : "", shippedDate ? `Dispatched ${shippedDate}` : ""],
            "  ·  "
          )}
        />

        <View style={s.label} wrap={false}>
          <View style={s.recipient}>
            <Text style={base.label}>Deliver to</Text>
            <Text style={s.recipientName}>{customer.name || "Customer"}</Text>
            {customer.businessName ? (
              <Text style={s.recipientBusiness}>{customer.businessName}</Text>
            ) : null}
            {customer.phone ? <Text style={s.phone}>{customer.phone}</Text> : null}

            {methodKey === "pickup" ? (
              <Text style={s.address}>
                Collecting in person at the Abulegba warehouse, Lagos. Monday to Friday, 9 AM to 6 PM.
              </Text>
            ) : (
              <View style={{ marginTop: 12 }}>
                {addr.street ? (
                  <Text style={[s.address, { marginTop: 0 }]}>{addr.street}</Text>
                ) : null}
                {cityState ? <Text style={s.addressStrong}>{cityState}</Text> : null}
                {!addr.street && !cityState ? (
                  <Text style={[s.address, { marginTop: 0 }]}>Address confirmed at dispatch</Text>
                ) : null}
                {methodKey === "park" && addr.preferredPark ? (
                  <Text style={s.parkTag}>Park: {addr.preferredPark}</Text>
                ) : null}
              </View>
            )}

            {addr.notes ? (
              <View style={s.note}>
                <Text style={base.label}>Delivery note</Text>
                <Text style={s.noteText}>{addr.notes}</Text>
              </View>
            ) : null}
          </View>

          <View style={s.sender}>
            <Text style={base.label}>From</Text>
            <Text style={s.senderName}>{STORE_INFO.name}</Text>
            <Text style={base.partyLine}>{STORE_INFO.address}</Text>
            <Text style={base.partyLine}>{STORE_INFO.phone}</Text>

            <View style={s.senderBlock}>
              <Text style={base.label}>Service</Text>
              <Text style={base.value}>{meta.label}</Text>
              <Text style={[base.partyLine, { marginTop: 2 }]}>{meta.service}</Text>
            </View>
            <View style={s.senderBlock}>
              <Text style={base.label}>Order channel</Text>
              <Text style={base.value}>{channelLabel}</Text>
            </View>
          </View>
        </View>

        <View style={s.stats} wrap={false}>
          <View style={s.stat}>
            <Text style={base.label}>Bundles</Text>
            <Text style={s.statFigure}>{totalBundles}</Text>
          </View>
          <View style={s.stat}>
            <Text style={base.label}>Pieces</Text>
            <Text style={s.statFigure}>{totalPieces}</Text>
          </View>
          <View style={s.stat}>
            <Text style={base.label}>Payment</Text>
            <View style={[base.statusRow, { marginTop: 5 }]}>
              <View style={[base.dot, { backgroundColor: tone }]} />
              <Text style={base.value}>{sentenceCase(paymentStatus)}</Text>
            </View>
          </View>
          <View
            style={[
              s.instruction,
              { backgroundColor: tint(tone, 0.07), borderColor: tint(tone, 0.25) },
            ]}
          >
            <Text style={base.label}>Dispatch instruction</Text>
            <Text
              style={[
                s.instructionText,
                { color: tone === INK.gold ? INK.goldText : tone, marginTop: 3 },
              ]}
            >
              {releaseInstruction(paymentStatus, balanceDue)}
            </Text>
          </View>
        </View>

        <View style={s.tableTitleRow}>
          <Text style={base.sectionTitle}>Packing checklist</Text>
          <Text style={s.tableHint}>Tick each line before sealing</Text>
        </View>
        <View style={base.tableHead}>
          <View style={s.colCheck} />
          <Text style={[base.th, s.colItem]}>Item</Text>
          <Text style={[base.th, s.colPerBundle]}>Pcs / bundle</Text>
          <Text style={[base.th, s.colBundles]}>Bundles</Text>
          <Text style={[base.th, s.colPieces]}>Pieces</Text>
        </View>

        {items.map((item, idx) => {
          const qty = Number(item.quantity || item.qty || 1);
          const bundleSize = Number(item.bundleSize || 10);
          const pcs = Number(item.totalPieces || qty * bundleSize);
          return (
            <View
              key={`${item.productId || item.sku || "item"}-${idx}`}
              style={[base.tableRow, idx % 2 === 1 && base.tableRowStriped]}
              wrap={false}
              minPresenceAhead={idx === items.length - 1 ? 40 : 0}
            >
              <View style={s.colCheck}>
                <View style={s.checkbox} />
              </View>
              <View style={s.colItem}>
                <Text style={base.itemName}>{item.name || "Product item"}</Text>
                <Text style={base.itemMeta}>{itemDetails(item)}</Text>
              </View>
              <Text style={[base.cell, s.colPerBundle]}>{bundleSize}</Text>
              <Text style={[base.cellStrong, s.colBundles]}>{qty}</Text>
              <Text style={[base.cellStrong, s.colPieces]}>{pcs}</Text>
            </View>
          );
        })}

        <View style={base.tableTotal} wrap={false}>
          <View style={s.colCheck} />
          <Text style={[base.cellStrong, s.colItem, { color: INK.navy }]}>
            Total, {items.length} {items.length === 1 ? "line" : "lines"}
          </Text>
          <Text style={[base.cell, s.colPerBundle]} />
          <Text style={[base.cellStrong, s.colBundles, { color: INK.navy }]}>{totalBundles}</Text>
          <Text style={[base.cellStrong, s.colPieces, { color: INK.navy }]}>{totalPieces}</Text>
        </View>

        <View style={s.signatures} wrap={false}>
          <View style={s.sig}>
            <View style={s.sigLine} />
            <Text style={s.sigTitle}>Packed and checked by</Text>
            <Text style={s.sigHint}>Staff name, signature and date</Text>
          </View>
          <View style={s.sig}>
            <View style={s.sigLine} />
            <Text style={s.sigTitle}>
              {methodKey === "pickup" ? "Released by" : "Rider or park driver"}
            </Text>
            <Text style={s.sigHint}>
              {methodKey === "pickup" ? "Name, signature and date" : "Name, phone and signature"}
            </Text>
          </View>
          <View style={[s.sig, { marginRight: 0 }]}>
            <View style={s.sigLine} />
            <Text style={s.sigTitle}>Received in good condition</Text>
            <Text style={s.sigHint}>Buyer name, signature and date</Text>
          </View>
        </View>

        <PdfFooter note="Handle with care  ·  Keep dry  ·  Verify bundle count before signing" />
      </Page>
    </Document>
  );
}
