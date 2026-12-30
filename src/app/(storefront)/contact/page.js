"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin, Phone, Send } from "lucide-react";
import { toast } from "sonner";
import { STORE_INFO } from "@/lib/constants";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { BankDetailsCard } from "@/components/shared/BankDetailsCard";
import { CopyButton } from "@/components/shared/CopyButton";
import { Eyebrow } from "@/components/shared/Eyebrow";
import { StoreLocationMap } from "@/components/storefront/StoreLocationMap";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { FormSuccessState } from "@/components/ui/form-success-state";
import { Input, Textarea } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";

function InstagramSolid({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </svg>
  );
}

function FacebookSolid({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M22.675 0H1.325C.593 0 0 .593 0 1.325v21.351C0 23.407.593 24 1.325 24H12.82v-9.294H9.692v-3.622h3.128V8.413c0-3.1 1.893-4.788 4.659-4.788 1.325 0 2.463.099 2.795.143v3.24l-1.918.001c-1.504 0-1.795.715-1.795 1.763v2.313h3.587l-.467 3.622h-3.12V24h6.116c.73 0 1.323-.593 1.323-1.325V1.325C24 .593 23.407 0 22.675 0z" />
    </svg>
  );
}

function TikTokSolid({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
    </svg>
  );
}

function TelegramSolid({ className }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
    </svg>
  );
}

const SOCIAL_ICONS = {
  Instagram: InstagramSolid,
  Facebook: FacebookSolid,
  TikTok: TikTokSolid,
  Telegram: TelegramSolid,
};

const SOCIAL_STYLES = {
  Instagram: {
    badge:
      "bg-gradient-to-tr from-[#F58529]/12 via-[#DD2A7B]/12 to-[#8134AF]/12 text-[#C13584] ring-1 ring-[#DD2A7B]/20 group-hover:from-[#F58529] group-hover:via-[#DD2A7B] group-hover:to-[#8134AF] group-hover:text-white group-hover:ring-transparent",
    rowHover: "hover:border-[#DD2A7B]/45",
    titleHover: "group-hover:text-[#C13584]",
    arrowHover: "group-hover:text-[#C13584]",
  },
  Facebook: {
    badge:
      "bg-[#1877F2]/10 text-[#1877F2] ring-1 ring-[#1877F2]/20 group-hover:bg-[#1877F2] group-hover:text-white group-hover:ring-transparent",
    rowHover: "hover:border-[#1877F2]/45",
    titleHover: "group-hover:text-[#1877F2]",
    arrowHover: "group-hover:text-[#1877F2]",
  },
  TikTok: {
    badge:
      "bg-gray-900/8 text-gray-900 ring-1 ring-gray-900/15 group-hover:bg-gray-900 group-hover:text-white group-hover:ring-transparent",
    rowHover: "hover:border-gray-900/35",
    titleHover: "group-hover:text-gray-950",
    arrowHover: "group-hover:text-gray-900",
  },
  Telegram: {
    badge:
      "bg-[#229ED9]/10 text-[#1E8EC4] ring-1 ring-[#229ED9]/20 group-hover:bg-[#229ED9] group-hover:text-white group-hover:ring-transparent",
    rowHover: "hover:border-[#229ED9]/45",
    titleHover: "group-hover:text-[#1E8EC4]",
    arrowHover: "group-hover:text-[#1E8EC4]",
  },
};

const DEFAULT_SOCIAL_STYLE = {
  badge:
    "bg-primary-500/10 text-primary-500 ring-1 ring-primary-500/20 group-hover:bg-primary-500 group-hover:text-white group-hover:ring-transparent",
  rowHover: "hover:border-primary-400",
  titleHover: "group-hover:text-primary-600",
  arrowHover: "group-hover:text-primary-500",
};

