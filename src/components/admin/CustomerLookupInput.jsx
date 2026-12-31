"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  Search,
  UserPlus,
  X,
} from "lucide-react";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { toProperCase } from "@/lib/format";
import { useSessionStore } from "@/store/useSessionStore";
import { Select } from "@/components/ui/select";

const ROLE_LABEL = {
  retail: "Standard Buyer",
  wholesale_applicant: "Applicant",
  wholesale: "Distributor",
  premium_wholesale: "Premium Distributor",
  guest: "Guest",
};

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "C";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeDigits(raw = "") {
  const d = String(raw || "").replace(/\D/g, "");
  if (d.startsWith("234") && d.length >= 13) return `0${d.slice(3)}`;
  if (d.length === 10 && !d.startsWith("0")) return `0${d}`;
  return d;
}

const TITLE_OPTIONS = [
  "Mr.",
  "Mrs.",
  "Ms.",
  "Miss",
  "Dr.",
  "Prof.",
  "Chief",
  "Alhaji",
  "Alhaja",
  "Hajia",
  "Engr.",
  "Pastor",
  "Rev.",
  "Hon.",
  "Barr.",
  "Arc.",
  "Prince",
  "Princess",
  "Mallam",
  "Elder",
  "Deacon",
  "Deaconess",
  "Sir",
  "Lady",
  "Madam",
];

// Canonical map (lowercase stripped of trailing dot -> display form)
const TITLE_MAP = new Map([
  ["mr", "Mr."],
  ["mrs", "Mrs."],
  ["ms", "Ms."],
  ["miss", "Miss"],
  ["dr", "Dr."],
  ["prof", "Prof."],
  ["chief", "Chief"],
  ["alhaji", "Alhaji"],
  ["alh", "Alhaji"],
  ["alhaja", "Alhaja"],
  ["hajia", "Hajia"],
  ["hajiya", "Hajia"],
  ["engr", "Engr."],
  ["pastor", "Pastor"],
  ["pst", "Pastor"],
  ["rev", "Rev."],
  ["revd", "Rev."],
  ["hon", "Hon."],
  ["barr", "Barr."],
  ["arc", "Arc."],
  ["prince", "Prince"],
  ["princess", "Princess"],
  ["mallam", "Mallam"],
  ["mal", "Mallam"],
  ["elder", "Elder"],
  ["deacon", "Deacon"],
  ["deaconess", "Deaconess"],
  ["sir", "Sir"],
  ["lady", "Lady"],
  ["madam", "Madam"],
]);

function extractTitleAndNameParts(raw = "") {
  const parts = String(raw || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return { title: "", firstName: "", lastName: "" };
  }
  const firstTokenClean = parts[0].toLowerCase().replace(/[.,]+$/, "");
  const matchedTitle = TITLE_MAP.get(firstTokenClean);
  if (matchedTitle) {
    return {
      title: matchedTitle,
      firstName: parts[1] || "",
      lastName: parts.slice(2).join(" ") || "",
    };
  }
  return {
    title: "",
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" ") || "",
  };
}

function parsePrefill(raw = "") {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return { title: "", firstName: "", lastName: "", phone: "", email: "" };
  if (trimmed.includes("@")) {
    return { title: "", firstName: "", lastName: "", phone: "", email: trimmed };
  }
  const onlyPhoneChars = /^[\d+\s()-]{5,}$/.test(trimmed);
  if (onlyPhoneChars) {
    return { title: "", firstName: "", lastName: "", phone: trimmed, email: "" };
  }
  const extracted = extractTitleAndNameParts(trimmed);
  return {
    title: extracted.title,
    firstName: extracted.firstName,
    lastName: extracted.lastName,
    phone: "",
    email: "",
  };
}

/**
 * Unified single-box customer autocomplete across:
 * - Registered & walk-in User records
 * - Past guest Orders
 * - Past PaymentRecords
 * Supports inline creation of new Standard Buyer walk-in records (email optional).
 */
