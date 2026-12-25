"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie, SlidersHorizontal, X } from "lucide-react";
import {
  OPEN_COOKIE_SETTINGS_EVENT,
  readCookieConsent,
  saveCookieConsent,
} from "@/lib/cookie-consent";

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);
  const [managing, setManaging] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(true);

  useEffect(() => {
    const existing = readCookieConsent();
    if (!existing) {
      setAnalytics(true);
      setMarketing(true);
      setVisible(true);
    } else {
      setAnalytics(existing.analytics);
      setMarketing(existing.marketing);
    }

    function handleOpenSettings() {
      const current = readCookieConsent();
      setAnalytics(current ? current.analytics : true);
      setMarketing(current ? current.marketing : true);
      setManaging(true);
      setVisible(true);
    }

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpenSettings);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, handleOpenSettings);
    };
  }, []);

  if (!visible) return null;

  function applyChoice(next) {
    saveCookieConsent(next);
    setAnalytics(next.analytics);
    setMarketing(next.marketing);
    setManaging(false);
    setVisible(false);
  }

  function handleDismissKeepOptIn() {
    const existing = readCookieConsent();
    applyChoice(existing || { analytics: true, marketing: true });
  }

  return (
    <aside
      role="dialog"
      aria-label="Cookie preferences"
      className="fixed bottom-4 left-4 right-4 z-[60] max-w-[404px] overflow-hidden rounded-2xl border border-[#DCE2EE] bg-white shadow-[0_22px_54px_-22px_rgba(13,26,61,0.3)] sm:bottom-5 sm:left-5 sm:right-auto"
    >
      {/* Solid Clean Header Row */}
      <div className="flex items-center justify-between gap-3 border-b border-gray-100 bg-[#FAF9F7] px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#0D1A3D] text-[#EAD08B]">
            <Cookie className="size-4" strokeWidth={1.85} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[14px] font-semibold leading-tight text-[#0D1A3D]">
              Cookie Preferences
            </h2>
            <p className="mt-0.5 text-[11px] text-gray-500">
              Active by default · Opt out anytime
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Close and keep cookies enabled"
          title="Close and keep cookies enabled"
          onClick={handleDismissKeepOptIn}
          className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-200/70 hover:text-[#0D1A3D]"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Body */}
      <div className="p-5">
        <p className="text-[12.5px] leading-relaxed text-gray-600">
          We use essential storage, Google Analytics, and ad measurement to keep the store running smoothly and improve your experience. Close this card to continue, or opt out below.{" "}
          <Link
            href="/policies/cookies"
            className="font-semibold text-[#0D1A3D] underline decoration-[#C9A24B] underline-offset-2 transition-colors hover:text-[#9A7A2E]"
          >
            Cookie Policy
          </Link>
        </p>

        {managing && (
          <ul className="mt-4 divide-y divide-gray-100 overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#FAF9F7] px-3.5 text-xs">
            <li className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-[#0D1A3D]">Strictly Necessary</p>
                <p className="text-[11px] text-gray-500">Cart, sign-in &amp; security</p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                Always on
              </span>
            </li>

            <li className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-[#0D1A3D]">Analytics</p>
                <p className="text-[11px] text-gray-500">Google Analytics site performance</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={analytics}
                aria-label="Allow analytics cookies"
                onClick={() => setAnalytics((v) => !v)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
                  analytics ? "bg-[#0D1A3D]" : "bg-gray-300"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-0.5 size-4 rounded-full bg-white shadow-xs transition-transform ${
                    analytics ? "translate-x-4.5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </li>

            <li className="flex items-center justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-[#0D1A3D]">Marketing</p>
                <p className="text-[11px] text-gray-500">Social media ad measurement</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={marketing}
                aria-label="Allow marketing cookies"
                onClick={() => setMarketing((v) => !v)}
                className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors ${
                  marketing ? "bg-[#0D1A3D]" : "bg-gray-300"
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute top-0.5 size-4 rounded-full bg-white shadow-xs transition-transform ${
                    marketing ? "translate-x-4.5" : "translate-x-0.5"
                  }`}
                />
              </button>
            </li>
          </ul>
        )}

        <div className="mt-4 space-y-2">
          {managing ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyChoice({ analytics, marketing })}
                className="inline-flex h-9.5 flex-1 cursor-pointer items-center justify-center rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
              >
                Save Preferences
              </button>
              <button
                type="button"
                onClick={() => applyChoice({ analytics: false, marketing: false })}
                className="inline-flex h-9.5 cursor-pointer items-center justify-center rounded-full border border-[#DCE2EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#FAF9F7]"
              >
                Opt Out All
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => applyChoice({ analytics: false, marketing: false })}
                  className="inline-flex h-9.5 cursor-pointer items-center justify-center rounded-full border border-[#DCE2EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#FAF9F7]"
                >
                  Opt Out
                </button>
                <button
                  type="button"
                  onClick={() => applyChoice({ analytics: true, marketing: true })}
                  className="inline-flex h-9.5 cursor-pointer items-center justify-center rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
                >
                  Accept &amp; Continue
                </button>
              </div>
              <button
                type="button"
                onClick={() => setManaging(true)}
                className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full text-[11.5px] font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-[#0D1A3D]"
              >
                <SlidersHorizontal className="size-3" aria-hidden="true" />
                <span>Manage Preferences</span>
              </button>
            </>
          )}
        </div>
      </div>
    </aside>
  );
}
