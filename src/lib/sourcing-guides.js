import { STORE_INFO } from "@/lib/constants";

/**
 * Shared SEO keywords positioning Humaiddan Stores as a full wholesale fashion
 * store in Lagos, Nigeria while pushing priority lines (PatPat, Ladies Polo,
 * and Night Wears) to rank higher on Google.
 */
export const CORE_SEO_KEYWORDS = [
  // Umbrella Brand & General Wholesale Fashion Store (Primary Positioning)
  "Humaiddan Stores",
  "wholesale fashion store Nigeria",
  "wholesale fashion Lagos",
  "wholesale clothing Nigeria",
  "wholesale clothing supplier Lagos",
  "wholesale clothing supplier Abule Egba",
  "boutique supplier Lagos Nigeria",
  "bulk clothes supplier Nigeria",
  "brand new clothing bundles Nigeria",
  "brand new wholesale bales Nigeria",
  "affordable wholesale fashion for resellers Nigeria",
  // Broader Store Categories
  "ladies wear wholesale Lagos",
  "ladies dresses wholesale Nigeria",
  "men's wear wholesale Lagos",
  "kids wear wholesale Nigeria",
  "children mix wears Lagos",
  "adult jeans wholesale Lagos",
  "Amazon ladies wears wholesale",
  "unisex vintage shirts wholesale Lagos",
  "unisex round neck tees wholesale Nigeria",
  "wholesale bags and shoes Lagos",
  // Priority Push 1: PatPat Wholesale & Bale Supplier
  "where can I buy PatPat in Nigeria",
  "PatPat wholesale",
  "PatPat wholesale Nigeria",
  "PatPat bale supplier",
  "PatPat bale supplier Lagos",
  "buy PatPat clothes in bulk Lagos",
  "PatPat kids clothing wholesale Nigeria",
  "PatPat children wear bale Lagos",
  "PatPat 2 piece kids wear wholesale Lagos",
  // Priority Push 2: Ladies Polo Wholesale
  "ladies polo wholesale Nigeria",
  "wholesale ladies polo shirts Lagos",
  "bulk women's polo shirts Nigeria",
  "female polo shirts wholesale supplier Lagos",
  "buy female polo shirts in bulk Nigeria",
  "cotton ladies polo shirts wholesale Lagos",
  "fitted female polo shirts supplier Nigeria",
  "quality collar neck polo bulk Lagos",
  // Priority Push 3: Night Wears Wholesale
  "night wears wholesale Nigeria",
  "wholesale nightwears Lagos",
  "cotton nightwear wholesale Lagos",
  "2 piece nightwear wholesale Lagos",
  "kids night wears wholesale Nigeria",
  "women's night wears wholesale suppliers",
  "bulk night wears suppliers Nigeria",
];

/**
 * Broader category internal links displayed beneath the featured sourcing
 * carousel so shoppers and search engines see the full wholesale store range.
 */
export const STOREFRONT_MORE_CATEGORIES = [
  { label: "Ladies dresses", href: "/categories/ladies-dresses" },
  { label: "Amazon ladies wears", href: "/categories/amazon-ladies-wears" },
  { label: "Adult jeans", href: "/categories/adult-jeans" },
  { label: "Ladies wear", href: "/categories/ladies-wear" },
  { label: "Men's wear", href: "/categories/mens-wear" },
  { label: "Kids wear", href: "/categories/kids" },
  { label: "Vintage shirts", href: "/categories/unisex-vintage-shirt" },
  { label: "Round necks", href: "/categories/unisex-round-neck" },
  { label: "Bags", href: "/categories/bags" },
  { label: "Shoes", href: "/categories/shoes" },
];

/**
 * Editorial Sourcing Guide slides rendered on the homepage carousel and
 * mirrored into FAQPage JSON-LD for full search indexing.
 * Note: keep description text free of dashes for natural readability.
 */
