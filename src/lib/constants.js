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
  email: "orders@humaiddanstore.com",
  phone: "0906 465 7602",
  phoneHref: "tel:+2349064657602",
  phones: [
    {
      label: "Call & WhatsApp",
      number: "09064657602",
      display: "0906 465 7602",
      href: "tel:+2349064657602",
      isWhatsApp: true,
    },
    {
      label: "Call Only",
      number: "09033094913",
      display: "0903 309 4913",
      href: "tel:+2349033094913",
      isWhatsApp: false,
    },
  ],
  whatsapp: "https://wa.me/2349064657602",
  whatsappDisplay: "wa.me/+2349064657602",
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
      number: "0906 465 7602",
      whatsappUrl: "https://wa.me/2349064657602",
      prefill:
        "Hello Humaiddan Stores, I have a question about shipping, Lagos pickup, or park delivery for my order.",
      badge: "Logistics",
    },
  ],
  website: "humaiddanstore.com",
  address: "No 89, Transformer Agbelekale Ekoro road Abule Egba, Lagos, Nigeria",
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=No+89+Transformer+Agbelekale+Ekoro+road+Abule+Egba+Lagos+Nigeria",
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
