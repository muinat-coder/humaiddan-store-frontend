import Link from "next/link";
import { ArrowRight, FileText, Mail, MapPin, Phone } from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { PolicyToc } from "@/components/storefront/PolicyToc";

const TOC = [
  { num: "01", id: "about", label: "About Us" },
  { num: "02", id: "eligibility", label: "Eligibility and Accounts" },
  { num: "03", id: "products", label: "Products, Packs and Availability" },
  { num: "04", id: "orders", label: "Orders and Acceptance" },
  { num: "05", id: "prices-payment", label: "Prices and Payment" },
  { num: "06", id: "delivery", label: "Delivery and Pick-up" },
  { num: "07", id: "returns", label: "Returns, Exchanges and Refunds" },
  { num: "08", id: "reviews-content", label: "Reviews and User Content" },
  { num: "09", id: "acceptable-use", label: "Acceptable Use" },
  { num: "10", id: "intellectual-property", label: "Intellectual Property" },
  { num: "11", id: "third-parties", label: "Third-Party Services and Links" },
  { num: "12", id: "disclaimers", label: "Disclaimers" },
  { num: "13", id: "liability", label: "Limitation of Liability" },
  { num: "14", id: "indemnity", label: "Indemnity" },
  { num: "15", id: "governing-law", label: "Governing Law and Disputes" },
  { num: "16", id: "changes", label: "Changes to These Terms" },
  { num: "17", id: "general", label: "General" },
  { num: "18", id: "contact", label: "Contact Us" },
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

export function TermsOfServiceView() {
  return (
    <div className="bg-[#F5F6F8]">
      <PageHeroBanner
        eyebrow="Legal · Terms & Conditions"
        title="TERMS OF SERVICE."
        description="The terms that apply when you browse Humaiddan Stores, create an account, or place a wholesale order with us."
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: "Terms & Conditions" },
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
            <strong className="text-[#0D1A3D]">Operator:</strong> {STORE_INFO.name}
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#EEF1F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-[#0D1A3D]/15">
            <FileText className="size-3.5" aria-hidden="true" />
            <span>Wholesale Trading Terms</span>
          </span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="site-container py-10 md:py-16">
        <div className="grid items-start gap-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-12">
          {/* Sticky Table of Contents */}
          <PolicyToc items={TOC} ariaLabel="Terms of service sections" />

          {/* Editorial Policy Document */}
          <article className="space-y-10">
            {/* Intro Summary Card */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-[14.5px] leading-[1.8] text-gray-700 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-8">
              <p>
                These Terms of Service (“Terms”) are a legal agreement between you and{" "}
                <strong className="text-[#0D1A3D]">{STORE_INFO.name}</strong> (“we”, “us” or
                “our”), the operator of{" "}
                <strong className="text-[#0D1A3D]">{STORE_INFO.website}</strong>. They set out
                the rules for browsing our website, creating an account, applying for wholesale
                access, and placing orders with us.
              </p>
              <p className="mt-4">
                By accessing the site, creating an account, or placing an order, you agree to
                these Terms together with our{" "}
                <Link
                  href="/policies/privacy"
                  className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                >
                  Privacy Policy
                </Link>
                ,{" "}
                <Link
                  href="/policies/cookies"
                  className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                >
                  Cookie Policy
                </Link>
                , and{" "}
                <Link
                  href="/policies/returns"
                  className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                >
                  Final Sale Policy
                </Link>
                . If you do not agree, please do not use the website or place an order.
              </p>
            </div>

            {/* Sections Container */}
            <div className="space-y-11 rounded-2xl border border-[#E5E7EB] bg-white p-6 text-[14px] leading-[1.8] text-gray-600 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-9">
              {/* 01 */}
              <section className="space-y-3">
                <SectionHeading num="01" id="about" title="About Us" />
                <p>
                  {STORE_INFO.name} is a wholesale fashion business operating from{" "}
                  <strong className="text-gray-900">
                    No 89, Transformer Agbelekale, Ekoro road, Abule Egba, Lagos State, Nigeria
                  </strong>
                  . We supply brand-new clothing, dresses, shirts, jeans, and kidswear in
                  wholesale goods to resellers, boutique owners, and business buyers, with
                  warehouse pickup in Lagos and delivery across Nigeria.
                </p>
                <p>
                  Our operating hours are{" "}
                  <strong className="text-gray-900">
                    Monday to Friday, 9:00 AM to 6:00 PM WAT
                  </strong>{" "}
                  (closed Saturdays and Sundays). You can reach us at{" "}
                  <a
                    href={`mailto:${STORE_INFO.email}`}
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                  >
                    {STORE_INFO.email}
                  </a>{" "}
                  or on{" "}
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
                <SectionHeading num="02" id="eligibility" title="Eligibility and Accounts" />
                <p>
                  You must be at least 18 years old and legally capable of entering into a
                  binding contract to create an account or place an order. If you use this site
                  on behalf of a business or boutique, you confirm that you are authorised to
                  bind that business to these Terms.
                </p>
                <p>
                  You are responsible for supplying accurate, current, and complete information
                  when registering, applying for wholesale pricing, or checking out, and for
                  keeping your password and login credentials secure. Please notify us promptly
                  if you suspect unauthorised access to your account.
                </p>
                <p>
                  We may suspend or close an account, decline wholesale applications, cancel
                  orders, or refuse service where we reasonably suspect fraud, abuse, a breach of
                  these Terms, or a legal or security risk.
                </p>
              </section>

              {/* 03 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="03"
                  id="products"
                  title="Products, Packs and Availability"
                />
                <p>
                  Our products are sold as wholesale bundles (typically 10 or 20 pieces per
                  bundle). Bundle counts, minimum order quantities, sizing notes, and available
                  categories are displayed on each product page. Because stock arrives in
                  limited batches and moves quickly, items may sell out or be restocked at any
                  time. Placing an item in your cart does <strong className="text-gray-900">not</strong>{" "}
                  reserve it until your order is accepted and payment is verified.
                </p>
                <p>
                  We take care to describe and photograph every bundle accurately, though colours
                  may appear slightly different across screens and minor variations in fabric,
                  prints, or measurements can occur between batches. Product photography is for
                  illustration and may include styling accessories not included in the bundle
                  unless stated otherwise.
                </p>
                <p>
                  If an item becomes unavailable after you order, or if we identify a pricing or
                  listing error, we will contact you to offer a substitute, adjust the order, or
                  refund any payment received for the affected item.
                </p>
              </section>

              {/* 04 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="04" id="orders" title="Orders and Acceptance" />
                <p>
                  When you submit an order at checkout, you are making an offer to purchase the
                  selected products. Your order is only accepted once we verify your bank transfer
                  and send a confirmation update in your account dashboard or by email. We may
                  decline or cancel an order where stock is unavailable, payment cannot be
                  confirmed, the order appears fraudulent, or there is a clear pricing error.
                </p>
                <p>
                  Please carefully verify your selected products, quantities, primary and
                  alternative phone numbers, email address, delivery method, and delivery
                  address or motor park before placing your order. Contact our Sales Desk as
                  soon as possible if you need to request a change; we cannot guarantee
                  amendments once an order is packed or dispatched.
                </p>
              </section>

              {/* 05 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="05" id="prices-payment" title="Prices and Payment" />
                <p>
                  All prices are shown in Nigerian Naira (₦). The total displayed at checkout
                  represents the amount payable for the goods (after any applicable tier pricing
                  or validated promo code). Prices and promotional offers may change before an
                  order is accepted, but changes will not affect orders we have already accepted
                  and confirmed.
                </p>
                <div className="rounded-xl border border-[#0D1A3D]/15 bg-[#EEF1F7]/60 p-4 text-[13.5px] text-gray-800">
                  <p className="font-semibold text-[#0D1A3D]">Official Bank Transfer Account</p>
                  <p className="mt-1.5">
                    Bank: <strong>{STORE_INFO.bankAccount.bankName}</strong> · Account Name:{" "}
                    <strong>{STORE_INFO.bankAccount.accountName}</strong> · Account Number:{" "}
                    <strong className="font-mono tracking-wide text-[#0D1A3D]">
                      {STORE_INFO.bankAccount.accountNumber}
                    </strong>
                  </p>
                  <p className="mt-1.5 text-xs text-gray-600">
                    Use your full name as the transfer reference and upload a clear screenshot
                    or PDF receipt at checkout so our team can verify your payment.
                  </p>
                </div>
                <p>
                  Always transfer strictly to the official {STORE_INFO.name} account displayed at
                  checkout. We will <strong className="text-gray-900">never</strong> ask you for
                  your BVN, NIN, card PIN, CVV, online banking password, or one-time passcode
                  (OTP), and we cannot be held responsible for transfers sent to any unofficial
                  account. If you are ever unsure, call or message us on{" "}
                  <span className="tabular-nums">0906 465 7602</span> before making payment.
                </p>
                <p>
                  We may request additional proof to verify a transfer. If a payment is reversed,
                  unconfirmed, or fails bank verification, we may pause, cancel, or recover the
                  affected order.
                </p>
              </section>

              {/* 06 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="06" id="delivery" title="Delivery and Pick-up" />
                <p>At checkout you can choose from three fulfilment options:</p>
                <ul className="list-disc space-y-2 pl-5 marker:text-[#C9A24B]">
                  <li>
                    <strong className="text-gray-900">Warehouse Pick-up (Free):</strong> Collect
                    confirmed orders from Humaiddan Stores Shop during operating hours (Monday
                    to Friday, 9:00 AM to 6:00 PM WAT).
                  </li>
                  <li>
                    <strong className="text-gray-900">Lagos Dispatch Rider:</strong> Available
                    within Lagos. The rider fee is determined by the delivery app and paid
                    directly to the rider upon delivery - it is not included in your bank
                    transfer total for goods.
                  </li>
                  <li>
                    <strong className="text-gray-900">
                      Interstate Park Delivery (Tuesdays &amp; Fridays Only):
                    </strong>{" "}
                    Orders going outside Lagos are dispatched to motor parks strictly on{" "}
                    <strong className="text-gray-900">Tuesdays and Fridays</strong>. The waybill
                    fee is agreed and paid directly to the park driver and is not included in
                    your goods transfer total.
                  </li>
                </ul>
                <p>
                  Dispatch and delivery timelines are estimates and depend on stock readiness,
                  payment confirmation, route schedules, and third-party carriers. We are not
                  liable for delays caused by traffic, weather, transport disruptions, Nigerian
                  public holidays, or events outside our reasonable control, though we will keep
                  you informed and assist with waybill follow-ups.
                </p>
                <p>
                  Risk in the goods passes to you once they are collected by you at our
                  warehouse or handed over to your nominated dispatch rider or interstate motor
                  park driver. Please inspect parcels upon arrival.
                </p>
              </section>

              {/* 07 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="07"
                  id="returns"
                  title="Returns, Exchanges and Refunds"
                />
                <p>
                  Because our products are priced strictly for wholesale resale and inspected
                  before packing, all goods sold in good condition are{" "}
                  <strong className="text-gray-900">final sale</strong>. We do not accept
                  returns or exchanges simply due to a change of mind or ordering the wrong
                  item, except where required by law.
                </p>
                <p>
                  In the rare event that your order arrives with a count shortage, wrong item,
                  transit damage, or genuine defect, please contact our Logistics Desk on
                  WhatsApp (<span className="tabular-nums">0906 465 7602</span>) within{" "}
                  <strong className="text-gray-900">48 hours of receipt</strong> with your order
                  reference and clear unboxing photos or video evidence. After verification, we
                  will arrange an appropriate replacement, adjustment, or refund for the
                  affected items.
                </p>
                <p>
                  Approved refunds are sent back via bank transfer to the originating account
                  once our review is complete (and any return items, if requested, are
                  received). Nothing in this section limits your mandatory statutory rights
                  under the Federal Competition and Consumer Protection Act 2018 (FCCPA) or other
                  applicable Nigerian law.
                </p>
              </section>

              {/* 08 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="08"
                  id="reviews-content"
                  title="Reviews and User Content"
                />
                <p>
                  Where enabled, you may submit ratings, reviews, photos, or feedback about our
                  products and service. You confirm that anything you submit is genuine, your
                  own original content, and is not misleading, unlawful, defamatory, offensive,
                  or infringing on third-party rights.
                </p>
                <p>
                  You grant {STORE_INFO.name} a non-exclusive, royalty-free licence to display,
                  reproduce, and moderate submitted content in connection with operating and
                  promoting the store while it remains published. We may remove content that
                  violates these Terms or our quality guidelines.
                </p>
              </section>

              {/* 09 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="09" id="acceptable-use" title="Acceptable Use" />
                <p>When using our website or services, you must not:</p>
                <ul className="list-disc space-y-1.5 pl-5 marker:text-[#C9A24B]">
                  <li>break any applicable law or encourage others to do so;</li>
                  <li>submit false, abusive, obscene, defamatory, or fraudulent information;</li>
                  <li>impersonate another person or business, or misrepresent your identity;</li>
                  <li>
                    upload forged or altered bank transfer receipts, or place fake or
                    speculative orders;
                  </li>
                  <li>
                    attempt to access another user’s account, scrape the site at scale, probe or
                    bypass security controls, or introduce malicious code;
                  </li>
                  <li>
                    send spam or unsolicited marketing messages to our staff or customers; or
                  </li>
                  <li>interfere with the normal operation or reliability of the website.</li>
                </ul>
              </section>

              {/* 10 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="10"
                  id="intellectual-property"
                  title="Intellectual Property"
                />
                <p>
                  All content on {STORE_INFO.website} - including our name, logo, branding,
                  copy, product photographs, graphics, design elements, and software - belongs
                  to {STORE_INFO.name} or our licensors and is protected by copyright and other
                  intellectual property laws. You may use the site to browse and place orders for
                  your own shopping or business purchasing, but you may not copy, republish,
                  sell, or exploit our site content commercially without our prior written
                  permission.
                </p>
              </section>

              {/* 11 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="11"
                  id="third-parties"
                  title="Third-Party Services and Links"
                />
                <p>
                  Our website integrates with or links to third-party services including cloud
                  hosting, media storage, email delivery, analytics, advertising platforms,
                  optional single sign-on, maps, messaging apps, social media platforms, and
                  independent delivery carriers. We do not control those third-party services,
                  and their own terms and privacy policies apply when you use them. External
                  links are provided for convenience and do not imply endorsement.
                </p>
              </section>

              {/* 12 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="12" id="disclaimers" title="Disclaimers" />
                <p>
                  We strive to keep our website accurate, secure, and accessible, but to the
                  fullest extent permitted by law it is provided on an “as is” and “as
                  available” basis. We do not guarantee uninterrupted or error-free operation, or
                  that every listing, price, or photograph is free of occasional inaccuracies.
                </p>
                <p>
                  Nothing in these Terms excludes or limits any warranty, condition, or
                  statutory right that cannot lawfully be excluded or limited under Nigerian
                  law.
                </p>
              </section>

              {/* 13 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="13" id="liability" title="Limitation of Liability" />
                <p>
                  To the fullest extent permitted by law, {STORE_INFO.name} is not liable for
                  indirect, incidental, special, consequential, or punitive losses, or for loss
                  of profit, revenue, goodwill, business opportunity, or data arising from your
                  use of the website or purchase of our products.
                </p>
                <p>
                  To the fullest extent permitted by law, our total liability for any claim
                  arising out of or relating to an order is limited to the amount you paid to us
                  for the products giving rise to the claim. This limit does not apply to
                  liability that cannot be excluded under law, including fraud, wilful
                  misconduct, death or personal injury caused by negligence, or mandatory
                  statutory rights.
                </p>
              </section>

              {/* 14 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="14" id="indemnity" title="Indemnity" />
                <p>
                  You agree to indemnify and hold harmless {STORE_INFO.name}, its owners, staff,
                  and agents from claims, losses, damages, liabilities, and reasonable legal
                  costs resulting from your breach of these Terms, your misuse of the website,
                  or content you submit, except to the extent caused by our own fault or
                  negligence.
                </p>
              </section>

              {/* 15 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="15"
                  id="governing-law"
                  title="Governing Law and Disputes"
                />
                <p>
                  These Terms and any dispute arising from them or your use of the website are
                  governed by the laws of the{" "}
                  <strong className="text-gray-900">Federal Republic of Nigeria</strong>. The
                  courts of <strong className="text-gray-900">Lagos State, Nigeria</strong> have
                  jurisdiction, without prejudice to any right you may have to bring a claim in
                  another court of competent jurisdiction.
                </p>
                <p>
                  If you have a concern or dispute, please contact us first at{" "}
                  <a
                    href={`mailto:${STORE_INFO.email}`}
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4"
                  >
                    {STORE_INFO.email}
                  </a>{" "}
                  or on WhatsApp so we can work toward a prompt, fair resolution in good faith.
                </p>
              </section>

              {/* 16 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="16" id="changes" title="Changes to These Terms" />
                <p>
                  We may update these Terms periodically to reflect changes in our business,
                  payment processes, delivery schedules, or legal obligations. Updated Terms
                  will appear on this page with a new “Last updated” date and version number.
                  Where changes are significant, we will take reasonable steps to notify
                  registered buyers. The Terms applicable to an order are the version in force
                  when the order is accepted, unless a change is required by law.
                </p>
              </section>

              {/* 17 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="17" id="general" title="General" />
                <p>
                  If any provision of these Terms is held invalid or unenforceable, the
                  remaining provisions remain in full force. Any delay or failure by us to
                  enforce a provision does not waive our right to enforce it later. We may
                  assign our rights and obligations under these Terms as part of a business
                  transfer; you may not assign yours without our prior consent.
                </p>
                <p>
                  Neither party is liable for delays or failures caused by events beyond its
                  reasonable control. Together with our Privacy Policy, Cookie Policy, Final Sale
                  Policy, and Shipping &amp; Delivery Guide, these Terms form the entire
                  agreement between you and {STORE_INFO.name} regarding the website and your
                  orders.
                </p>
              </section>

              {/* 18 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="18" id="contact" title="Contact Us" />
                <p>
                  For questions about these Terms or an order, contact{" "}
                  <strong className="text-gray-900">{STORE_INFO.name}</strong> at{" "}
                  <a
                    href={`mailto:${STORE_INFO.email}`}
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4"
                  >
                    {STORE_INFO.email}
                  </a>
                  , on <span className="tabular-nums">0906 465 7602</span> (Call &amp; WhatsApp)
                  or <span className="tabular-nums">0903 309 4913</span> (Call &amp; WhatsApp), or visit
                  us at No 89, Transformer Agbelekale, Ekoro road, Abule Egba, Lagos State,
                  Nigeria.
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
                    Read our privacy commitments, cookies overview, returns policy, and shipping
                    schedule.
                  </p>
                </div>
                <div className="mt-5 flex flex-col gap-2">
                  {[
                    { label: "Privacy Policy", href: "/policies/privacy" },
                    { label: "Cookie Policy", href: "/policies/cookies" },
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
