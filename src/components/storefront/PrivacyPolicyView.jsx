import Link from "next/link";
import { ArrowRight, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { PolicyToc } from "@/components/storefront/PolicyToc";

const TOC = [
  { num: "01", id: "who-we-are", label: "Who We Are" },
  { num: "02", id: "scope", label: "Scope of This Policy" },
  { num: "03", id: "information-we-collect", label: "Information We Collect" },
  { num: "04", id: "how-we-use", label: "How We Use Information & Lawful Bases" },
  { num: "05", id: "cookies", label: "Cookies & Browser Storage" },
  { num: "06", id: "sharing", label: "How We Share Information" },
  { num: "07", id: "international-transfers", label: "International Data Transfers" },
  { num: "08", id: "retention", label: "How Long We Keep Information" },
  { num: "09", id: "security", label: "How We Protect Information" },
  { num: "10", id: "your-rights", label: "Your Privacy Rights" },
  { num: "11", id: "marketing", label: "Marketing & Restock Alerts" },
  { num: "12", id: "children", label: "Children’s Privacy" },
  { num: "13", id: "changes", label: "Changes to This Policy" },
  { num: "14", id: "contact", label: "Contact & Complaints" },
];

const LAWFUL_BASES = [
  {
    purpose: "Create and manage your buyer account",
    data: "Name, email, password (hashed) or Google account ID, profile details, Member ID",
    basis: "Performance of a contract",
  },
  {
    purpose: "Process, verify and deliver orders",
    data: "Order items, totals, contact details, alternative phone, delivery address or motor park, bank transfer receipt",
    basis: "Performance of a contract",
  },
  {
    purpose: "Generate downloadable receipts and invoices",
    data: "Order reference, items, totals, billing and delivery details",
    basis: "Performance of a contract; legal obligation",
  },
  {
    purpose: "Customer support, enquiries and wholesale applications",
    data: "Contact details, business details, messages, order references",
    basis: "Performance of a contract; legitimate interests",
  },
  {
    purpose: "Send transactional emails (order updates, password resets, wholesale decisions)",
    data: "Email address, order details, account status",
    basis: "Performance of a contract; legitimate interests",
  },
  {
    purpose: "Send restock alerts and promotional emails",
    data: "Email address, newsletter subscription record",
    basis: "Consent (withdrawable at any time)",
  },
  {
    purpose: "Measure site traffic and performance (analytics)",
    data: "Page views, referrer, device type, approximate location (via Google Analytics)",
    basis: "Consent / legitimate interests",
  },
  {
    purpose: "Measure and optimise social media & search ads",
    data: "Cookie identifiers, page and order events, hashed email or phone where provided",
    basis: "Consent",
  },
  {
    purpose: "Protect the platform, prevent fraud and rate-limit abuse",
    data: "IP address, authentication sessions, browser metadata, security logs",
    basis: "Legitimate interests; legal obligation",
  },
  {
    purpose: "Keep accounting, tax and audit records, and respond to lawful requests",
    data: "Order, payment verification and transaction records",
    basis: "Legal obligation",
  },
];

const STORAGE_ITEMS = [
  {
    key: "Authentication session",
    type: "Cookie & local storage",
    purpose: "Keeps you signed in securely and caches basic account profile details for fast rendering.",
    duration: "Session / until sign-out",
  },
  {
    key: "Cookie preference record",
    type: "Local storage",
    purpose: "Remembers your cookie and privacy preferences.",
    duration: "Up to 12 months",
  },
  {
    key: "Cart & wishlist storage",
    type: "Local storage",
    purpose: "Saves items in your cart, applied promo code, and bookmarked wishlist items.",
    duration: "Until cleared or order placed",
  },
  {
    key: "Recently viewed storage",
    type: "Local storage",
    purpose: "Tracks recently viewed products for faster browsing.",
    duration: "Until cleared",
  },
  {
    key: "Checkout progress",
    type: "Session storage",
    purpose: "Preserves your active checkout step and entered delivery details on page refresh.",
    duration: "Current browser tab",
  },
  {
    key: "Analytics & ad cookies (optional)",
    type: "First- & third-party cookies",
    purpose: "Measures traffic (Google Analytics) and social media or search advertising performance.",
    duration: "Up to 2 years",
  },
];

const RETENTION_ITEMS = [
  {
    category: "Account profile & saved addresses",
    duration: "While your account is active, then up to 12 months after closure unless required longer by law.",
  },
  {
    category: "Orders, invoices & payment records",
    duration:
      "Up to 7 years after the order to satisfy Nigerian accounting, tax (FIRS), and statutory audit obligations (CAMA).",
  },
  {
    category: "Uploaded bank transfer receipts",
    duration: "Stored privately in authenticated cloud storage for payment verification and up to 7 years for audit records.",
  },
  {
    category: "Contact enquiries & wholesale applications",
    duration: "Up to 24 months after the enquiry or application closes.",
  },
  {
    category: "Product reviews & public feedback",
    duration: "While published, or until you ask us to remove them.",
  },
  {
    category: "Newsletter & restock alert subscriptions",
    duration: "Until you unsubscribe, then up to 12 months to honour your opt-out.",
  },
  {
    category: "Refresh tokens & security logs",
    duration: "Refresh tokens expire automatically after 7 days; security logs kept up to 12 months unless under investigation.",
  },
];

function SectionHeading({ num, id, title }) {
  return (
    <h2
      id={id}
      className="flex scroll-mt-28 items-baseline gap-3 font-display text-xl font-semibold tracking-[-0.02em] text-[#0D1A3D] sm:text-[1.35rem]"
    >
      <span className="font-mono text-xs font-bold tracking-[0.06em] text-[#9A7A2E]">
        {num}
      </span>
      <span>{title}</span>
    </h2>
  );
}

export function PrivacyPolicyView() {
  return (
    <div className="bg-[#F5F6F8]">
      <PageHeroBanner
        eyebrow="Legal · Privacy & Trust"
        title="PRIVACY POLICY."
        description="How Humaiddan Stores collects, uses, shares and protects personal information, and your rights under the Nigeria Data Protection Act 2023 (NDPA)."
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: "Privacy Policy" },
        ]}
      />

      {/* Metadata Bar */}
      <div className="border-b border-gray-200 bg-white">
        <div className="site-container flex flex-wrap items-center gap-x-6 gap-y-2 py-3.5 text-xs text-gray-600">
          <span>
            <strong className="text-[#0D1A3D]">Last updated:</strong> 25 December 2026
          </span>
          <span className="hidden h-3 w-px bg-gray-300 sm:inline-block" aria-hidden="true" />
          <span>
            <strong className="text-[#0D1A3D]">Version:</strong> 1.0
          </span>
          <span className="hidden h-3 w-px bg-gray-300 sm:inline-block" aria-hidden="true" />
          <span>
            <strong className="text-[#0D1A3D]">Controller:</strong> {STORE_INFO.name}
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200/80">
            <ShieldCheck className="size-3.5" aria-hidden="true" />
            <span>NDPA 2023 Compliant</span>
          </span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="site-container py-10 md:py-16">
        <div className="grid items-start gap-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-12">
          {/* Sticky Table of Contents */}
          <PolicyToc items={TOC} ariaLabel="Privacy policy sections" />

          {/* Editorial Policy Document */}
          <article className="space-y-10">
            {/* Intro Summary Card */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-[14.5px] leading-[1.8] text-gray-700 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-8">
              <p>
                This Privacy Policy explains what personal information we collect when you visit{" "}
                <strong className="text-[#0D1A3D]">{STORE_INFO.website}</strong>, create an
                account, place an order, upload a payment receipt, apply for wholesale pricing,
                contact us, submit a review, or subscribe to restock alerts - and how we use and
                protect it.
              </p>
              <p className="mt-4">
                We are committed to handling your information lawfully, fairly and transparently
                in line with the{" "}
                <strong className="text-[#0D1A3D]">Nigeria Data Protection Act 2023 (NDPA)</strong>{" "}
                and the guidance of the{" "}
                <strong className="text-[#0D1A3D]">
                  Nigeria Data Protection Commission (NDPC)
                </strong>
                .
              </p>
            </div>

            {/* Policy Sections Container */}
            <div className="space-y-11 rounded-2xl border border-[#E5E7EB] bg-white p-6 text-[14px] leading-[1.8] text-gray-600 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-9">
              {/* 01 */}
              <section className="space-y-3">
                <SectionHeading num="01" id="who-we-are" title="Who We Are" />
                <p>
                  {STORE_INFO.name} (“we”, “us” or “our”) is the data controller responsible for
                  the personal information described in this policy.
                </p>
                <p>
                  Our warehouse and business address is{" "}
                  <strong className="text-gray-900">
                    No 89, Transformer Agbelekale, Ekoro road, Abule Egba, Lagos State, Nigeria
                  </strong>{" "}
                  (open Monday to Friday, 9:00 AM to 6:00 PM WAT). For privacy enquiries, email{" "}
                  <a
                    href={`mailto:${STORE_INFO.email}?subject=Privacy%20request`}
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                  >
                    {STORE_INFO.email}
                  </a>{" "}
                  or call{" "}
                  <a href="tel:+2349064657602" className="font-medium text-[#0D1A3D] tabular-nums">
                    0906 465 7602
                  </a>{" "}
                  (Call &amp; WhatsApp) or{" "}
                  <a href="tel:+2349033094913" className="font-medium text-[#0D1A3D] tabular-nums">
                    0903 309 4913
                  </a>{" "}
                  (Call &amp; WhatsApp).
                </p>
              </section>

              {/* 02 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="02" id="scope" title="Scope of This Policy" />
                <p>
                  This policy applies to our website and the services we provide through it,
                  including browsing, buyer accounts, order placement, bank transfer confirmation,
                  PDF receipt and invoice generation, warehouse pickup, Lagos dispatch and
                  interstate park delivery, wholesale applications, reviews, contact messages,
                  restock alert newsletters, and customer support.
                </p>
                <p>
                  Our store is intended for adult buyers, resellers, and boutique owners aged 18
                  and over. It is not directed at children, and we do not knowingly collect
                  personal information from children.
                </p>
                <p>
                  Our website may link to third-party services such as WhatsApp, Instagram,
                  Facebook, TikTok, Telegram, Google Maps, optional Google Sign-In, and delivery
                  partners. Those services have their own privacy policies, and this policy does
                  not cover them.
                </p>
              </section>

              {/* 03 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="03" id="information-we-collect" title="Information We Collect" />
                <p>
                  We collect information you provide directly, information generated when you use
                  the store, and limited technical information collected automatically:
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-[#C9A24B]">
                  <li>
                    <strong className="text-gray-900">Account information:</strong> first and last
                    name, email address, hashed password (never stored in plain text), optional
                    Google Sign-In identifier and profile photo, permanent Member ID, phone
                    number, and optional business or boutique name.
                  </li>
                  <li>
                    <strong className="text-gray-900">Order and delivery information:</strong>{" "}
                    products, bundle sizes, quantities, order totals and status, contact name,
                    email, primary and optional alternative phone numbers, delivery method
                    (Abule Egba pickup, Lagos dispatch, or interstate park delivery dispatched
                    Tuesdays &amp; Fridays), delivery address or preferred motor park / waybill
                    destination, and optional delivery notes.
                  </li>
                  <li>
                    <strong className="text-gray-900">Payment confirmation information:</strong>{" "}
                    the payment receipt image or PDF you upload for a bank transfer, transfer
                    reference name, amount, date, and verification notes.{" "}
                    <strong className="text-gray-900">
                      We do not collect card numbers, card PINs, CVVs, BVNs, NINs, online
                      banking passwords, or one-time passcodes (OTPs).
                    </strong>
                  </li>
                  <li>
                    <strong className="text-gray-900">Wholesale applications:</strong> business
                    name, contact person, phone, email, location, sales channel, preferred
                    categories, and estimated monthly budget.
                  </li>
                  <li>
                    <strong className="text-gray-900">Communications &amp; reviews:</strong>{" "}
                    messages submitted via our contact form, product reviews and ratings,
                    newsletter email addresses, and support conversations (including receipts or
                    unboxing clips you choose to share with our WhatsApp desk, which is operated
                    by Meta under its own privacy terms).
                  </li>
                  <li>
                    <strong className="text-gray-900">Technical &amp; usage information:</strong>{" "}
                    IP address, browser and device type, pages viewed, referring page,
                    approximate location derived from IP, security logs, and - where permitted -
                    analytics and advertising measurement data described in our{" "}
                    <Link
                      href="/policies/cookies"
                      className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                    >
                      Cookie Policy
                    </Link>
                    .
                  </li>
                </ul>
              </section>

              {/* 04 */}
              <section className="space-y-4 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="04"
                  id="how-we-use"
                  title="How We Use Information and Our Lawful Bases"
                />
                <p>
                  Under Section 25 of the Nigeria Data Protection Act 2023 (NDPA), we must rely
                  on a recognised lawful basis before processing personal information. The table
                  below explains why we use your information and the basis we rely on (including
                  meeting Nigerian tax and accounting obligations where required by law):
                </p>
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full min-w-[600px] border-collapse text-left text-[13px]">
                    <thead className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase tracking-[0.06em] text-gray-600">
                      <tr>
                        <th className="px-4 py-3">Purpose</th>
                        <th className="px-4 py-3">What we use</th>
                        <th className="px-4 py-3">Lawful basis</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {LAWFUL_BASES.map((row) => (
                        <tr key={row.purpose} className="align-top">
                          <td className="px-4 py-3 font-medium text-gray-900">{row.purpose}</td>
                          <td className="px-4 py-3 text-gray-600">{row.data}</td>
                          <td className="px-4 py-3 text-gray-700">{row.basis}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[13px]">
                  Where we rely on legitimate interests, we ensure processing is necessary for our
                  store operations and does not override your rights. You may object to processing
                  based on legitimate interests at any time using the contact details below.
                </p>
              </section>

              {/* 05 */}
              <section className="space-y-4 border-t border-gray-100 pt-9">
                <SectionHeading num="05" id="cookies" title="Cookies and Browser Storage" />
                <p>
                  We use strictly necessary cookies and browser storage to keep the store working
                  reliably, and we use optional analytics (such as Google Analytics) and
                  advertising measurement tools to understand site performance and measure social
                  media campaigns.
                </p>
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full min-w-[580px] border-collapse text-left text-[13px]">
                    <thead className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase tracking-[0.06em] text-gray-600">
                      <tr>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Purpose</th>
                        <th className="px-4 py-3">Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {STORAGE_ITEMS.map((item) => (
                        <tr key={item.key} className="align-top">
                          <td className="px-4 py-3 font-medium text-[#0D1A3D]">
                            {item.key}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                            {item.type}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{item.purpose}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                            {item.duration}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[13px]">
                  If we introduce optional analytics or advertising cookies in the future, we will
                  update this policy and ask for your consent before enabling them. For the full
                  breakdown of browser storage keys and controls, see our{" "}
                  <Link
                    href="/policies/cookies"
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                  >
                    Cookie Policy
                  </Link>
                  .
                </p>
              </section>

              {/* 06 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="06" id="sharing" title="How We Share Information" />
                <p>
                  We do not sell your personal information. We share it only with trusted service
                  providers who help us operate Humaiddan Stores, strictly as needed:
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-[#C9A24B]">
                  <li>
                    <strong className="text-gray-900">
                      Hosting, database &amp; authentication providers:
                    </strong>{" "}
                    secure cloud infrastructure providers that host the website, run our store
                    services, and maintain accounts and orders.
                  </li>
                  <li>
                    <strong className="text-gray-900">Media &amp; receipt storage:</strong>{" "}
                    cloud content delivery services used to display product photography and store
                    uploaded payment receipts privately.
                  </li>
                  <li>
                    <strong className="text-gray-900">Transactional email delivery:</strong>{" "}
                    email service providers used to send order updates, password resets, and
                    wholesale application notifications.
                  </li>
                  <li>
                    <strong className="text-gray-900">Analytics provider:</strong> web analytics
                    and performance monitoring services (such as Google Analytics) to help us
                    understand page usage and site speed.
                  </li>
                  <li>
                    <strong className="text-gray-900">
                      Advertising &amp; social media partners:
                    </strong>{" "}
                    platforms used to measure campaign performance through browser pixels and
                    server-side conversion events. Where an email or phone number is included for
                    matching, it is cryptographically hashed before transmission.
                  </li>
                  <li>
                    <strong className="text-gray-900">
                      Optional sign-in, fonts, messaging &amp; maps:
                    </strong>{" "}
                    third-party sign-in if you choose it, web font delivery, map links when you
                    open our warehouse location, and messaging channels (such as WhatsApp) when
                    you contact our desks directly.
                  </li>
                  <li>
                    <strong className="text-gray-900">Banking &amp; delivery partners:</strong>{" "}
                    our banking partner to verify incoming transfers, and Lagos dispatch riders
                    or interstate motor park drivers (dispatched Tuesdays &amp; Fridays only) who
                    receive only the name, phone number, and destination needed to deliver your
                    order and issue waybills.
                  </li>
                  <li>
                    <strong className="text-gray-900">Legal advisers &amp; authorities:</strong>{" "}
                    accountants, auditors, lawyers, regulators, or courts when required to comply
                    with applicable law or protect rights and safety.
                  </li>
                  <li>
                    <strong className="text-gray-900">Business transfer:</strong> if we sell or
                    reorganise all or part of our business, information may transfer to the
                    successor subject to this policy and applicable law.
                  </li>
                </ul>
              </section>

              {/* 07 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="07"
                  id="international-transfers"
                  title="International Data Transfers"
                />
                <p>
                  Some of our service providers - including our cloud hosting, database, media
                  storage, email delivery, and optional Google Sign-In providers - operate outside
                  Nigeria. In line with Part VIII (Sections 41–43) of the NDPA 2023, where
                  personal information is transferred outside Nigeria, we take required steps to
                  safeguard it, including relying on reputable processors, encryption in transit
                  and at rest, and contractual data-protection terms. Contact us if you would
                  like more details on these safeguards.
                </p>
              </section>

              {/* 08 */}
              <section className="space-y-4 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="08"
                  id="retention"
                  title="How Long We Keep Information"
                />
                <p>
                  We keep personal information only as long as necessary for the purposes above,
                  including legal, accounting, security, and dispute-resolution requirements:
                </p>
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full min-w-[520px] border-collapse text-left text-[13px]">
                    <thead className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase tracking-[0.06em] text-gray-600">
                      <tr>
                        <th className="px-4 py-3">Information</th>
                        <th className="px-4 py-3">Typical retention</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {RETENTION_ITEMS.map((item) => (
                        <tr key={item.category} className="align-top">
                          <td className="px-4 py-3 font-medium text-gray-900">
                            {item.category}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{item.duration}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 09 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="09" id="security" title="How We Protect Information" />
                <p>
                  We use appropriate technical and organisational measures to protect personal
                  information against unauthorised access, loss, misuse, and alteration. These
                  include encrypted connections (HTTPS), strong password hashing, secure session
                  management, role-based admin permissions, server-side order verification, and
                  restricted private access for uploaded payment receipts.
                </p>
                <p>
                  PDF order receipts and invoices are generated directly inside your browser from
                  your authenticated order record. No online system is completely immune to risk;
                  in accordance with Section 40 of the NDPA 2023, if we become aware of a
                  personal data breach likely to risk your rights and freedoms, we will take
                  steps to contain it, notify the{" "}
                  <strong className="text-gray-900">
                    Nigeria Data Protection Commission (NDPC) within 72 hours
                  </strong>{" "}
                  where required, and inform affected buyers without undue delay where the risk
                  is high.
                </p>
              </section>

              {/* 10 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="10" id="your-rights" title="Your Privacy Rights" />
                <p>Under the NDPA, subject to applicable exceptions, you have the right to:</p>
                <ul className="list-disc space-y-1.5 pl-5 marker:text-[#C9A24B]">
                  <li>Be informed about how we collect and use your information.</li>
                  <li>Request access to, and a copy of, the personal information we hold about you.</li>
                  <li>Request correction of inaccurate or incomplete information.</li>
                  <li>Request deletion of your information where no lawful reason exists to keep it.</li>
                  <li>Restrict or object to processing based on legitimate interests.</li>
                  <li>Request portability of information you provided in a structured format.</li>
                  <li>Withdraw consent for restock alerts or marketing emails at any time.</li>
                  <li>Complain to the Nigeria Data Protection Commission (NDPC).</li>
                </ul>
                <p>
                  To exercise any of these rights, visit{" "}
                  <Link
                    href="/dashboard"
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                  >
                    Account Dashboard → Privacy &amp; Data
                  </Link>{" "}
                  or email{" "}
                  <a
                    href={`mailto:${STORE_INFO.email}?subject=Privacy%20request`}
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                  >
                    {STORE_INFO.email}
                  </a>{" "}
                  with the subject <strong className="text-gray-900">“Privacy request”</strong>.
                  Please include your registered email and (if applicable) order reference or
                  Member ID so we can verify your identity before sharing records. Ordinary
                  requests are handled free of charge, and we aim to respond within{" "}
                  <strong className="text-gray-900">30 days</strong>.
                </p>
              </section>

              {/* 11 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="11"
                  id="marketing"
                  title="Marketing Communications & Restock Alerts"
                />
                <p>
                  We only send new-stock promos and restock alert emails when you actively opt in
                  - for example from our footer signup or your account’s{" "}
                  <strong className="text-gray-900">Notifications</strong> tab.
                </p>
                <p>
                  Transactional emails (such as order confirmations, transfer updates, password
                  resets, and wholesale application decisions) are kept separate and are necessary
                  to operate your account and fulfil orders. You can unsubscribe from marketing or
                  restock emails at any time by replying or emailing{" "}
                  <a
                    href={`mailto:${STORE_INFO.email}?subject=Unsubscribe`}
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4"
                  >
                    {STORE_INFO.email}
                  </a>
                  . If you join our optional Telegram restock channel (
                  <a
                    href="https://t.me/Humaiddan"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4"
                  >
                    t.me/Humaiddan
                  </a>
                  ), you can mute or leave it anytime directly in Telegram.
                </p>
              </section>

              {/* 12 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="12" id="children" title="Children’s Privacy" />
                <p>
                  Our store is intended for adult buyers aged 18 and over. We do not knowingly
                  collect personal information from children. If you believe a child has submitted
                  information to us, please contact us and we will remove it promptly.
                </p>
              </section>

              {/* 13 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="13" id="changes" title="Changes to This Policy" />
                <p>
                  We may update this Privacy Policy as our services, technology, or legal
                  obligations evolve. When we do, we will publish the updated version here with a
                  revised “Last updated” date and version number. For material changes, we will
                  take reasonable steps to notify registered buyers.
                </p>
              </section>

              {/* 14 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="14" id="contact" title="Contact and Complaints" />
                <p>
                  For questions, privacy requests, or complaints about how we handle personal
                  information, contact <strong className="text-gray-900">{STORE_INFO.name}</strong>{" "}
                  at{" "}
                  <a
                    href={`mailto:${STORE_INFO.email}`}
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4"
                  >
                    {STORE_INFO.email}
                  </a>
                  , on <span className="tabular-nums">0906 465 7602</span> /{" "}
                  <span className="tabular-nums">0903 309 4913</span>, or at No 89, Transformer
                  Agbelekale, Ekoro road, Abule Egba, Lagos State, Nigeria.
                </p>
                <p>
                  If you are not satisfied with our response, you may lodge a complaint with the
                  Nigeria Data Protection Commission (NDPC) at{" "}
                  <a
                    href="https://ndpc.gov.ng"
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4"
                  >
                    www.ndpc.gov.ng
                  </a>
                  .
                </p>
              </section>
            </div>

            {/* Bottom Contact & Related Documents */}
            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl bg-[#0D1A3D] p-6 text-white">
                <h2 className="font-display text-lg font-semibold">Questions or Requests?</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                  Contact {STORE_INFO.name} and we will help with your order, your data, or any
                  question about this document.
                </p>
                <div className="mt-4 space-y-2 text-xs text-white/90">
                  <a
                    href={`mailto:${STORE_INFO.email}`}
                    className="flex items-center gap-2 hover:text-[#EAD08B]"
                  >
                    <Mail className="size-3.5 shrink-0 text-[#EAD08B]" />
                    <span>{STORE_INFO.email}</span>
                  </a>
                  <p className="flex items-center gap-2 tabular-nums">
                    <Phone className="size-3.5 shrink-0 text-[#EAD08B]" />
                    <span>0906 465 7602 · 0903 309 4913</span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#EAD08B]" />
                    <span>
                      No 89, Transformer Agbelekale, Ekoro road, Abule Egba, Lagos State, Nigeria
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB] bg-white p-6">
                <div>
                  <h2 className="font-display text-base font-semibold text-[#0D1A3D]">
                    Related Documents
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Review our trading terms, final sale policy, and shipping schedule.
                  </p>
                </div>
                <div className="mt-5 flex flex-col gap-2">
                  {[
                    { label: "Cookie Policy", href: "/policies/cookies" },
                    { label: "Terms & Conditions", href: "/policies/terms" },
                    { label: "Final Sale & Returns Policy", href: "/policies/returns" },
                    { label: "Shipping & Delivery Guide", href: "/shipping" },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]/40 hover:bg-[#EEF1F7]/60"
                    >
                      <span>{item.label}</span>
                      <ArrowRight className="size-3.5 text-gray-400" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  );
}
