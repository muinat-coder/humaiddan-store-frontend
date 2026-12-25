"use client";

import { useEffect, useState } from "react";
import { STORE_INFO } from "@/lib/constants";
import { isApiConfigured } from "@/lib/api-client";
import { AdminPageHeader, StatusBadge } from "@/components/admin/AdminWidgets";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

export default function AdminSettingsPage() {
  const liveApi = isApiConfigured();
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(liveApi);

  useEffect(() => {
    if (!liveApi) return;
    let active = true;
    fetch(`${API_BASE}/health/ready`)
      .then((res) => res.json().catch(() => ({})))
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) setHealth({ ok: false, db: "unreachable" });
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [liveApi]);

  const integrations = [
    {
      name: "Express API Server",
      desc: liveApi ? API_BASE : "NEXT_PUBLIC_API_URL not set",
      status: !liveApi ? "Inactive" : checking ? "Pending" : health?.ok ? "Active" : "Rejected",
    },
    {
      name: "MongoDB Database",
      desc: "Primary catalog, users, orders & promotions store.",
      status: !liveApi ? "Inactive" : checking ? "Pending" : health?.db === "connected" || health?.ok ? "Active" : "Rejected",
    },
    {
      name: "Cloudinary Media",
      desc: "Signed product & private bank transfer receipt uploads.",
      status: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ? "Active" : "Pending",
    },
    {
      name: "Google Sign-In",
      desc: "OAuth identity verification for all verified Google accounts.",
      status: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ? "Active" : "Pending",
    },
    {
      name: "Zoho CPaaS Email",
      desc: "Configured server-side via ZOHO_CPAAS_KEY for order & reset emails.",
      status: liveApi ? "Active" : "Pending",
    },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <AdminPageHeader
        title="Settings & System Health"
        description="Canonical store profile and live integration readiness for Humaiddan Stores."
      />

      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-display text-base font-bold text-primary-500">Store Profile</h2>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium text-gray-500">Store Name</dt>
            <dd className="mt-0.5 font-semibold text-gray-900">{STORE_INFO.name}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500">Support Email</dt>
            <dd className="mt-0.5 font-semibold text-gray-900">{STORE_INFO.email}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500">Phone / WhatsApp</dt>
            <dd className="mt-0.5 font-semibold text-gray-900">{STORE_INFO.phone}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-gray-500">Bank Transfer Account</dt>
            <dd className="mt-0.5 font-semibold text-gray-900 tabular-nums">
              {STORE_INFO.bankAccount.bankName} · {STORE_INFO.bankAccount.accountNumber}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-gray-500">Pickup Address</dt>
            <dd className="mt-0.5 font-semibold text-gray-900">{STORE_INFO.address}</dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-gray-500">
          Store contact and bank account details are managed in <code className="rounded bg-gray-100 px-1.5 py-0.5">src/lib/constants.js</code> so they stay consistent across Checkout, Contact, and WhatsApp links.
        </p>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="font-display text-base font-bold text-primary-500">Integrations & Health</h2>
        <ul className="mt-4 divide-y divide-gray-100 text-sm">
          {integrations.map((item) => (
            <li key={item.name} className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="font-semibold text-gray-900">{item.name}</p>
                <p className="text-xs text-gray-500">{item.desc}</p>
              </div>
              <StatusBadge status={item.status} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
