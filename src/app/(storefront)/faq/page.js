import { FaqDirectory } from "@/components/storefront/FaqDirectory";
import { STORE_INFO } from "@/lib/constants";
import { CORE_SEO_KEYWORDS } from "@/lib/sourcing-guides";

export const metadata = {
  title:
    "FAQ | Humaiddan Stores - Wholesale Fashion Store Help Center",
  description:
    "FAQ for Humaiddan Stores Lagos: wholesale bundles, PatPat bales, ladies polo, night wears, bank transfer, shop pickup and Tuesday/Friday delivery.",
  keywords: CORE_SEO_KEYWORDS,
  alternates: {
    canonical: "/faq",
  },
  openGraph: {
    title: "Frequently Asked Questions | Humaiddan Stores",
    description:
      "Everything you need to know about ordering brand-new wholesale fashion bundles from Abule Egba, Lagos with nationwide delivery.",
    url: "/faq",
    type: "website",
    images: [
      {
        url: "/images/hero-og.webp",
        width: 1200,
        height: 630,
        alt: "Humaiddan Stores Wholesale Fashion FAQ",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Frequently Asked Questions | Humaiddan Stores",
    description:
      "Wholesale bundles, PatPat bales, bank transfer, shop pickup and nationwide delivery from Abule Egba, Lagos.",
    images: ["/images/hero-og.webp"],
  },
};

const FAQ_CATEGORIES = [
  {
    id: "orders",
    title: "Orders & Pricing",
    description: "Bundles, per-piece pricing, stock categories, and account tiers.",
    items: [
      {
        q: "How do wholesale orders work on Humaiddan Stores?",
        a: "Every product is packed in wholesale bundles ready for boutique owners, online vendors, and resellers. Add your desired bundles to cart, submit your bank transfer receipt at checkout, and our warehouse team confirms payment before packing and dispatching your order.",
        link: { label: "Browse all products", href: "/shop" },
      },
      {
        q: "What is the bundle size and minimum order?",
        a: "Most items are packed in 10-piece wholesale bundles with a minimum order of 1 bundle. Every product page displays both the full bundle total and the price per piece upfront so you can calculate your resale profit before adding to cart.",
      },
      {
        q: "What fashion categories do you stock?",
        a: "We supply 100% brand-new PatPat wholesale bundles and bales, cotton ladies polo shirts, night wears, children mix wears, Amazon ladies wears, ladies dresses, ladies wear, men's wear, adult jeans, unisex vintage shirts, unisex round necks, bags, and shoes from Humaiddan Stores Shop.",
        link: { label: "About our stock", href: "/about" },
      },
      {
        q: "Where can I buy PatPat, wholesale ladies polo, and bulk night wears in Nigeria?",
        a: "You can order brand new PatPat bales, wholesale ladies polo shirts, and satin or cotton night wears directly from Humaiddan Stores Shop at 89 Ekoro Road, Abule Egba, Lagos, or online at humaiddanstore.com with nationwide delivery to all 36 states.",
        link: { label: "Browse all stock", href: "/shop" },
      },
      {
        q: "What is the difference between Standard Buyer, Distributor, and Premium Distributor?",
        a: "All products already ship at wholesale rates for standard buyers. Approved Distributors unlock deeper volume discounts below standard rates, and Premium Distributors receive priority allocation plus an extra 8% off trade tiers.",
      },
    ],
  },
  {
    id: "payment",
    title: "Payment & Verification",
    description: "Official bank transfer details, receipt uploads, and confirmation timing.",
    items: [
      {
        q: "How do I pay for my order?",
        a: `We accept direct bank transfer to our official business account: ${STORE_INFO.bankAccount.bankName}, Account Name: ${STORE_INFO.bankAccount.accountName}, Account Number: ${STORE_INFO.bankAccount.accountNumber}. Always confirm the account name before sending money.`,
      },
      {
        q: "How do I upload my payment receipt?",
        a: "At checkout you can upload a photo or PDF of your transfer receipt (maximum 2 MB). It uploads securely with a live progress bar, and once submitted you can always view your uploaded receipts inside your Dashboard under Uploads.",
      },
      {
        q: "When is my order packed after payment?",
        a: "Nothing is packed or shipped until our team verifies your bank transfer. Verification is completed during weekday business hours (Monday to Friday, 9:00 AM to 6:00 PM WAT), and you can track your order status from Placed through Confirmed, Packing, Shipping, and Delivered in your dashboard.",
      },
    ],
  },
  {
    id: "delivery",
    title: "Delivery & Lagos Pickup",
    description: "Shop pickup, Lagos riders, interstate park schedules, and shipping fees.",
    items: [
      {
        q: "What delivery options are available?",
        a: "You can choose free pickup at Humaiddan Stores Shop, a Lagos dispatch rider, interstate park delivery across all 36 states and FCT, or international shipping by quote. Contact our delivery desk for international orders.",
        link: { label: "View full shipping guide", href: "/shipping" },
      },
      {
        q: "When do interstate park deliveries leave Lagos?",
        a: "Interstate park deliveries leave on Tuesdays and Fridays only. Orders confirmed after cutoff are scheduled for the next dispatch day, and you receive your park waybill slip and driver contact on WhatsApp once sent.",
      },
      {
        q: "How are shipping fees calculated and confirmed?",
        a: "Shipping fees depend on your delivery option, parcel size, and destination state. Exact rider or park waybill fees are always confirmed with you before your parcel leaves our warehouse.",
      },
      {
        q: "Where is your shop and what are your opening hours?",
        a: `Our shop is at ${STORE_INFO.address}. We are open ${STORE_INFO.hours}. We are closed on Saturdays and Sundays.`,
        link: { label: "Get directions & contact", href: "/contact" },
      },
    ],
  },
  {
    id: "quality",
    title: "Product Quality & Stock",
    description: "Condition of goods, stock badges, and in-person inspection.",
    items: [
      {
        q: "Are your goods brand-new or thrift (okrika)?",
        a: "Every single item sold by Humaiddan Stores is 100% brand-new stock. We do not sell thrift, okrika, second-hand, or pre-loved clothing.",
      },
      {
        q: "What do the Low Stock and Coming Soon tags mean?",
        a: "A Low Stock badge means inventory is running low (5 bundles or fewer by default, or at that product's configured alert level). Coming Soon items are confirmed restocks on the way and are not yet ready for immediate dispatch.",
      },
      {
        q: "Can I visit your shop to inspect stock before ordering?",
        a: "Yes. Walk into Humaiddan Stores Shop Monday to Friday before 6:00 PM WAT to inspect bundles in person and confirm quantities directly with our team.",
      },
    ],
  },
  {
    id: "distributors",
    title: "Distributors Program",
    description: "How to register as a user, upgrade to distributor, and get listed.",
    items: [
      {
        q: "How do I become a Humaiddan Stores distributor?",
        a: "First register for a normal user account on our website. Once signed in, visit the Upgrade to Distributor page, fill in your business name, contact person, call number, WhatsApp number, state, city, address, and description, and submit for admin approval.",
        link: { label: "Upgrade to distributor", href: "/distributor/apply" },
      },
      {
        q: "Will my store appear on the public Distributors page?",
        a: "Yes. Once an admin accepts your upgrade request, your store is grouped by state on our public Distributors directory so buyers near you can find your address and contact you directly via WhatsApp or phone call.",
        link: { label: "Explore distributors directory", href: "/distributors" },
      },
      {
        q: "Can I update my distributor logo, phone number, or address later?",
        a: "Yes. Approved distributors can upload their business logo (up to 2 MB) and update their WhatsApp number, call number, address, and business description anytime from their dashboard.",
      },
      {
        q: "How long does admin review take?",
        a: "Our team typically reviews distributor upgrade requests within 1 to 2 business days. You will receive an update by email and can track your status inside your dashboard.",
      },
    ],
  },
  {
    id: "account",
    title: "Returns, Reviews & Account",
    description: "Final sale policy, writing reviews, wishlists, and recently viewed items.",
    items: [
      {
        q: "What is your return and refund policy?",
        a: "All goods leave our warehouse in good condition and sales are final. Please confirm bundle counts, styles, and details before paying. Any genuine shortage or transit damage must be reported within 48 hours of delivery with unboxing video or photo proof.",
        link: { label: "Read returns policy", href: "/policies/returns" },
      },
      {
        q: "Who can leave a product review?",
        a: "Only registered users with a verified email address can submit product reviews. Once signed in and verified, you can review products on the product page or directly from your order details inside your dashboard. Reviews go live after admin approval.",
      },
      {
        q: "How are my Wishlist and Recently Viewed items saved?",
        a: "When you are signed in, both your Wishlist and Recently Viewed items are synced directly to your account in our database (not just your browser). You can clear your wishlist anytime, and Recently Viewed tracks your latest 8 unique products in order.",
      },
    ],
  },
];

export default function FaqPage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_CATEGORIES.flatMap((cat) =>
      cat.items.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.a,
        },
      }))
    ),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <FaqDirectory categories={FAQ_CATEGORIES} />
    </>
  );
}