export function CustomerLookupInput({
  value,
  newCustomerDraft,
  onSelectExisting,
  onSelectNewDraft,
  onClear,
  autoFocus = false,
  allowCreate = true,
  allowSelectInactive = false,
  placeholder = "Search name, phone number, or email…",
}) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchTick, setSearchTick] = useState(0);
  const [open, setOpen] = useState(false);
  const [creatingNew, setCreatingNew] = useState(false);
  const [draft, setDraft] = useState({
    title: "",
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    businessName: "",
  });

  const containerRef = useRef(null);

  useEffect(() => {
    function onPointerDown(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    if (!open || !liveApi) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setSearchError("");
      try {
        const token = await getValidAccessToken();
        if (!token) {
          if (active) setSearchError("Your session expired. Sign in again to search customers.");
          return;
        }
        const res = await adminApi.lookupCustomers(query.trim(), token);
        if (active) setResults(res?.data || []);
      } catch (err) {
        if (active) {
          setResults([]);
          setSearchError(err?.message || "Could not reach the server to search customers.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open, liveApi, getValidAccessToken, searchTick]);

  // Warn (non-blocking!) if a new customer's phone matches an existing account
  const [phoneMatch, setPhoneMatch] = useState(null);
  useEffect(() => {
    if (!creatingNew || !liveApi) {
      setPhoneMatch(null);
      return;
    }
    const digits = normalizeDigits(draft.phone);
    if (digits.length < 9) {
      setPhoneMatch(null);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.lookupCustomers(digits.slice(-7), token);
        const match = (res?.data || []).find(
          (c) => normalizeDigits(c.phone) === digits && c.userId
        );
        if (active) setPhoneMatch(match || null);
      } catch {
        if (active) setPhoneMatch(null);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [creatingNew, draft.phone, liveApi, getValidAccessToken]);

  function startNewCustomer() {
    const prefill = parsePrefill(query);
    const next = {
      title: prefill.title,
      firstName: prefill.firstName,
      lastName: prefill.lastName,
      phone: prefill.phone,
      email: prefill.email,
      businessName: "",
    };
    setDraft(next);
    setCreatingNew(true);
    setOpen(false);
    onSelectNewDraft?.(next);
  }

  function updateDraft(patch) {
    const base = newCustomerDraft || draft;
    const next = { ...base, ...patch };
    setDraft(next);
    onSelectNewDraft?.(next);
  }

  function handleFirstNameChange(rawVal) {
    const activeDraft = newCustomerDraft || draft;
    const val = String(rawVal || "");
    const match = val.match(/^([A-Za-z]+)\.?\s+(.*)$/);
    if (match) {
      const matchedTitle = TITLE_MAP.get(match[1].toLowerCase());
      if (matchedTitle) {
        const rest = match[2] || "";
        const extracted = extractTitleAndNameParts(`${matchedTitle} ${rest}`);
        updateDraft({
          title: matchedTitle,
          firstName: extracted.firstName,
          lastName: activeDraft.lastName || extracted.lastName,
        });
        return;
      }
    }
    updateDraft({ firstName: val });
  }

  function handleFirstNameBlur() {
    const activeDraft = newCustomerDraft || draft;
    const rawFirst = String(activeDraft.firstName || "").trim();
    if (!rawFirst) return;
    const extracted = extractTitleAndNameParts(rawFirst);
    if (extracted.title && !activeDraft.title) {
      updateDraft({
        title: toProperCase(extracted.title),
        firstName: toProperCase(extracted.firstName),
        lastName: toProperCase(activeDraft.lastName || extracted.lastName),
      });
    } else if (extracted.title && activeDraft.title && extracted.firstName) {
      updateDraft({
        firstName: toProperCase(extracted.firstName),
        lastName: toProperCase(activeDraft.lastName || extracted.lastName),
      });
    } else {
      const nextFirst = toProperCase(rawFirst);
      if (nextFirst !== activeDraft.firstName) {
        updateDraft({ firstName: nextFirst });
      }
    }
  }

  if (value && !creatingNew) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#0D1A3D]/20 bg-[#F4F7FC] px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#0D1A3D] font-display text-xs font-semibold text-[#EAD08B]">
            {getInitials(value.name)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-sm font-semibold text-[#0D1A3D]">
                {value.name}
              </p>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5B6C84] ring-1 ring-inset ring-[#DCE3EE]">
                {value.isGuest ? "Past Guest" : ROLE_LABEL[value.role] || "Standard Buyer"}
              </span>
            </div>
            <p className="truncate text-xs text-[#64748B]">
              {[value.phone, value.email].filter(Boolean).join(" · ") || "No contact info"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onClear?.();
            setQuery("");
          }}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#5B6C84] hover:border-[#0D1A3D] hover:text-[#0D1A3D] sm:h-8"
        >
          <X className="size-3" />
          <span>Change</span>
        </button>
      </div>
    );
  }

  if (creatingNew || newCustomerDraft) {
    const activeDraft = newCustomerDraft || draft;
    return (
      <div className="space-y-3 rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D1A3D]">
            <UserPlus className="size-3.5 text-[#8E6514]" />
            <span>New Standard Buyer (saved for future lookup)</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setCreatingNew(false);
              onClear?.();
            }}
            className="cursor-pointer text-[11px] font-semibold text-[#64748B] hover:text-[#0D1A3D]"
          >
            Back to search
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-[118px_1fr_1fr]">
          <div>
            <label className="block text-[11px] font-semibold text-[#0D1A3D]">
              Title <span className="font-normal text-[#64748B]">(opt.)</span>
            </label>
            <div className="mt-1">
              <Select
                value={activeDraft.title || "__none__"}
                onValueChange={(v) => updateDraft({ title: v === "__none__" ? "" : v })}
                size="md"
                placeholder="None"
                popoverWidth="auto"
                className="h-11 w-full rounded-xl sm:h-10"
                options={[
                  { value: "__none__", label: "None" },
                  ...TITLE_OPTIONS.map((t) => ({ value: t, label: t })),
                ]}
              />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#0D1A3D]">
              First Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              name="hmd_b_fn"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-autocomplete="none"
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              required
              value={activeDraft.firstName}
              onChange={(e) => handleFirstNameChange(e.target.value)}
              onBlur={handleFirstNameBlur}
              placeholder="e.g. James"
              className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3 text-base sm:text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#0D1A3D]">
              Last Name <span className="font-normal text-[#64748B]">(optional)</span>
            </label>
            <input
              type="text"
              name="hmd_b_ln"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-autocomplete="none"
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              value={activeDraft.lastName}
              onChange={(e) => updateDraft({ lastName: e.target.value })}
              onBlur={() => {
                const nextLast = toProperCase(activeDraft.lastName);
                if (nextLast !== activeDraft.lastName) updateDraft({ lastName: nextLast });
              }}
              placeholder="e.g. Okafor"
              className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3 text-base sm:text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10"
            />
          </div>
        </div>
        {activeDraft.title && activeDraft.firstName && (
          <p className="text-[11px] text-[#64748B]">
            Saved as:{" "}
            <strong className="font-semibold text-[#0D1A3D]">
              {[activeDraft.title, activeDraft.firstName, activeDraft.lastName]
                .filter(Boolean)
                .join(" ")}
            </strong>
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-[11px] font-semibold text-[#0D1A3D]">
              Phone Number{" "}
              {String(activeDraft.email || "").trim() ? (
                <span className="font-normal text-[#64748B]">(optional)</span>
              ) : (
                <span className="text-rose-500">*</span>
              )}
            </label>
            <input
              type="text"
              inputMode="tel"
              name="hmd_b_ph"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-autocomplete="none"
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              value={activeDraft.phone}
              onChange={(e) => updateDraft({ phone: e.target.value })}
              placeholder="e.g. 0803 123 4567"
              className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3 text-base sm:text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#0D1A3D]">
              Email{" "}
              {String(activeDraft.phone || "").trim() ? (
                <span className="font-normal text-[#64748B]">(optional)</span>
              ) : (
                <span className="text-rose-500">*</span>
              )}
            </label>
            <input
              type="text"
              inputMode="email"
              name="hmd_b_em"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-autocomplete="none"
              data-lpignore="true"
              data-1p-ignore="true"
              data-bwignore="true"
              data-form-type="other"
              value={activeDraft.email}
              onChange={(e) => updateDraft({ email: e.target.value })}
              placeholder="buyer@example.com"
              className="mt-1 h-11 w-full rounded-xl border border-[#DCE3EE] bg-white px-3 text-base sm:text-xs text-[#0D1A3D] focus:border-[#0D1A3D] focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:h-10"
            />
          </div>
          <p className="text-[11px] text-[#64748B] sm:col-span-2">
            Provide at least a phone number or an email address.
          </p>
        </div>

        {/* Non-blocking duplicate phone notice - visible to both staff and admin */}
        {phoneMatch && (
          phoneMatch.isActive === false ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[11.5px] text-rose-950">
              <span className="inline-flex items-start gap-1.5">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-rose-600" />
                <span>
                  A <strong>deactivated</strong> account (<strong>{phoneMatch.name}</strong>) already uses this phone number.
                  {phoneMatch.deactivationReason
                    ? ` Reason: ${phoneMatch.deactivationReason}.`
                    : ""}{" "}
                  It cannot be assigned to new orders{allowSelectInactive ? "." : " — contact an admin if it should be reactivated."}
                </span>
              </span>
              {allowSelectInactive && (
                <button
                  type="button"
                  onClick={() => {
                    setCreatingNew(false);
                    setPhoneMatch(null);
                    onSelectExisting?.(phoneMatch);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-rose-300 hover:bg-rose-100"
                >
                  <Check className="size-3" />
                  <span>Select deactivated</span>
                </button>
              )}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11.5px] text-amber-950">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle className="size-3.5 shrink-0 text-amber-600" />
                <span>
                  Phone matches <strong>{phoneMatch.name}</strong>. Keep separate or use existing?
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setCreatingNew(false);
                  setPhoneMatch(null);
                  onSelectExisting?.(phoneMatch);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#0D1A3D] ring-1 ring-inset ring-amber-300 hover:bg-amber-100"
              >
                <Check className="size-3" />
                <span>Use existing</span>
              </button>
            </div>
          )
        )}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8494AB]" />
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          name="hmd_lookup_q"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          data-lpignore="true"
          data-1p-ignore="true"
          data-bwignore="true"
          data-form-type="other"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!open) setOpen(true);
          }}
          placeholder={placeholder}
          className="h-11 w-full rounded-xl border border-[#DCE3EE] bg-[#F8FAFC] pl-10 pr-9 text-base text-[#0D1A3D] placeholder:text-[#8494AB] focus:border-[#0D1A3D] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D1A3D]/10 sm:text-sm"
        />
        {query && (
          <button
            type="button"
            aria-label="Clear customer search"
            onClick={() => setQuery("")}
            className="absolute right-2.5 top-1/2 inline-flex size-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#8494AB] hover:bg-[#E8EEF5] hover:text-[#0D1A3D]"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-40 mt-1.5 flex h-[252px] max-h-[42dvh] flex-col overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_18px_40px_-14px_rgba(13,26,61,0.22)]">
          {allowCreate && (
            <div className="shrink-0 border-b border-[#EDF1F7] bg-white p-1.5">
              <button
                type="button"
                onClick={startNewCustomer}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl bg-[#FEF8EA] px-3 py-2 text-left text-xs font-semibold text-[#8E6514] transition-colors hover:bg-[#F9ECCB]"
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]">
                  <UserPlus className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {query.trim()
                    ? `Add "${query.trim()}" as a new customer`
                    : "Add a new walk-in / WhatsApp customer"}
                </span>
              </button>
            </div>
          )}

          {/* Subtle progress bar while re-fetching so list never collapses & jumps */}
          {loading && (
            <div className="h-[2px] w-full shrink-0 overflow-hidden bg-[#EEF2FA]">
              <div className="h-full w-1/2 animate-pulse bg-[#0D1A3D]/60" />
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 [scrollbar-gutter:stable]">
            {loading && results.length === 0 ? (
              <div className="flex h-full items-center justify-center px-3 py-6 text-center text-xs text-[#64748B]">
                Searching customers…
              </div>
            ) : searchError ? (
              <div className="m-1 flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-800">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-rose-600" />
                  <span>{searchError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSearchTick((t) => t + 1)}
                  className="shrink-0 cursor-pointer font-semibold underline underline-offset-2 hover:text-rose-950"
                >
                  Retry
                </button>
              </div>
            ) : (allowCreate ? results : results.filter((c) => c.source !== "guest_order" && (c.userId || c.id))).length === 0 ? (
              <div className="flex h-full items-center justify-center px-3 py-6 text-center text-xs text-[#64748B]">
                {query.trim()
                  ? allowCreate
                    ? "No existing match found. Add them as a new customer above."
                    : "No matching customer account found."
                  : "Start typing a name, phone number, or email."}
              </div>
            ) : (
              <ul className={`space-y-0.5 transition-opacity ${loading ? "opacity-60" : "opacity-100"}`}>
                {(allowCreate ? results : results.filter((c) => c.source !== "guest_order" && (c.userId || c.id))).map((c) => {
                  const isInactive = c.isActive === false;
                  const blocked = isInactive && !allowSelectInactive;
                  return (
                    <li key={c.id}>
                      <button
                        type="button"
                        disabled={blocked}
                        onClick={() => {
                          if (blocked) return;
                          setOpen(false);
                          setQuery("");
                          onSelectExisting?.(c);
                        }}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left transition-colors ${
                          blocked
                            ? "cursor-not-allowed bg-slate-50/80 opacity-70"
                            : "cursor-pointer hover:bg-[#F4F7FC]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={`flex size-8 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-semibold ${
                              isInactive
                                ? "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200"
                                : "bg-[#EEF2FA] text-[#0D1A3D]"
                            }`}
                          >
                            {getInitials(c.name)}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p
                                className={`truncate text-[13px] font-semibold ${
                                  isInactive ? "text-[#475569]" : "text-[#0D1A3D]"
                                }`}
                              >
                                {c.name}
                              </p>
                              {isInactive ? (
                                <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                                  Deactivated
                                </span>
                              ) : (
                                <span
                                  className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-semibold ${
                                    c.source === "guest_order"
                                      ? "bg-amber-50 text-amber-800"
                                      : c.role === "wholesale" || c.role === "premium_wholesale"
                                        ? "bg-sky-50 text-sky-800"
                                        : "bg-[#F1F5F9] text-[#5B6C84]"
                                  }`}
                                >
                                  {c.source === "guest_order"
                                    ? "Past guest"
                                    : ROLE_LABEL[c.role] || "Buyer"}
                                </span>
                              )}
                            </div>
                            <p className="truncate text-[11px] text-[#64748B]">
                              {blocked
                                ? [
                                    [c.phone, c.email].filter(Boolean).join(" · ") || "No contact",
                                    "Disabled · cannot assign",
                                  ].join(" · ")
                                : [c.phone, c.email].filter(Boolean).join(" · ") || "No contact"}
                            </p>
                          </div>
                        </div>
                        {c.ordersCount > 0 && (
                          <span className="shrink-0 rounded-full bg-[#EEF2FA] px-2 py-0.5 text-[10px] font-semibold text-[#0D1A3D] tabular-nums">
                            {c.ordersCount} {c.ordersCount === 1 ? "order" : "orders"}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