export const SOURCING_GUIDES = [
  {
    id: "patpat",
    tabLabel: "PatPat",
    eyebrow: "PatPat Sourcing Guide",
    headingLead: "PATPAT",
    headingAccent: "WHOLESALE.",
    subtitle:
      "Direct bundles and full bales from Abule Egba, Lagos, curated for boutique owners, online vendors, and resellers across Nigeria.",
    ctaLabel: "Shop PatPat stock",
    ctaHref: "/shop?q=pat+pat",
    items: [
      {
        icon: "mapPin",
        eyebrow: "Lagos Shop",
        q: "Where can I buy PatPat in Nigeria?",
        a: `Buy brand new PatPat directly from Humaiddan Stores Shop at 89 Ekoro Road, Abule Egba, Lagos, or order online at ${STORE_INFO.website} with pickup and dispatch across Nigeria.`,
        addressLinkText: "89 Ekoro Road, Abule Egba, Lagos",
        beforeAddress:
          "Buy brand new PatPat directly from Humaiddan Stores Shop at ",
        afterAddress: `, or order online at ${STORE_INFO.website} with pickup and dispatch across Nigeria.`,
        href: "/contact",
        linkLabel: "Visit our shop",
      },
      {
        icon: "package",
        eyebrow: "Bundles & Bales",
        q: "Are you a PatPat wholesale and bale supplier?",
        a: "Yes. Every PatPat wholesale bundle and bale is 100% brand new and never okrika, priced clearly per piece with real warehouse photos and steady monthly restocks for resellers.",
        href: "/shop?q=pat+pat",
        linkLabel: "Browse PatPat stock",
      },
      {
        icon: "truck",
        eyebrow: "All 36 States",
        q: "How fast is PatPat wholesale delivery nationwide?",
        a: "Enjoy same day pickup at Abule Egba, Lagos dispatch riders for metro orders, and reliable interstate park waybill delivery to Abuja, Port Harcourt, Kano, Ibadan, and all 36 states.",
        href: "/shipping",
        linkLabel: "See shipping guide",
      },
    ],
  },
  {
    id: "ladies-polo",
    tabLabel: "Ladies Polo",
    eyebrow: "Ladies Polo Sourcing Guide",
    headingLead: "LADIES POLO",
    headingAccent: "WHOLESALE.",
    subtitle:
      "Quality cotton and fitted collar ladies polo shirts sold in bulk bundles from our Lagos shop for boutiques, vendors, and corporate buyers.",
    ctaLabel: "Shop ladies polo",
    ctaHref: "/shop?q=polo",
    items: [
      {
        icon: "mapPin",
        eyebrow: "Lagos Supplier",
        q: "Where can I buy wholesale ladies polo shirts in Lagos?",
        a: `Source brand new wholesale ladies polo shirts at Humaiddan Stores Shop, 89 Ekoro Road, Abule Egba, Lagos, or order bulk packs online at ${STORE_INFO.website} for quick pickup or dispatch.`,
        addressLinkText: "89 Ekoro Road, Abule Egba, Lagos",
        beforeAddress:
          "Source brand new wholesale ladies polo shirts at Humaiddan Stores Shop, ",
        afterAddress: `, or order bulk packs online at ${STORE_INFO.website} for quick pickup or dispatch.`,
        href: "/contact",
        linkLabel: "Visit our shop",
      },
      {
        icon: "shirt",
        eyebrow: "Bulk Bundles",
        q: "Do you sell quality female polo shirts in bulk?",
        a: "Yes. Our female and women's polo packs are 100% brand new, featuring breathable cotton and neat fitted collar cuts priced per piece with steady monthly restocks for fast resale.",
        href: "/shop?q=polo",
        linkLabel: "Browse polo stock",
      },
      {
        icon: "truck",
        eyebrow: "All 36 States",
        q: "Can I order bulk ladies polo shirts outside Lagos?",
        a: "Yes. We dispatch bulk ladies polo orders to Abuja, Port Harcourt, Kano, Ibadan, Enugu, and all 36 states via trusted interstate park waybills every Tuesday and Friday.",
        href: "/shipping",
        linkLabel: "See shipping guide",
      },
    ],
  },
  {
    id: "night-wears",
    tabLabel: "Night Wears",
    eyebrow: "Night Wears Sourcing Guide",
    headingLead: "NIGHT WEARS",
    headingAccent: "WHOLESALE.",
    subtitle:
      "Soft cotton, satin, and two piece night wears supplied in wholesale bundles from Abule Egba, Lagos with clear reseller margins.",
    ctaLabel: "Shop night wears",
    ctaHref: "/shop?q=night+wears",
    items: [
      {
        icon: "mapPin",
        eyebrow: "Night Wears Hub",
        q: "Where can I buy wholesale night wears in Nigeria?",
        a: `Buy brand new night wears in bulk from Humaiddan Stores Shop at 89 Ekoro Road, Abule Egba, Lagos, or shop online anytime at ${STORE_INFO.website}.`,
        addressLinkText: "89 Ekoro Road, Abule Egba, Lagos",
        beforeAddress:
          "Buy brand new night wears in bulk from Humaiddan Stores Shop at ",
        afterAddress: `, or shop online anytime at ${STORE_INFO.website}.`,
        href: "/contact",
        linkLabel: "Visit our shop",
      },
      {
        icon: "moon",
        eyebrow: "Ready To Resell",
        q: "What styles of wholesale night wears do you stock?",
        a: "We stock women's and kids night wears including two piece sets, soft cotton styles, and satin sets, all brand new with real photos and steady monthly restocks.",
        href: "/shop?q=night+wears",
        linkLabel: "Browse night wears",
      },
      {
        icon: "truck",
        eyebrow: "Nationwide Delivery",
        q: "How do I receive bulk night wears orders?",
        a: "Choose free shop pickup in Abule Egba, same day Lagos dispatch riders, or safe interstate park waybill delivery across Nigeria so your boutique stays stocked without stress.",
        href: "/shipping",
        linkLabel: "See shipping guide",
      },
    ],
  },
];