const PICKUP_STEPS = [
  {
    title: "Message us first",
    body: "Confirm on WhatsApp that your order is ready before you come in",
  },
  {
    title: "Visit Monday to Friday",
    body: `${STORE_INFO.rideSearchAddress}, Abule Egba, from 9:00 AM to 6:00 PM WAT`,
  },
  {
    title: "Inspect and collect",
    body: "Check the fabrics and quantities, then take your order home with no delivery fee",
  },
];

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [topic, setTopic] = useState("Wholesale Order");
  const [form, setForm] = useState({ name: "", phone: "", email: "", message: "" });

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    if (!isApiConfigured()) {
      setSent(true);
      toast.success("Message recorded");
      return;
    }

    setSubmitting(true);
    try {
      await commerceApi.submitEnquiry({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        topic,
        message: form.message.trim(),
      });
      setSent(true);
      toast.success("Message sent! We'll reply shortly.");
    } catch (err) {
      setErrorMessage(err.message || "Could not send message. Please try WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-white">
      {/* 1. Full-Bleed Editorial Hero (100vh incl. top nav + bottom quick-info strip) */}
      <section data-pos-hero className="relative flex min-h-[calc(100vh-104px)] flex-col overflow-hidden bg-primary-950 text-white supports-[height:100svh]:min-h-[calc(100svh-104px)] sm:min-h-[calc(100vh-126px)] sm:supports-[height:100svh]:min-h-[calc(100svh-126px)]">
        <Image
          src="/images/hero-campaign.webp"
          alt="Wholesale fashion showcase with dress, blazer, shirt, and bag"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[72%_center] sm:object-[68%_center]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-primary-950/95 via-primary-950/82 via-50% to-primary-950/15"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-primary-950/85 via-transparent to-primary-950/20 lg:hidden"
        />

        <div className="site-container relative z-10 flex flex-1 flex-col justify-center py-9 sm:py-12 lg:py-16">
          <div className="max-w-xl">
            <Eyebrow tone="dark">Contact Humaiddan Stores</Eyebrow>
            <h1 className="display-heading mt-4 text-[clamp(1.9rem,4vw,3.45rem)] leading-[1.15] text-white sm:leading-[1.12]">
              LET&apos;S TALK ABOUT
              <br />
              <span className="display-italic text-secondary-300">
                YOUR ORDER.
              </span>
            </h1>
            <p className="mt-5 max-w-md text-sm leading-[1.8] text-white/84 sm:text-base">
              Questions about wholesale products, interstate delivery, or
              stocking your store? Reach our Lagos team directly for fast
              answers.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-5">
              <a
                href={STORE_INFO.whatsapp}
                target="_blank"
                rel="noreferrer"
                className="press-scale inline-flex min-h-11 w-full items-center justify-center gap-2.5 rounded-lg border border-[#BBF7D0]/80 bg-[#F0FDF4] px-6 text-[11px] font-bold uppercase tracking-[0.14em] text-[#166534] transition-colors hover:bg-[#DCFCE7] sm:w-auto"
              >
                <WhatsAppIcon className="size-4" />
                <span>Chat on WhatsApp</span>
              </a>
              <a
                href="#bank"
                className="inline-flex min-h-11 w-fit items-center gap-1.5 border-b border-white/50 pb-0.5 text-[11px] font-bold uppercase tracking-[0.15em] text-white transition-colors hover:border-accent-300 hover:text-accent-300 sm:min-h-12"
              >
                <span>Bank Details</span>
                <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Architectural Quick-Info Strip anchored flush inside the 100vh fold */}
        <div className="relative z-10 shrink-0 border-t border-accent-500/20 bg-primary-900/86 backdrop-blur-md">
          <div className="site-container grid grid-cols-2 divide-white/12 md:grid-cols-4 md:divide-x">
            <a
              href={`mailto:${STORE_INFO.email}`}
              className="block py-4 pr-5 transition-colors hover:bg-white/[0.04] sm:py-6 md:pl-0 md:pr-6 lg:pr-8"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-accent-300 sm:text-[10.5px]">
                Email Us
              </p>
              <p className="mt-1.5 break-all font-display text-xs font-bold text-white sm:text-sm">
                {STORE_INFO.email}
              </p>
              <p className="mt-0.5 text-[11px] text-white/62">Replies within 24 hrs</p>
            </a>

            <a
              href={STORE_INFO.phones[0].href}
              className="block border-l border-white/12 py-4 pl-5 transition-colors hover:bg-white/[0.04] sm:py-6 md:px-6 lg:px-8"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-accent-300 sm:text-[10.5px]">
                Orders &amp; Enquiries
              </p>
              <p className="mt-1.5 font-display text-sm font-bold text-white tabular-nums sm:text-base">
                {STORE_INFO.phones[0].display}
              </p>
              <p className="mt-0.5 text-[11px] text-white/62">Primary line · Calls &amp; WhatsApp</p>
            </a>

            <a
              href={STORE_INFO.phones[1].href}
              className="block border-t border-white/12 py-4 pr-5 transition-colors hover:bg-white/[0.04] sm:py-6 md:border-t-0 md:px-6 lg:px-8"
            >
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-accent-300 sm:text-[10.5px]">
                Delivery &amp; Dispatch
              </p>
              <p className="mt-1.5 font-display text-sm font-bold text-white tabular-nums sm:text-base">
                {STORE_INFO.phones[1].display}
              </p>
              <p className="mt-0.5 text-[11px] text-white/62">Secondary line · Calls &amp; WhatsApp</p>
            </a>

            <div className="border-l border-t border-white/12 py-4 pl-5 sm:py-6 md:border-t-0 md:pl-6 md:pr-0 lg:pl-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-accent-300 sm:text-[10.5px]">
                Business Hours
              </p>
              <p className="mt-1.5 font-display text-sm font-bold text-white sm:text-base">
                Mon–Fri, 9–6
              </p>
              <p className="mt-0.5 text-[11px] text-white/62">WAT · Closed weekends</p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#FAF9F7] py-12 sm:py-16 lg:py-20">
        <div className="site-container grid gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start xl:gap-16">
          <div className="min-w-0 space-y-8">
            <div>
              <Eyebrow>Customer support</Eyebrow>
              <h2 className="mt-2 font-display text-3xl font-semibold text-primary-950 sm:text-4xl">
                Call or WhatsApp
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-gray-600">
                Ask about prices, stock or dispatch updates. Our Lagos team is available Mon–Fri, 9:00 AM to 6:00 PM WAT.
              </p>

              <ul className="mt-5 divide-y divide-gray-200 rounded-xl border border-gray-200 bg-white">
                {STORE_INFO.phones.map((entry) => (
                  <li
                    key={entry.number}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3"
                  >
                    <div>
                      <p className="text-xs text-gray-600">{entry.note || entry.label}</p>
                      <a
                        href={entry.href}
                        aria-label={`Call ${entry.display}`}
                        className="inline-flex min-h-8 items-center gap-2 rounded-sm font-display text-base font-semibold tabular-nums text-primary-950 hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                      >
                        <Phone className="size-4" strokeWidth={1.5} aria-hidden="true" />
                        {entry.display}
                      </a>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <CopyButton
                        value={entry.number}
                        label="Copy"
                        variant="light"
                        className="min-h-9 rounded-lg px-3 text-xs font-medium normal-case tracking-normal sm:min-h-10"
                      />
                      <a
                        href={entry.whatsappUrl || STORE_INFO.whatsapp}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`WhatsApp ${entry.display}`}
                        className="inline-flex min-h-9 touch-manipulation items-center gap-1.5 rounded-lg border border-[#BBF7D0] bg-[#F3FCF6] px-3 text-xs font-semibold text-[#166534] transition-colors hover:border-[#86EFAC] hover:bg-[#E7F9EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534] sm:min-h-10 sm:gap-2"
                      >
                        <WhatsAppIcon className="size-4" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="font-display text-lg font-semibold text-primary-950">Stock updates</h3>
              <a
                href={STORE_INFO.whatsappChannel}
                target="_blank"
                rel="noreferrer"
                className="group mt-3 flex items-center gap-3 rounded-xl border border-[#D1FAE5] bg-[#F7FDF9] p-4 text-[#14532D] transition-colors hover:border-[#86EFAC] hover:bg-[#EEFAF2] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#E2F7E9] text-[#15803D]">
                  <WhatsAppIcon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold">Join our WhatsApp channel</span>
                  <span className="mt-1 block text-xs text-[#166534]/75">Follow Humaiddan Store HM for new arrivals and restocks</span>
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-[#15803D]/60 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#14532D]" strokeWidth={1.5} aria-hidden="true" />
              </a>
            </div>

            <div>
              <h3 className="font-display text-lg font-semibold text-primary-950">Find us on social</h3>
              <div className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
                {STORE_INFO.socials
                  .filter((item) => item.platform !== "WhatsApp Channel")
                  .map((item) => {
                  const Icon = SOCIAL_ICONS[item.platform] || Send;
                  const style = SOCIAL_STYLES[item.platform] || DEFAULT_SOCIAL_STYLE;
                  return (
                    <a
                      key={item.platform}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`group flex items-center justify-between gap-3 border-b border-gray-200/80 py-3.5 transition-colors ${style.rowHover}`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-all ${style.badge}`}
                        >
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`truncate text-xs font-bold text-primary-950 transition-colors ${style.titleHover}`}
                          >
                            {item.platform}
                          </p>
                          <p className="truncate text-[11px] text-gray-500">
                            {item.handle}
                          </p>
                        </div>
                      </div>
                      <ArrowUpRight
                        className={`size-3.5 shrink-0 text-gray-400 transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 ${style.arrowHover}`}
                      />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-8">
            {sent ? (
              <FormSuccessState
                eyebrow="Message Received"
                title="We'll be in touch shortly."
                message={`Thank you for reaching out to ${STORE_INFO.name}. Our team has received your enquiry and will respond within one business day.`}
                actionLabel="Send Another Message"
                onAction={() => setSent(false)}
              />
            ) : (
              <>
                <div className="mb-6">
                  <span aria-hidden="true" className="mb-4 block h-0.5 w-8 bg-accent-500" />
                  <h2 className="font-display text-2xl font-semibold text-primary-950 sm:text-3xl">
                    Send an enquiry
                  </h2>
                  <p className="mt-1.5 text-sm text-gray-600">
                    For wholesale orders, park delivery or distributor enquiries
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  {errorMessage && (
                    <FormAlert
                      variant="error"
                      title="Message not sent"
                      message={errorMessage}
                      onClose={() => setErrorMessage("")}
                    />
                  )}
                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormField id="c-name" label="Full name" required>
                      <Input
                        id="c-name"
                        required
                        autoComplete="name"
                        value={form.name}
                        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                        placeholder="e.g. Kemi Okafor"
                        className="bg-gray-50/70 focus:bg-white"
                      />
                    </FormField>
                    <FormField id="c-phone" label="Phone / WhatsApp">
                      <PhoneInput
                        id="c-phone"
                        value={form.phone}
                        onChange={(val) => setForm((f) => ({ ...f, phone: typeof val === "string" ? val : val?.target?.value || "" }))}
                        placeholder="906 465 7602"
                      />
                    </FormField>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormField id="c-email" label="Email address" required>
                      <Input
                        id="c-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={form.email}
                        onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                        placeholder="you@example.com"
                        className="bg-gray-50/70 focus:bg-white"
                      />
                    </FormField>
                    <FormField id="c-topic" label="Enquiry topic" required>
                      <Select
                        id="c-topic"
                        value={topic}
                        onValueChange={setTopic}
                        options={[
                          "Wholesale Order",
                          "Distributor & Bulk Supply",
                          "Delivery & Park Waybill",
                          "Coaching & Business Mentorship",
                          "Sizing & Availability",
                        ]}
                      />
                    </FormField>
                  </div>

                  <FormField
                    id="c-msg"
                    label="Message"
                    hint="Include SKU or product name if asking about an item"
                    required
                  >
                    <Textarea
                      id="c-msg"
                      required
                      rows={5}
                      value={form.message}
                      onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                      placeholder="How can we help your business today?"
                      className="bg-gray-50/70 focus:bg-white"
                    />
                  </FormField>

                  <Button
                    type="submit"
                    variant="default"
                    shape="rounded"
                    disabled={submitting}
                    className="w-full text-sm font-semibold normal-case tracking-normal sm:w-auto"
                  >
                    <Send className="size-4" />
                    <span>{submitting ? "Sending..." : "Send message"}</span>
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>

      <StoreLocationMap />

      <section className="border-t border-gray-200 bg-[#FAF9F7] py-12 sm:py-16 lg:py-20">
        <div className="site-container">
          <div className="grid overflow-hidden rounded-2xl border border-gray-200 bg-white lg:grid-cols-2">
            <BankDetailsCard id="bank" className="rounded-none border-0 bg-primary-900 p-6 shadow-none sm:p-8" />
            <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
              <Eyebrow>Shop pickup</Eyebrow>
              <h2 className="mt-2 font-display text-2xl font-semibold text-primary-950 sm:text-3xl">Collect your order in Lagos</h2>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-gray-600">
                Visit our Abule Egba shop to inspect fabrics, confirm quantities and collect your order without a delivery fee.
              </p>

              <ol className="mt-6 divide-y divide-gray-100 border-y border-gray-100">
                {PICKUP_STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-4 py-4">
                    <span
                      aria-hidden="true"
                      className="flex size-7 shrink-0 items-center justify-center rounded-full border border-accent-500/50 bg-accent-500/10 font-display text-xs font-semibold tabular-nums text-[#8E6514]"
                    >
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-primary-950">{step.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-gray-600">{step.body}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <a
                  href={STORE_INFO.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#BBF7D0] bg-[#F3FCF6] px-4 text-sm font-semibold text-[#166534] transition-colors hover:border-[#86EFAC] hover:bg-[#E7F9EE] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#166534]"
                >
                  <WhatsAppIcon className="size-4" />
                  <span>Message us before visiting</span>
                </a>
                <a
                  href="#map"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-primary-950 transition-colors hover:border-primary-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
                >
                  <MapPin className="size-4" strokeWidth={1.5} aria-hidden="true" />
                  <span>View shop location</span>
                </a>
                <Link
                  href="/shipping"
                  className="inline-flex min-h-11 items-center justify-center gap-1 px-1 text-sm font-semibold text-primary-950 underline-offset-4 hover:underline sm:justify-start"
                >
                  Shipping guide <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
