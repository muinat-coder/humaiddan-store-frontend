"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  FileText,
  Handshake,
  Mail,
  Monitor,
  Send,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, KpiCard } from "@/components/admin/AdminWidgets";

const EMAIL_FROM = "Humaiddan Stores <noreply@humaiddanstore.com>";

function buildLocalFallbackCard({ eyebrow = "Humaiddan Stores", title, subtitle = "", bodyHtml }) {
  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /></head>
  <body style="margin:0;padding:24px 12px;background:#F4F6FA;font-family:Inter,Arial,sans-serif;color:#111827">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E3EAF4;border-radius:16px;overflow:hidden">
      <div style="background:#0D1A3D;padding:24px 28px;color:#FFFFFF">
        <p style="margin:0;font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#EAD08B;font-weight:700">${eyebrow}</p>
        <h1 style="margin:8px 0 0;font-size:21px;font-weight:700;color:#FFFFFF">${title}</h1>
        ${subtitle ? `<p style="margin:6px 0 0;font-size:13px;color:rgba(255,255,255,0.74)">${subtitle}</p>` : ""}
      </div>
      <div style="height:3px;background:linear-gradient(90deg,#C9A24B,#EAD08B,#C9A24B)"></div>
      <div style="padding:28px">${bodyHtml}</div>
      <div style="border-top:1px solid #EEF2F7;background:#FAFBFD;padding:18px 28px;font-size:11.5px;color:#64748B">
        <p style="margin:0;font-weight:600;color:#0D1A3D">Humaiddan Stores</p>
        <p style="margin:2px 0 0">Humaiddan Stores Shop, Lagos · WhatsApp: +234 806 465 7602</p>
      </div>
    </div>
  </body>
</html>`;
}

const FALLBACK_TEMPLATES = [
  {
    id: "verify-email",
    category: "Auth",
    title: "Verify Email Address",
    trigger: "Account registration & resend verification code",
    subject: "4821 is your Humaiddan Stores verification code",
    allowUnverified: true,
    source: "backend/src/config/emailTemplates.js",
    text: "Hi Amina Bello,\n\nYour Humaiddan Stores verification code is: 4821\n\nEnter this 4-digit code on your dashboard to verify your account. The code expires in 15 minutes.",
    html: buildLocalFallbackCard({
      title: "Verify your email address",
      subtitle: "Confirm your account to receive order and shipping updates.",
      bodyHtml: `<p style="margin:0 0 12px;font-size:14px">Hi Amina Bello,</p><div style="background:#F7F9FC;border:1px solid #E3EAF4;border-radius:12px;padding:22px;text-align:center;margin:20px 0"><span style="font-family:monospace;font-size:34px;font-weight:700;letter-spacing:0.28em;color:#0D1A3D">4 8 2 1</span></div><p style="margin:0;font-size:12.5px;color:#64748B">This code expires in 15 minutes.</p>`,
    }),
  },
  {
    id: "password-reset",
    category: "Auth",
    title: "Reset Password",
    trigger: "Forgot password request",
    subject: "Reset your Humaiddan Stores password",
    allowUnverified: false,
    source: "backend/src/config/emailTemplates.js",
    text: "Hi Amina Bello,\n\nReset your password using this link (expires in 1 hour): https://www.humaiddanstore.com/forgot-password?token=sample-token",
    html: buildLocalFallbackCard({
      title: "Reset your password",
      subtitle: "This secure link expires in 1 hour.",
      bodyHtml: `<p style="margin:0 0 16px;font-size:14px">Hi Amina Bello, click below to choose a new password.</p><p style="margin:20px 0"><a href="https://www.humaiddanstore.com/forgot-password" style="background:#0D1A3D;color:#FFFFFF;padding:12px 22px;border-radius:999px;text-decoration:none;font-size:13px;font-weight:600;display:inline-block">Reset Password</a></p>`,
    }),
  },
  {
    id: "order-received",
    category: "Orders",
    title: "Order Received",
    trigger: "New storefront order submitted",
    subject: "Order Received: HMD-2026-4812 - Humaiddan Stores",
    allowUnverified: false,
    source: "backend/src/config/emailTemplates.js",
    text: "Hi Zainab Yusuf, we received your order HMD-2026-4812 totaling ₦185,000 (10 bundle(s), 100 pieces, Park Delivery (Tue & Fri)).",
    html: buildLocalFallbackCard({
      title: "Order Received",
      subtitle: "Reference: HMD-2026-4812",
      bodyHtml: `<p style="margin:0 0 16px;font-size:14px">Hi Zainab Yusuf, thank you for ordering from <strong>Humaiddan Stores</strong>.</p><div style="background:#FAFBFD;border:1px solid #E3EAF4;border-radius:12px;padding:16px 18px;font-size:13.5px"><p style="margin:0 0 6px"><strong>Order:</strong> HMD-2026-4812</p><p style="margin:0 0 6px"><strong>Quantity:</strong> 10 bundles (100 pcs)</p><p style="margin:0 0 6px"><strong>Delivery:</strong> Park Delivery (Tue &amp; Fri)</p><p style="margin:8px 0 0;font-weight:700;color:#0D1A3D">Total: ₦185,000</p></div>`,
    }),
  },
  {
    id: "order-status-update",
    category: "Orders",
    title: "Order Status Update",
    trigger: "Order moved to Confirmed, Packing, Shipping, or Delivered",
    subject: "Order HMD-2026-4812 Shipping - Humaiddan Stores",
    allowUnverified: false,
    source: "backend/src/config/emailTemplates.js",
    text: "Hi Zainab Yusuf, your order HMD-2026-4812 is now Shipping.",
    html: buildLocalFallbackCard({
      title: "Order Update: Shipping",
      subtitle: "Reference: HMD-2026-4812",
      bodyHtml: `<p style="margin:0 0 14px;font-size:14px">Hi Zainab Yusuf,</p><div style="background:#FAFBFD;border:1px solid #E3EAF4;border-radius:12px;padding:16px 18px"><p style="margin:0;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#8E6514">Current Status</p><p style="margin:4px 0 0;font-size:20px;font-weight:700;color:#0D1A3D">Shipping</p></div>`,
    }),
  },
  {
    id: "wholesale-received",
    category: "Distributors",
    title: "Distributor Application Received",
    trigger: "Public or dashboard distributor application submitted",
    subject: "Distributor Application Received - Humaiddan Stores",
    allowUnverified: false,
    source: "backend/src/config/emailTemplates.js",
    text: "Hi Ada Eze, we received your distributor application for Ada Boutique.",
    html: buildLocalFallbackCard({
      title: "Application Received",
      subtitle: "Distributor Program Review",
      bodyHtml: `<p style="margin:0 0 14px;font-size:14px">Hi Ada Eze, thank you for applying for <strong>Ada Boutique</strong>.</p><div style="background:#FEFBF3;border:1px solid #EADCC0;border-radius:12px;padding:16px;font-size:13px;color:#5C4308">Our team is reviewing your details and will contact you shortly.</div>`,
    }),
  },
  {
    id: "wholesale-approved",
    category: "Distributors",
    title: "Distributor Account Approved",
    trigger: "Admin approves a distributor application",
    subject: "Welcome to Humaiddan Stores Wholesale",
    allowUnverified: false,
    source: "backend/src/config/emailTemplates.js",
    text: "Congratulations Ada Eze! Your distributor account for Ada Boutique is approved (Premium Wholesale Distributor).",
    html: buildLocalFallbackCard({
      title: "Welcome to Wholesale",
      subtitle: "Ada Boutique is now approved",
      bodyHtml: `<p style="margin:0 0 14px;font-size:14px">Congratulations Ada Eze!</p><div style="background:#0D1A3D;border:1px solid #C9A24B;border-radius:12px;padding:18px;color:#FFFFFF"><p style="margin:0;font-size:10.5px;letter-spacing:0.12em;text-transform:uppercase;color:#EAD08B;font-weight:700">Approved Tier</p><p style="margin:4px 0 0;font-size:18px;font-weight:700">Premium Wholesale Distributor</p></div>`,
    }),
  },
];

const CATEGORY_TABS = [
  { id: "all", label: "All" },
  { id: "Orders", label: "Orders" },
  { id: "Auth", label: "Auth" },
  { id: "Distributors", label: "Distributors" },
];

const CATEGORY_META = {
  Auth: { icon: ShieldCheck, badgeClass: "bg-[#EEF2FB] text-[#22417E] ring-[#D8E2F5]" },
  Orders: { icon: ShoppingBag, badgeClass: "bg-emerald-50 text-emerald-700 ring-emerald-200" },
  Distributors: { icon: Handshake, badgeClass: "bg-[#FEF8EA] text-[#8E6514] ring-[#E6CFA0]" },
};

export default function AdminEmailsPage() {
  const user = useSessionStore((state) => state.user);
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [templates, setTemplates] = useState(FALLBACK_TEMPLATES);
  const [sourceMode, setSourceMode] = useState("local");
  const [category, setCategory] = useState("all");
  const [selectedId, setSelectedId] = useState(FALLBACK_TEMPLATES[0].id);
  const [viewport, setViewport] = useState("desktop");
  const [contentMode, setContentMode] = useState("html");
  const [copiedKey, setCopiedKey] = useState("");
  const [testEmail, setTestEmail] = useState(user?.email || "");
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    if (user?.email) setTestEmail((prev) => prev || user.email);
  }, [user?.email]);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    (async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getEmailTemplates(token);
        if (active && Array.isArray(res?.data) && res.data.length > 0) {
          setTemplates(res.data);
          setSourceMode("live");
        }
      } catch {
        // Keep local preview fallback matching the backend templates.
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, getValidAccessToken]);

  const filtered = useMemo(() => {
    if (category === "all") return templates;
    return templates.filter((t) => t.category === category);
  }, [templates, category]);

  const activeTemplate = useMemo(
    () =>
      filtered.find((t) => t.id === selectedId) ||
      templates.find((t) => t.id === selectedId) ||
      templates[0],
    [filtered, templates, selectedId]
  );

  async function copyValue(value, key, label) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      toast.success(`${label} copied`);
      setTimeout(() => setCopiedKey((curr) => (curr === key ? "" : curr)), 1600);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  }

  async function handleSendTest() {
    const to = testEmail.trim() || user?.email || "";
    if (!to || !to.includes("@")) {
      toast.error("Enter a valid email address for the test send.");
      return;
    }
    if (!liveApi) {
      toast.info("Connect the live backend API to send test emails.");
      return;
    }
    setSendingTest(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in as an admin.");
      const res = await adminApi.sendTestEmail({ templateId: activeTemplate.id, to }, token);
      if (res?.data?.skipped) {
        toast.info(res.data.reason || "Test email skipped by server configuration.");
      } else {
        toast.success(`Test email sent to ${to}`);
      }
    } catch (err) {
      toast.error(err.message || "Could not send test email.");
    } finally {
      setSendingTest(false);
    }
  }

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Email Previews"
        description="Unified branded HTML emails sent via Zoho CPaaS, with escaped dynamic content and Shipping wording."
        actions={
          <span
            className={`inline-flex h-8 items-center rounded-full px-3 text-[11px] font-semibold ring-1 ring-inset ${
              sourceMode === "live"
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : "bg-[#F4F6FA] text-[#5B6C84] ring-[#DCE3EE]"
            }`}
          >
            {sourceMode === "live" ? "Synced with live backend" : "Local template preview"}
          </span>
        }
      />

      {/* 4 Unified KPI Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
        <KpiCard label="Total Templates" value={templates.length} hint="Active emails" icon={Mail} tone="navy" />
        <KpiCard label="Branded HTML" value={templates.filter((t) => Boolean(t.html)).length} hint="All templates upgraded" icon={Code2} tone="emerald" />
        <KpiCard label="Escaped Safely" value="100%" hint="XSS-safe HTML" icon={ShieldCheck} tone="gold" />
        <KpiCard label="Provider" value="Zoho" hint="CPaaS REST API" icon={Send} tone="sky" />
      </div>

      {/* Category Filter Strip */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-[#E3EAF4] bg-white p-3 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-3.5">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.id;
          const count =
            tab.id === "all"
              ? templates.length
              : templates.filter((t) => t.category === tab.id).length;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setCategory(tab.id);
                const firstMatch =
                  tab.id === "all"
                    ? templates[0]
                    : templates.find((t) => t.category === tab.id);
                if (firstMatch && tab.id !== "all" && activeTemplate.category !== tab.id) {
                  setSelectedId(firstMatch.id);
                }
              }}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? "bg-[#0D1A3D] text-white"
                  : "border border-[#E3EAF4] bg-white text-[#526379] hover:bg-[#F4F7FC] hover:text-[#0D1A3D]"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none tabular-nums ${
                  active ? "bg-white/20 text-[#EAD08B]" : "bg-[#F4F7FC] text-[#5B6C84]"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Split View */}
      <div className="grid items-start gap-5 xl:grid-cols-[340px_1fr]">
        <aside className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          <div className="border-b border-[#EEF2F7] bg-[#F8FAFC] px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#5B6C84]">
              Templates ({filtered.length})
            </p>
          </div>
          <ul className="divide-y divide-[#EEF2F7]">
            {filtered.map((tpl) => {
              const selected = tpl.id === activeTemplate.id;
              const catMeta = CATEGORY_META[tpl.category] || CATEGORY_META.Auth;
              const CatIcon = catMeta.icon;
              return (
                <li key={tpl.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(tpl.id)}
                    className={`relative flex w-full cursor-pointer items-start gap-3 px-4 py-3.5 text-left transition-colors ${
                      selected ? "bg-[#F4F7FC]" : "bg-white hover:bg-[#FAFBFD]"
                    }`}
                  >
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-3 left-0 top-3 w-[3px] rounded-r-full bg-[#C9A24B]"
                      />
                    )}
                    <span
                      className={`mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset ${catMeta.badgeClass}`}
                    >
                      <CatIcon className="size-4" strokeWidth={1.85} aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[13px] font-semibold text-[#0D1A3D]">
                          {tpl.title}
                        </p>
                        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold leading-none text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          HTML
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[11.5px] text-[#64748B]">
                        {tpl.trigger}
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.04)]">
          {/* Controls */}
          <div className="flex flex-col gap-3 border-b border-[#E5EBF3] bg-[#F8FAFC] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="min-w-0">
              <h2 className="truncate font-display text-[15px] font-semibold text-[#0D1A3D]">
                {activeTemplate.title}
              </h2>
              <p className="mt-0.5 truncate text-[11.5px] text-[#64748B]">
                {activeTemplate.trigger}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-[#DCE3EE] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setContentMode("html")}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition-colors ${
                    contentMode === "html" ? "bg-[#0D1A3D] text-white" : "text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  <Code2 className="size-3.5" />
                  <span>HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => setContentMode("text")}
                  className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition-colors ${
                    contentMode === "text" ? "bg-[#0D1A3D] text-white" : "text-[#5B6C84] hover:text-[#0D1A3D]"
                  }`}
                >
                  <FileText className="size-3.5" />
                  <span>Text</span>
                </button>
              </div>

              <div className="inline-flex rounded-full border border-[#DCE3EE] bg-white p-0.5">
                <button
                  type="button"
                  aria-label="Desktop preview"
                  onClick={() => setViewport("desktop")}
                  className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full ${
                    viewport === "desktop" ? "bg-[#0D1A3D] text-white" : "text-[#5B6C84]"
                  }`}
                >
                  <Monitor className="size-3.5" />
                </button>
                <button
                  type="button"
                  aria-label="Mobile preview"
                  onClick={() => setViewport("mobile")}
                  className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full ${
                    viewport === "mobile" ? "bg-[#0D1A3D] text-white" : "text-[#5B6C84]"
                  }`}
                >
                  <Smartphone className="size-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Envelope + Live Test Send Bar */}
          <div className="space-y-3 border-b border-[#EEF2F7] bg-white px-4 py-4 text-xs sm:px-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 space-y-1">
                <p className="text-[#475569]">
                  <span className="font-semibold text-[#0D1A3D]">Subject:</span> {activeTemplate.subject}
                </p>
                <p className="truncate text-[#64748B]">
                  <span className="font-semibold text-[#0D1A3D]">From:</span> {EMAIL_FROM}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`rounded-full px-2.5 py-1 text-[10.5px] font-semibold ring-1 ring-inset ${
                    activeTemplate.allowUnverified
                      ? "bg-sky-50 text-sky-700 ring-sky-200"
                      : "bg-[#F4F6FA] text-[#5B6C84] ring-[#DCE3EE]"
                  }`}
                >
                  {activeTemplate.allowUnverified ? "Sent to unverified" : "Verified only"}
                </span>
                <button
                  type="button"
                  onClick={() => void copyValue(activeTemplate.subject, `subj-${activeTemplate.id}`, "Subject")}
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D]"
                >
                  {copiedKey === `subj-${activeTemplate.id}` ? (
                    <Check className="size-3 text-emerald-600" />
                  ) : (
                    <Copy className="size-3 text-[#64748B]" />
                  )}
                  <span>Copy subject</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-2.5 sm:flex-row sm:items-center">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Send test email to..."
                className="h-9 flex-1 rounded-lg border border-[#DCE3EE] bg-white px-3 text-base sm:text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:outline-none"
              />
              <button
                type="button"
                disabled={sendingTest}
                onClick={() => void handleSendTest()}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857] disabled:opacity-55"
              >
                <Send className="size-3.5" />
                <span>{sendingTest ? "Sending..." : "Send test email"}</span>
              </button>
            </div>
          </div>

          {/* Preview Canvas */}
          <div className="bg-[#EEF2F7] p-4 sm:p-6">
            <div
              className={`mx-auto overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_8px_28px_-14px_rgba(13,26,61,0.2)] transition-[color,background-color,border-color,opacity,transform] duration-200 ${
                viewport === "mobile" ? "w-full max-w-[390px]" : "w-full"
              }`}
            >
              {contentMode === "html" && activeTemplate.html ? (
                <iframe
                  key={`${activeTemplate.id}-${viewport}-${sourceMode}`}
                  title={`${activeTemplate.title} email preview`}
                  sandbox=""
                  srcDoc={activeTemplate.html}
                  className="h-[520px] w-full border-0 bg-[#F4F6FA]"
                />
              ) : (
                <div className="space-y-3 p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#64748B]">
                      Plain text fallback
                    </span>
                    <button
                      type="button"
                      onClick={() => void copyValue(activeTemplate.text, `txt-${activeTemplate.id}`, "Message")}
                      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D]"
                    >
                      {copiedKey === `txt-${activeTemplate.id}` ? (
                        <Check className="size-3 text-emerald-600" />
                      ) : (
                        <Copy className="size-3 text-[#64748B]" />
                      )}
                      <span>Copy text</span>
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap rounded-xl border border-[#E5EBF3] bg-[#F8FAFC] p-4 font-mono text-[12.5px] leading-relaxed text-[#0D1A3D]">
                    {activeTemplate.text}
                  </pre>
                </div>
              )}
            </div>
            <p className="mt-3 text-center font-mono text-[10.5px] text-[#64748B]">
              Source: {activeTemplate.source}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
