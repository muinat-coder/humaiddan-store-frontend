import Link from "next/link";
import { ArrowRight, Cookie, Mail, MapPin, Phone } from "lucide-react";
import { STORE_INFO } from "@/lib/constants";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { PolicyToc } from "@/components/storefront/PolicyToc";

const TOC = [
  { num: "01", id: "what-are-cookies", label: "What Cookies & Storage Are" },
  { num: "02", id: "your-choices", label: "Your Choices & Consent" },
  { num: "03", id: "strictly-necessary", label: "Strictly Necessary Storage" },
  { num: "04", id: "analytics", label: "Analytics (Google Analytics)" },
  { num: "05", id: "marketing", label: "Marketing & Social Media Ads" },
  { num: "06", id: "other-third-parties", label: "Other Third-Party Requests" },
  { num: "07", id: "browser-controls", label: "Managing Cookies in Your Browser" },
  { num: "08", id: "changes-cookies", label: "Changes & Contact" },
];

const NECESSARY_STORAGE = [
  {
    name: "Authentication session",
    type: "Cookie & local storage",
    purpose: "Keeps you signed in securely and caches basic account profile details for faster loading.",
    duration: "Session / until sign-out",
  },
  {
    name: "Cookie preference record",
    type: "Local storage",
    purpose: "Remembers your privacy and cookie choices so we do not repeatedly prompt you.",
    duration: "Up to 12 months",
  },
  {
    name: "Shopping cart",
    type: "Local storage",
    purpose: "Saves items in your cart and any applied promo code between visits.",
    duration: "Until cleared or order placed",
  },
  {
    name: "Wishlist & recently viewed",
    type: "Local storage",
    purpose: "Remembers saved items and recently viewed products for convenient browsing.",
    duration: "Until cleared",
  },
  {
    name: "Checkout progress",
    type: "Session storage",
    purpose: "Retains your active checkout step and entered details if you refresh the page.",
    duration: "Current browser tab",
  },
];

const ANALYTICS_COOKIES = [
  {
    name: "_ga / _ga_*",
    provider: "Google Analytics",
    purpose: "Distinguishes visits and helps us measure traffic, popular categories, and page performance.",
    duration: "Up to 2 years",
  },
];

