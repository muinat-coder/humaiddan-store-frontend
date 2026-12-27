"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Clock,
  Landmark,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
  X,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { STORE_INFO } from "@/lib/constants";

const ICON_MAP = {
  orders: ShoppingBag,
  payment: Landmark,
  delivery: Truck,
  quality: Sparkles,
  distributors: Award,
  account: ShieldCheck,
};

const ICON_STYLES = {
  orders: "bg-primary-50 text-primary-500 ring-primary-100",
  payment: "bg-accent-50 text-accent-800 ring-accent-200",
  delivery: "bg-sky-50 text-sky-700 ring-sky-200",
  quality: "bg-secondary-50 text-secondary-500 ring-secondary-100",
  distributors: "bg-amber-50 text-amber-800 ring-amber-200",
  account: "bg-emerald-50 text-emerald-700 ring-emerald-200",
};

export function FaqDirectory({ categories = [] }) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [query, setQuery] = useState("");

  const totalCount = useMemo(
    () => categories.reduce((sum, cat) => sum + cat.items.length, 0),
    [categories]
  );

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .filter((cat) => selectedCategory === "all" || cat.id === selectedCategory)
      .map((cat) => {
        if (!q) return cat;
        const matchedItems = cat.items.filter(
          (item) =>
            item.q.toLowerCase().includes(q) ||
            item.a.toLowerCase().includes(q) ||
            cat.title.toLowerCase().includes(q)
        );
        return { ...cat, items: matchedItems };
      })
      .filter((cat) => cat.items.length > 0);
  }, [categories, selectedCategory, query]);

  const visibleCount = useMemo(
    () => filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [filteredCategories]
  );

  const salesDesk =
    STORE_INFO.whatsappContacts.find((c) => c.id === "goods") ||
    STORE_INFO.whatsappContacts[0];
  const whatsappHref = `${salesDesk.whatsappUrl}?text=${encodeURIComponent(
    "Hello Humaiddan Stores, I have a question that wasn't covered on the FAQ page."
  )}`;

  function clearFilters() {
    setSelectedCategory("all");
    setQuery("");
  }

  return (
    <div className="bg-[#FAF9F7]">
      <PageHeroBanner
        eyebrow="Help Center"
        title="FREQUENT QUESTIONS."
        description="Clear answers on wholesale bundles, brand-new stock, bank transfer verification, Lagos pickup, nationwide park delivery, and becoming a distributor."
        breadcrumbs={[{ label: "Home", href: "/home" }, { label: "FAQ" }]}
      />

      {/* Horizontal Topic Filter Strip */}
      <div className="border-b border-gray-200 bg-white">
        <div className="site-container py-3.5">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`press-scale shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                selectedCategory === "all"
                  ? "border-primary-500 bg-primary-500 text-white"
                  : "border-gray-200 bg-[#FAF9F7] text-primary-950 hover:border-primary-400"
              }`}
            >
              All Topics ({totalCount})
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`press-scale shrink-0 cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-primary-500 bg-primary-500 text-white"
                      : "border-gray-200 bg-[#FAF9F7] text-primary-950 hover:border-primary-400"
                  }`}
                >
                  {cat.title}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Two-Column Layout (Inspired by /shop) */}
      <div className="site-container py-10 md:py-16 lg:py-20">
        <div className="grid items-start gap-8 lg:grid-cols-[290px_1fr] lg:gap-12 xl:gap-16">
          {/* Left Sticky Sidebar */}
          <aside className="space-y-6 lg:sticky lg:top-28">
            {/* Topic Navigation Card */}
            <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
              <div className="border-b border-gray-200/80 px-5 py-4">
                <h2 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-[#0D1A3D]">
                  Browse Topics
                </h2>
              </div>
              <nav aria-label="FAQ topics" className="flex flex-col gap-0.5 p-3">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`group relative flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] leading-snug transition-colors ${
                    selectedCategory === "all"
                      ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                      : "font-medium text-gray-700 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
                  }`}
                >
                  {selectedCategory === "all" && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-[#C9A24B]"
                    />
                  )}
                  <span>All Topics</span>
                  <span className="text-[12px] text-gray-400 tabular-nums">
                    {totalCount}
                  </span>
                </button>
                {categories.map((cat) => {
                  const Icon = ICON_MAP[cat.id] || ShoppingBag;
                  const active = selectedCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategory(cat.id)}
                      className={`group relative flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13.5px] leading-snug transition-colors ${
                        active
                          ? "bg-[#EEF1F7] font-semibold text-[#0D1A3D]"
                          : "font-medium text-gray-700 hover:bg-[#F5F6F8] hover:text-[#0D1A3D]"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-y-2.5 left-0 w-[3px] rounded-full bg-[#C9A24B]"
                        />
                      )}
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`size-4 shrink-0 ${
                            active ? "text-[#0D1A3D]" : "text-gray-400 group-hover:text-[#0D1A3D]"
                          }`}
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span className="truncate">{cat.title}</span>
                      </span>
                      <span
                        className={`text-[12px] tabular-nums ${
                          active ? "font-semibold text-[#0D1A3D]/70" : "text-gray-400"
                        }`}
                      >
                        {cat.items.length}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Direct Support Card */}
            <div className="hidden overflow-hidden rounded-2xl bg-[#0D1A3D] p-6 text-white shadow-[0_18px_40px_-24px_rgba(13,26,61,0.45)] lg:block">
              <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#EAD08B]">
                Need a quick answer?
              </p>
              <h3 className="mt-2.5 font-display text-lg font-bold leading-snug">
                Talk to our Lagos sales desk.
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-white/70">
                Ask about stock availability, shipping quotes, or distributor upgrades.
              </p>

              <div className="mt-5 space-y-2.5">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-500"
                >
                  <WhatsAppIcon className="size-4 shrink-0" />
                  <span>Chat on WhatsApp</span>
                </a>
                <a
                  href={STORE_INFO.phoneHref}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/10"
                >
                  <Phone className="size-3.5 shrink-0 text-[#EAD08B]" aria-hidden="true" />
                  <span>Call {STORE_INFO.phone}</span>
                </a>
              </div>

              <div className="mt-5 space-y-2 border-t border-white/12 pt-4 text-[11.5px] leading-relaxed text-white/65">
                <p className="flex items-start gap-2">
                  <Clock className="mt-0.5 size-3.5 shrink-0 text-[#EAD08B]" aria-hidden="true" />
                  <span>{STORE_INFO.hours}</span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-[#EAD08B]" aria-hidden="true" />
                  <span>Abule Egba, Ekoro Road, Lagos</span>
                </p>
              </div>
            </div>
          </aside>

          {/* Right Main Content Column */}
          <div className="min-w-0 space-y-10">
            {/* Search Bar Toolbar */}
            <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search questions (e.g. delivery, Pat Pat, bank transfer, refund...)"
                  aria-label="Search frequently asked questions"
                  className="h-11 w-full rounded-xl border border-gray-200 bg-[#FAF9F7] pl-10 pr-10 text-sm text-[#0D1A3D] placeholder:text-gray-500 focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-gray-400 hover:bg-gray-200 hover:text-[#0D1A3D]"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              <p
                aria-live="polite"
                className="shrink-0 whitespace-nowrap px-1 text-xs font-medium text-gray-500 tabular-nums"
              >
                {visibleCount === totalCount
                  ? `${totalCount} answers`
                  : `Showing ${visibleCount} of ${totalCount}`}
              </p>
            </div>

            {/* Grouped FAQ Sections */}
            {filteredCategories.length === 0 ? (
              <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
                <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#EEF1F7] text-[#0D1A3D]">
                  <Search className="size-6" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold text-[#0D1A3D]">
                  No matching questions found
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-gray-600">
                  Try another keyword like &ldquo;delivery&rdquo;, &ldquo;bundle&rdquo;, or &ldquo;distributor&rdquo;, or chat with us directly on WhatsApp.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#0D1A3D] bg-white px-5 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#0D1A3D] hover:text-white"
                  >
                    Show all questions
                  </button>
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-emerald-600 px-5 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <WhatsAppIcon className="size-3.5" />
                    <span>Ask on WhatsApp</span>
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-10 sm:space-y-12">
                {filteredCategories.map((cat) => {
                  const Icon = ICON_MAP[cat.id] || ShoppingBag;
                  const iconStyle =
                    ICON_STYLES[cat.id] || "bg-primary-50 text-primary-500 ring-primary-100";

                  return (
                    <section key={cat.id} aria-labelledby={`faq-heading-${cat.id}`}>
                      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                        <div className="flex items-start gap-3.5">
                          <span
                            className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${iconStyle}`}
                          >
                            <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                          </span>
                          <div>
                            <h2
                              id={`faq-heading-${cat.id}`}
                              className="font-display text-xl font-bold tracking-[-0.02em] text-[#0D1A3D] sm:text-2xl"
                            >
                              {cat.title}
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                              {cat.description}
                            </p>
                          </div>
                        </div>
                        <span className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-gray-600 ring-1 ring-inset ring-gray-200 tabular-nums">
                          {cat.items.length} {cat.items.length === 1 ? "question" : "questions"}
                        </span>
                      </div>

                      <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-[0_8px_30px_-24px_rgba(13,26,61,0.16)]">
                        <Accordion type="single" collapsible className="divide-y divide-gray-100">
                          {cat.items.map((item, idx) => (
                            <AccordionItem
                              key={`${cat.id}-${idx}`}
                              value={`${cat.id}-${idx}`}
                              className="border-0 px-5 sm:px-7"
                            >
                              <AccordionTrigger className="py-5 text-left font-display text-[15px] font-semibold leading-snug tracking-[-0.01em] text-[#0D1A3D] hover:text-secondary-500 hover:no-underline sm:py-6 sm:text-[16px]">
                                {item.q}
                              </AccordionTrigger>
                              <AccordionContent className="pb-6 pt-0 text-[14.5px] leading-[1.8] text-gray-600 sm:text-[15px]">
                                <p>{item.a}</p>
                                {item.link && (
                                  <Link
                                    href={item.link.href}
                                    className="group/link mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-primary-500 underline decoration-accent-400 underline-offset-4 transition-colors hover:text-secondary-500"
                                  >
                                    <span>{item.link.label}</span>
                                    <ArrowRight
                                      className="size-3.5 transition-transform duration-150 group-hover/link:translate-x-0.5"
                                      aria-hidden="true"
                                    />
                                  </Link>
                                )}
                              </AccordionContent>
                            </AccordionItem>
                          ))}
                        </Accordion>
                      </div>
                    </section>
                  );
                })}
              </div>
            )}

            {/* Bottom Contact CTA Band (visible on all screens; especially helpful on mobile) */}
            <div className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_14px_38px_-28px_rgba(13,26,61,0.18)] sm:p-9">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="max-w-lg">
                  <p className="font-display text-[11px] font-bold uppercase tracking-[0.14em] text-[#8C6A1D]">
                    Still have a question?
                  </p>
                  <h3 className="mt-2 font-display text-xl font-bold tracking-[-0.02em] text-[#0D1A3D] sm:text-2xl">
                    We&apos;re happy to help before you order.
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">
                    Reach us on WhatsApp or visit Humaiddan Stores Shop on weekdays ({STORE_INFO.hours}).
                  </p>
                </div>
                <div className="flex shrink-0 flex-col gap-2.5 sm:flex-row">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    className="press-scale inline-flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-600 px-6 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                  >
                    <WhatsAppIcon className="size-4" />
                    <span>WhatsApp Us</span>
                  </a>
                  <Link
                    href="/contact"
                    className="press-scale inline-flex h-11 items-center justify-center gap-2 rounded-full border border-[#0D1A3D] bg-white px-6 text-xs font-semibold text-[#0D1A3D] transition-colors hover:bg-[#0D1A3D] hover:text-white"
                  >
                    <span>Contact Page</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
