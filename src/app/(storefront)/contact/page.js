"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  BadgeCheck,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Quote,
  Send,
  User,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { STORE_INFO } from "@/lib/constants";
import { CopyButton } from "@/components/shared/CopyButton";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { FormSuccessState } from "@/components/ui/form-success-state";
import { Input, Textarea } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";

const SOCIAL_ICONS = {
  Instagram,
  Facebook,
  TikTok: Video,
  Telegram: Send,
};

export default function ContactPage() {
  const [sent, setSent] = useState(false);
  const [topic, setTopic] = useState("Wholesale Bundle Order");

  function handleSubmit(event) {
    event.preventDefault();
    setSent(true);
    toast.success("Message recorded (simulated)");
  }

  return (
    <div className="bg-gray-50">
      {/* Flagship Navy Editorial Header Band */}
      <section className="bg-primary-900 py-14 text-white md:py-20">
        <div className="site-container flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-accent-300">
              <BadgeCheck className="size-4 shrink-0" strokeWidth={1.75} />
              <span>
                {STORE_INFO.category} · {STORE_INFO.registrationNote}
              </span>
            </p>
            <h1 className="display-heading mt-3 text-[clamp(2.4rem,4.8vw,4.35rem)] text-white">
              CONNECT{" "}
              <span className="display-italic text-secondary-400">
                WITH US.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
              {STORE_INFO.warehouseTagline}. Reach us directly for wholesale
              bundle orders, distributor supply, or business coaching.
            </p>
          </div>

          <a
            href={STORE_INFO.whatsapp}
            target="_blank"
            rel="noreferrer"
            className="press-scale inline-flex min-h-12 shrink-0 items-center justify-center gap-2.5 self-start rounded-full bg-whatsapp px-6 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-lg shadow-primary-950/25 transition-transform hover:-translate-y-0.5 lg:self-auto"
          >
            <MessageCircle className="size-4 fill-current" strokeWidth={1.6} />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </section>

      {/* Main Contact Hub + Enquiry Form */}
      <section className="py-12 md:py-20">
        <div className="site-container grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
          {/* Left Column: Direct Lines, Warehouse, Socials, CEO Note */}
          <div className="space-y-5">
            {/* Direct Phone & WhatsApp Card */}
            <div className="rounded-2xl border border-primary-800 border-t-2 border-t-accent-500 bg-primary-900 p-5 text-white shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-300">
                  Direct Lines
                </p>
                <a
                  href={STORE_INFO.whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-white/85 underline decoration-accent-500/60 underline-offset-4 hover:text-accent-200"
                >
                  {STORE_INFO.whatsappDisplay}
                </a>
              </div>

              <div className="mt-4 space-y-3">
                {STORE_INFO.phones.map((entry) => (
                  <div
                    key={entry.number}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-primary-950/40 p-4"
                  >
                    <div>
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] ${
                          entry.isWhatsApp
                            ? "bg-whatsapp/20 text-success-200"
                            : "bg-white/10 text-white/80"
                        }`}
                      >
                        {entry.isWhatsApp ? (
                          <MessageCircle className="size-3" strokeWidth={2} />
                        ) : (
                          <Phone className="size-3" strokeWidth={2} />
                        )}
                        <span>{entry.label}</span>
                      </span>
                      <a
                        href={entry.href}
                        className="mt-2 block font-display text-xl font-extrabold text-white transition-colors hover:text-accent-200 tabular-nums"
                      >
                        {entry.display}
                      </a>
                    </div>

                    <div className="flex items-center gap-2">
                      <CopyButton
                        value={entry.number}
                        label="Copy"
                        className="min-h-9"
                      />
                      <a
                        href={entry.href}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                      >
                        <Phone className="size-3.5" strokeWidth={1.75} />
                        <span>Call</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Warehouse Address Card */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <div className="flex items-start gap-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary-500">
                  <MapPin className="size-4.5" strokeWidth={1.75} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-800">
                    Store &amp; Warehouse
                  </p>
                  <p className="mt-1 font-display text-base font-bold leading-snug text-primary-500">
                    {STORE_INFO.address}
                  </p>
                  <p className="mt-1.5 text-xs text-gray-600">
                    {STORE_INFO.hours}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <a
                      href={STORE_INFO.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary-500 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-primary-700"
                    >
                      <span>Open in Maps</span>
                      <ArrowUpRight className="size-3.5" strokeWidth={2} />
                    </a>
                    <CopyButton
                      value={STORE_INFO.address}
                      label="Copy Address"
                      variant="light"
                      className="min-h-9"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Official Social Channels */}
            <div className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-800">
                Social &amp; Community
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {STORE_INFO.socials.map((item) => {
                  const Icon = SOCIAL_ICONS[item.platform] || Send;
                  return (
                    <a
                      key={item.platform}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group flex items-start justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 p-4 transition-colors hover:border-primary-300 hover:bg-primary-50/50"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-primary-500">
                          <Icon className="size-4 shrink-0" strokeWidth={1.75} />
                          <span className="text-xs font-bold uppercase tracking-[0.08em]">
                            {item.platform}
                          </span>
                        </div>
                        <p className="mt-1.5 font-display text-sm font-bold text-gray-900 wrap-anywhere">
                          {item.handle}
                        </p>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-gray-600">
                          {item.note}
                        </p>
                      </div>
                      <ArrowUpRight
                        className="size-4 shrink-0 text-gray-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary-500"
                        strokeWidth={1.75}
                      />
                    </a>
                  );
                })}
              </div>
            </div>

            {/* CEO Introduction Quote */}
            <div className="relative rounded-2xl border border-gray-200 border-l-4 border-l-accent-500 bg-white p-5 sm:p-6">
              <Quote
                aria-hidden="true"
                className="pointer-events-none absolute right-5 top-5 size-9 text-accent-500/25"
                strokeWidth={1.5}
              />
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-800">
                From Our CEO
              </p>
              <blockquote className="mt-2.5 pr-8 font-display text-base font-bold leading-relaxed text-primary-500 sm:text-lg">
                &ldquo;{STORE_INFO.ceoIntro}&rdquo;
              </blockquote>
              <p className="mt-3 text-xs font-semibold text-gray-600">
                Founder &amp; CEO · {STORE_INFO.name}
              </p>
            </div>
          </div>

          {/* Right Column: Enquiry Form */}
          <div className="self-start rounded-2xl border border-gray-200 border-t-2 border-t-primary-500 bg-white p-6 shadow-sm sm:p-9 lg:sticky lg:top-24">
            {sent ? (
              <FormSuccessState
                eyebrow="Message Received"
                title="We'll be in touch shortly."
                message="Thank you for reaching out to Humaiddan Stores. This is a Stage 1 simulated contact form."
                actionLabel="Send Another Message"
                onAction={() => setSent(false)}
              />
            ) : (
              <>
                <div className="mb-6 border-b border-gray-200 pb-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-accent-800">
                    Send an Enquiry
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-extrabold tracking-[-0.02em] text-primary-500">
                    Write to Humaiddan Stores
                  </h2>
                  <p className="mt-1.5 text-sm text-gray-600">
                    Questions about sizing, wholesale stock, or coaching? Drop a
                    message and our team will respond promptly.
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormField id="c-name" label="Full Name" required>
                      <Input
                        id="c-name"
                        required
                        leftIcon={User}
                        placeholder="e.g. Kemi Okafor"
                      />
                    </FormField>
                    <FormField id="c-phone" label="Phone / WhatsApp">
                      <PhoneInput id="c-phone" placeholder="906 465 7602" />
                    </FormField>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <FormField id="c-email" label="Email Address" required>
                      <Input
                        id="c-email"
                        type="email"
                        required
                        leftIcon={Mail}
                        placeholder="you@example.com"
                      />
                    </FormField>
                    <FormField id="c-topic" label="Enquiry Topic" required>
                      <Select
                        id="c-topic"
                        value={topic}
                        onValueChange={setTopic}
                        options={[
                          "Wholesale Bundle Order",
                          "Distributor & Wholesale Enquiry",
                          "Coaching & Business Mentorship",
                          "Sizing & Availability",
                          "Returns & Exchanges",
                        ]}
                      />
                    </FormField>
                  </div>

                  <FormField
                    id="c-msg"
                    label="Message"
                    hint="Include SKU if asking about a product"
                    required
                  >
                    <Textarea
                      id="c-msg"
                      required
                      rows={5}
                      placeholder="How can we help you today?"
                    />
                  </FormField>

                  <Button
                    type="submit"
                    size="lg"
                    shape="rounded"
                    className="press-scale w-full sm:w-auto"
                  >
                    <Send className="size-4" />
                    <span>Send Message</span>
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