const MARKETING_COOKIES = [
  {
    name: "_fbp / _fbc (or equivalent)",
    provider: "Advertising & social media partners",
    purpose: "Measures ad performance, attributes clicks from social media or search ads, and avoids duplicate counts.",
    duration: "Up to 3 months",
  },
  {
    name: "Purchase deduplication flag",
    provider: "This site (session storage)",
    purpose: "Prevents the same completed order event from being counted more than once in one tab.",
    duration: "Current browser tab",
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

export function CookiePolicyView() {
  return (
    <div className="bg-[#F5F6F8]">
      <PageHeroBanner
        eyebrow="Legal · Cookies & Tracking"
        title="COOKIE POLICY."
        description="What cookies, local storage and similar technologies Humaiddan Stores uses, why we use them, and how you stay in control."
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: "Cookie Policy" },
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
            <Cookie className="size-3.5" aria-hidden="true" />
            <span>NDPA 2023 Aligned</span>
          </span>
        </div>
      </div>

      <div className="site-container py-10 md:py-16">
        <div className="grid items-start gap-8 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-12">
          {/* Sticky Active Table of Contents */}
          <PolicyToc items={TOC} ariaLabel="Cookie policy sections" />

          {/* Document Body */}
          <article className="space-y-10">
            {/* Intro Summary Card */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 text-[14.5px] leading-[1.8] text-gray-700 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-8">
              <p>
                This Cookie Policy explains how{" "}
                <strong className="text-[#0D1A3D]">{STORE_INFO.name}</strong> uses cookies,
                local storage, session storage, pixels, and similar technologies on{" "}
                <strong className="text-[#0D1A3D]">{STORE_INFO.website}</strong>. It should be
                read together with our{" "}
                <Link
                  href="/policies/privacy"
                  className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                >
                  Privacy Policy
                </Link>{" "}
                and{" "}
                <Link
                  href="/policies/terms"
                  className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4 hover:decoration-[#0D1A3D]"
                >
                  Terms &amp; Conditions
                </Link>
                .
              </p>
              <p className="mt-4">
                We keep the store functioning with strictly necessary storage, and we use
                optional analytics and advertising tools - including Google Analytics and
                social media ad measurement - to improve our store and measure campaigns in
                line with the Nigeria Data Protection Act 2023 (NDPA).
              </p>
            </div>

            <div className="space-y-11 rounded-2xl border border-[#E5E7EB] bg-white p-6 text-[14px] leading-[1.8] text-gray-600 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-9">
              {/* 01 */}
              <section className="space-y-3">
                <SectionHeading
                  num="01"
                  id="what-are-cookies"
                  title="What Cookies and Similar Technologies Are"
                />
                <p>
                  Cookies are small text files placed in your browser by a website. Similar
                  technologies include <strong className="text-gray-900">local storage</strong>{" "}
                  and <strong className="text-gray-900">session storage</strong> (which save
                  data directly inside your browser so your cart and preferences work), as well
                  as web pixels, tags, and server-side conversion events used to measure traffic
                  and advertising effectiveness.
                </p>
                <p>
                  Essential storage is required for core features such as keeping you signed in,
                  remembering items in your cart, and preserving your checkout progress.
                </p>
              </section>

              {/* 02 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="02" id="your-choices" title="Your Choices and Consent" />
                <p>
                  Under the Nigeria Data Protection Act 2023 (NDPA), strictly necessary storage
                  does not require prior consent because the website cannot operate reliably
                  without it.
                </p>
                <p>
                  Where optional analytics and marketing tools are active, our privacy controls
                  allow you to:
                </p>
                <ul className="list-disc space-y-1.5 pl-5 marker:text-[#C9A24B]">
                  <li>
                    <strong className="text-gray-900">Accept All</strong> - allow optional
                    analytics and marketing measurement tools.
                  </li>
                  <li>
                    <strong className="text-gray-900">Reject Non-Essential</strong> - allow only
                    strictly necessary storage.
                  </li>
                  <li>
                    <strong className="text-gray-900">Manage Preferences</strong> - choose
                    separately whether to allow analytics or marketing cookies.
                  </li>
                </ul>
                <p>
                  You can also withdraw consent or adjust cookie storage at any time via your
                  browser settings. Withdrawing consent stops optional tracking on future visits,
                  though it cannot undo measurement that occurred before you withdrew.
                </p>
              </section>

              {/* 03 */}
              <section className="space-y-4 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="03"
                  id="strictly-necessary"
                  title="Strictly Necessary Storage"
                />
                <p>
                  These storage categories are required to keep the store working, maintain your
                  sign-in session, remember your cart, and preserve your preferences. They are
                  always active:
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
                      {NECESSARY_STORAGE.map((row) => (
                        <tr key={row.name} className="align-top">
                          <td className="px-4 py-3 font-medium text-[#0D1A3D]">{row.name}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                            {row.type}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{row.purpose}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                            {row.duration}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* 04 */}
              <section className="space-y-4 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="04"
                  id="analytics"
                  title="Analytics (Google Analytics)"
                />
                <p>
                  We use web analytics - including{" "}
                  <strong className="text-gray-900">Google Analytics</strong> - to understand
                  which pages and product categories are visited, how buyers find our store, and
                  how fast our pages load across mobile and desktop devices. This helps us
                  improve stock curation, navigation, and checkout speed.
                </p>
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full min-w-[580px] border-collapse text-left text-[13px]">
                    <thead className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase tracking-[0.06em] text-gray-600">
                      <tr>
                        <th className="px-4 py-3">Cookie / Identifier</th>
                        <th className="px-4 py-3">Provider</th>
                        <th className="px-4 py-3">Purpose</th>
                        <th className="px-4 py-3">Typical Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {ANALYTICS_COOKIES.map((row) => (
                        <tr key={row.name} className="align-top">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-[#0D1A3D]">
                            {row.name}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                            {row.provider}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{row.purpose}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                            {row.duration}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[13px]">
                  Where optional consent controls are active, analytics scripts load only when
                  enabled. You can also opt out using Google’s browser opt-out add-on or your
                  browser privacy controls.
                </p>
              </section>

              {/* 05 */}
              <section className="space-y-4 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="05"
                  id="marketing"
                  title="Marketing and Social Media Advertising"
                />
                <p>
                  We run advertising campaigns across social media and search platforms. To
                  measure how effective those ads are, we may use browser pixels and server-side
                  conversion events covering actions such as page views, product views, adding
                  to cart, starting checkout, and completing an order.
                </p>
                <p>
                  Where an email address or phone number is included in a server-side conversion
                  event for matching purposes, it is cryptographically hashed (such as with
                  SHA-256) before transmission. Our advertising partners process measurement data
                  under their own privacy policies.
                </p>
                <div className="overflow-x-auto rounded-xl border border-gray-200">
                  <table className="w-full min-w-[580px] border-collapse text-left text-[13px]">
                    <thead className="border-b border-gray-200 bg-gray-50 text-[11px] font-bold uppercase tracking-[0.06em] text-gray-600">
                      <tr>
                        <th className="px-4 py-3">Cookie / Identifier</th>
                        <th className="px-4 py-3">Provider</th>
                        <th className="px-4 py-3">Purpose</th>
                        <th className="px-4 py-3">Typical Duration</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {MARKETING_COOKIES.map((row) => (
                        <tr key={row.name} className="align-top">
                          <td className="px-4 py-3 font-medium text-[#0D1A3D]">{row.name}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-700">
                            {row.provider}
                          </td>
                          <td className="px-4 py-3 text-gray-600">{row.purpose}</td>
                          <td className="whitespace-nowrap px-4 py-3 text-gray-500">
                            {row.duration}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[13px]">
                  External social platforms you visit directly (such as Instagram, Facebook,
                  TikTok, Telegram, or WhatsApp) apply their own cookie and privacy policies
                  once you interact with them outside our site.
                </p>
              </section>

              {/* 06 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="06"
                  id="other-third-parties"
                  title="Other Third-Party Requests"
                />
                <p>
                  Certain service providers receive basic technical information (such as your IP
                  address and browser type) when your device loads site resources, even if they
                  do not set marketing cookies through our site:
                </p>
                <ul className="list-disc space-y-2 pl-5 marker:text-[#C9A24B]">
                  <li>
                    <strong className="text-gray-900">
                      Hosting, database &amp; delivery network:
                    </strong>{" "}
                    cloud infrastructure that delivers the website and securely stores accounts,
                    orders, and enquiries.
                  </li>
                  <li>
                    <strong className="text-gray-900">Media &amp; receipt storage:</strong>{" "}
                    content delivery services used to load product photography and privately
                    store uploaded payment receipts.
                  </li>
                  <li>
                    <strong className="text-gray-900">Email &amp; messaging providers:</strong>{" "}
                    services that deliver transactional order emails and optional customer
                    support chats you initiate.
                  </li>
                  <li>
                    <strong className="text-gray-900">
                      Optional sign-in, web fonts &amp; maps:
                    </strong>{" "}
                    third-party sign-in if you choose it, web font delivery for site typography,
                    and map links when you open our warehouse location.
                  </li>
                </ul>
              </section>

              {/* 07 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading
                  num="07"
                  id="browser-controls"
                  title="Managing Cookies in Your Browser"
                />
                <p>
                  You can block or delete cookies and clear local or session storage at any time
                  in your browser’s privacy settings. Please note that blocking strictly
                  necessary storage may prevent sign-in, your cart, wishlist, or checkout step
                  persistence from working properly.
                </p>
                <p>
                  Because browser menus vary across Chrome, Safari, Edge, and Firefox, check
                  your browser’s help documentation for the latest steps to clear site data or
                  limit third-party cookies.
                </p>
              </section>

              {/* 08 */}
              <section className="space-y-3 border-t border-gray-100 pt-9">
                <SectionHeading num="08" id="changes-cookies" title="Changes and Contact" />
                <p>
                  We may update this Cookie Policy whenever we add or remove tools or when legal
                  requirements change. The updated version will always appear here with a new
                  “Last updated” date and version number.
                </p>
                <p>
                  For questions about cookies or data protection, contact{" "}
                  <strong className="text-gray-900">{STORE_INFO.name}</strong> at{" "}
                  <a
                    href={`mailto:${STORE_INFO.email}`}
                    className="font-medium text-[#0D1A3D] underline decoration-gray-300 underline-offset-4"
                  >
                    {STORE_INFO.email}
                  </a>{" "}
                  or on <span className="tabular-nums">0906 465 7602</span> /{" "}
                  <span className="tabular-nums">0903 309 4913</span>.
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
                    Read our full privacy commitments, terms, and contact details.
                  </p>
                </div>
                <div className="mt-5 flex flex-col gap-2">
                  {[
                    { label: "Privacy Policy", href: "/policies/privacy" },
                    { label: "Terms & Conditions", href: "/policies/terms" },
                    { label: "Contact Us", href: "/contact" },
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
