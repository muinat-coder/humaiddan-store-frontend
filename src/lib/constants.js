export const STORE_INFO = {
  name: "Humaiddan Stores",
  tagline: "Luxury Wholesale Fashion for Smart Resellers",
  category: "Wholesale Fashion Hub",
  warehouseTagline:
    "Your Wholesale Fashion Warehouse in Ekoro Omi Ata Road, Agbelekale Abule Egba, Lagos",
  registrationNote: "Registered & Known for Brand-New Quality",
  ceoIntro:
    "I create millionaires in my line of business by coaching, giving quality and unique goods.",
  market: "Nigeria",
  email: "info@humaiddanstore.com",
  phone: "0906 465 7602",
  phoneHref: "tel:+2349064657602",
  phones: [
    {
      label: "Orders & Enquiries",
      note: "Primary line · Orders & enquiries",
      number: "09064657602",
      display: "0906 465 7602",
      href: "tel:+2349064657602",
      whatsappUrl: "https://wa.me/2349064657602",
      isWhatsApp: true,
    },
    {
      label: "Delivery & Dispatch",
      note: "Secondary line · Delivery & dispatch",
      number: "09033094913",
      display: "0903 309 4913",
      href: "tel:+2349033094913",
      whatsappUrl: "https://wa.me/2349033094913",
      isWhatsApp: true,
    },
  ],
  whatsapp: "https://wa.me/2349064657602",
  whatsappDisplay: "wa.me/+2349064657602",
  whatsappChannel: "https://whatsapp.com/channel/0029VaAk842Jf05jsDDvol2D",
  whatsappContacts: [
    {
      id: "goods",
      role: "Goods & Order Enquiries",
      description: "Prices, stock availability, sizing & bulk orders",
      number: "0906 465 7602",
      whatsappUrl: "https://wa.me/2349064657602",
      prefill:
        "Hello Humaiddan Stores, I'd like to make an enquiry about your wholesale products, prices, and availability.",
      badge: "Sales Desk",
    },
    {
      id: "delivery",
      role: "Delivery & Dispatch",
      description: "Shipping fees, Lagos pickup, rider timing & interstate park delivery",
      number: "0903 309 4913",
      whatsappUrl: "https://wa.me/2349033094913",
      prefill:
        "Hello Humaiddan Stores, I have a question about shipping, Lagos pickup, or park delivery for my order.",
      badge: "Logistics",
    },
  ],
  website: "humaiddanstore.com",
  placeName: "Humaiddan stores HM",
  coordinates: {
    lat: 6.6405359,
    lng: 3.2804176,
  },
  address: "No 89, Transformer Agbelekale Ekoro road Abule Egba, Lagos, Nigeria",
  rideSearchAddress: "89 Ekoro Road",
  mapsUrl:
    "https://www.google.com/maps/place/Humaiddan+stores+HM/@6.6405359,3.2804176,17z/data=!3m1!4b1!4m6!3m5!1s0x103b9158c090492d:0xa4ff669322b589ce!8m2!3d6.6405359!4d3.2804176!16s%2Fg%2F11slhg534f?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D",
  directionsUrl:
    "https://www.google.com/maps/dir/?api=1&destination=6.6405359,3.2804176&travelmode=driving",
  streetViewUrl:
    "https://www.google.com/maps/@6.6404542,3.2804185,45a,89y,195.35h,74.97t/data=!3m7!1e1!3m5!1s_v0BbizRT8BGWhmc9oVGpw!2e0!6shttps:%2F%2Fstreetviewpixels-pa.clients6.google.com%2Fv1%2Fthumbnail%3Fcb_client%3Dmaps_sv.tactile%26w%3D900%26h%3D600%26pitch%3D15.030000000000001%26panoid%3D_v0BbizRT8BGWhmc9oVGpw%26yaw%3D195.35!7i13312!8i6656?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D",
  mapEmbedUrl:
    "https://www.google.com/maps?q=6.6405359,3.2804176&hl=en&z=17&output=embed",
  hours: "Monday to Friday, 9:00 AM to 6:00 PM WAT",
  hoursSchedule: [
    { day: "Mon–Fri", time: "9:00 AM – 6:00 PM WAT" },
    { day: "Saturday", time: "Closed" },
    { day: "Sunday", time: "Closed" },
  ],
  socials: [
    {
      platform: "Instagram",
      handle: "@humaiddan_stores_hm",
      url: "https://www.instagram.com/humaiddan_stores_hm/",
      note: "New arrivals, lookbooks & daily drops",
    },
    {
      platform: "Facebook",
      handle: "Humaiddan Stores",
      url: "https://www.facebook.com/humaiddanstores",
      note: "Updates, offers & bulk order notices",
    },
    {
      platform: "TikTok",
      handle: "@humaiddanstore",
      url: "https://tiktok.com/@humaiddanstore",
      note: "Quick previews & styling videos",
    },
    {
      platform: "Telegram",
      handle: "t.me/Humaiddan",
      url: "https://t.me/Humaiddan",
      note: "Live stock alerts & wholesale drops",
    },
    {
      platform: "WhatsApp Channel",
      handle: "Humaiddan Store HM",
      url: "https://whatsapp.com/channel/0029VaAk842Jf05jsDDvol2D",
      note: "New stock arrivals & daily broadcast drops",
    },
  ],
  bankAccount: {
    bankName: "MoniePoint",
    accountName: "Humaiddan Stores",
    accountNumber: "9064657602",
    note: "Official business bank account. Please confirm the account name before transferring and share your receipt on WhatsApp.",
  },
};

export const CUSTOMER_ROLES = [
  {
    id: "guest",
    label: "Guest Visitor",
    shortLabel: "Guest",
    description: "Sees bundle pricing and wholesale overview.",
    discountRate: 0,
    canOrderWholesale: false,
  },
  {
    id: "retail",
    label: "Standard Buyer",
    shortLabel: "Buyer",
    description: "Signed-in buyer viewing standard bundle pricing.",
    discountRate: 0,
    canOrderWholesale: false,
  },
  {
    id: "wholesale_applicant",
    label: "Distributor Applicant",
    shortLabel: "Applicant",
    description: "Application submitted and awaiting admin review.",
    discountRate: 0,
    canOrderWholesale: false,
  },
  {
    id: "wholesale",
    label: "Distributor",
    shortLabel: "Distributor",
    description: "Unlocks distributor unit prices and bulk MOQ ordering.",
    discountRate: 0.2,
    canOrderWholesale: true,
  },
  {
    id: "premium_wholesale",
    label: "Premium Distributor",
    shortLabel: "Premium Distributor",
    description: "Unlocks priority distributor tiers (extra 8% off trade rates).",
    discountRate: 0.28,
    canOrderWholesale: true,
  },
  {
    id: "staff",
    label: "Staff",
    shortLabel: "Staff",
    description: "Staff member managing products, categories, collections, and reviews.",
    discountRate: 0,
    canOrderWholesale: false,
  },
];

export const ORDER_STATUSES = [
  "Order Placed",
  "Confirmed",
  "Packing",
  "Dispatched",
  "Delivered",
  "Cancelled",
];

export function normalizeOrderStatus(status) {
  const s = String(status || "").trim();
  if (!s || s === "Pending") return "Order Placed";
  if (s === "Processing") return "Packing";
  if (s === "Shipped") return "Dispatched";
  return s;
}

export function getOrderStatusLabel(status) {
  const normalized = normalizeOrderStatus(status);
  if (normalized === "Dispatched") return "Shipping";
  return normalized;
}

export const NIGERIAN_STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Rivers",
  "Oyo",
  "Kano",
  "Ogun",
  "Kaduna",
  "Enugu",
  "Anambra",
  "Delta",
  "Edo",
  "Kwara",
  "Ondo",
  "Osun",
  "Akwa Ibom",
  "Cross River",
  "Imo",
  "Katsina",
  "Plateau",
  "Bauchi",
  "Borno",
  "Sokoto",
  "Adamawa",
];
