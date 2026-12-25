"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  Building2,
  Instagram,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  Store,
  X,
} from "lucide-react";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { Button } from "@/components/ui/button";
import { commerceApi } from "@/lib/api-client";

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "HS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function normalizeWhatsAppUrl(raw, businessName) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  let normalized = digits;
  if (normalized.startsWith("0") && normalized.length === 11) {
    normalized = `234${normalized.slice(1)}`;
  } else if (normalized.length === 10 && /^[789]/.test(normalized)) {
    normalized = `234${normalized}`;
  }
  const msg = encodeURIComponent(
    `Hello ${businessName || "there"}, I found your store on the Humaiddan Stores Distributors directory and would like to enquire about stock.`
  );
  return `https://wa.me/${normalized}?text=${msg}`;
}

function normalizePhoneHref(raw) {
  const cleaned = String(raw || "").replace(/[^\d+]/g, "");
  return cleaned ? `tel:${cleaned}` : "";
}

function normalizeInstagram(raw) {
  const handle = String(raw || "")
    .trim()
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/^@+/, "")
    .replace(/\/+$/, "");
  if (!handle) return null;
  return {
    handle: `@${handle}`,
    url: `https://www.instagram.com/${encodeURIComponent(handle)}/`,
  };
}

function DistributorCard({ distributor }) {
  const isPremium = distributor.role === "premium_wholesale";
  const displayName = distributor.businessName || distributor.name || "Authorized Distributor";
  const locationParts = [
    distributor.businessAddress,
    distributor.businessCity,
    distributor.businessState,
  ]
    .map((v) => String(v || "").trim())
    .filter(Boolean);
  const addressText = locationParts.join(", ");

  const waUrl = normalizeWhatsAppUrl(distributor.whatsapp, displayName);
  const telHref = normalizePhoneHref(distributor.businessPhone);
  const ig = normalizeInstagram(distributor.instagramHandle);

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-[#E5EBF3] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFD8E6] hover:shadow-[0_14px_36px_-18px_rgba(13,26,61,0.18)]">
      {isPremium && (
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[3px] bg-accent-400"
        />
      )}

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        {/* Identity Header */}
        <div className="flex items-start gap-4">
          {distributor.logoUrl ? (
            <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-[#E5EBF3] bg-[#F7F9FC]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={distributor.logoUrl}
                alt={`${displayName} logo`}
                className="size-full object-cover"
              />
            </div>
          ) : (
            <div
              aria-hidden="true"
              className={`flex size-14 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold ${
                isPremium
                  ? "bg-[#0D1A3D] text-[#EAD08B]"
                  : "bg-[#F2F5FA] text-[#0D1A3D] ring-1 ring-inset ring-[#E2E8F0]"
              }`}
            >
              {getInitials(displayName)}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                  isPremium
                    ? "bg-[#FEF8EA] text-[#8E6514] ring-[#E6CFA0]"
                    : "bg-sky-50 text-sky-800 ring-sky-200"
                }`}
              >
                {isPremium && (
                  <Award className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />
                )}
                <span>{distributor.tier || (isPremium ? "Premium Distributor" : "Distributor")}</span>
              </span>
            </div>

            <h3 className="mt-2 line-clamp-2 font-display text-lg font-semibold leading-snug text-[#0D1A3D]">
              {displayName}
            </h3>

            {distributor.name &&
              distributor.name.trim().toLowerCase() !== displayName.trim().toLowerCase() && (
                <p className="mt-0.5 truncate text-xs text-[#64748B]">
                  Contact: {distributor.name}
                </p>
              )}
          </div>
        </div>

        {/* Bio */}
        {distributor.bio && (
          <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-[#475569]">
            {distributor.bio}
          </p>
        )}

        {/* Address */}
        {addressText && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#EEF2F7] bg-[#F8FAFC] px-3.5 py-3 text-xs leading-relaxed text-[#334155]">
            <MapPin
              className="mt-0.5 size-3.5 shrink-0 text-[#8E6514]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span>{addressText}</span>
          </div>
        )}

        {/* Spacer */}
        <div className="mt-auto pt-5">
          {/* Contact Actions */}
          {(waUrl || telHref || ig) ? (
            <div className="flex flex-wrap items-center gap-2 border-t border-[#EEF2F7] pt-4">
              {waUrl && (
                <a
                  href={waUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-emerald-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  <MessageCircle className="size-3.5 shrink-0" aria-hidden="true" />
                  <span>WhatsApp</span>
                </a>
              )}
              {telHref && (
                <a
                  href={telHref}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D]/35 hover:bg-[#F7F9FC]"
                >
                  <Phone className="size-3.5 shrink-0 text-[#64748B]" aria-hidden="true" />
                  <span>Call</span>
                </a>
              )}
              {ig && (
                <a
                  href={ig.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-[#475569] transition-colors hover:border-[#0D1A3D]/35 hover:text-[#0D1A3D]"
                >
                  <Instagram className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="max-w-[120px] truncate">{ig.handle}</span>
                </a>
              )}
            </div>
          ) : (
            <p className="border-t border-[#EEF2F7] pt-4 text-xs text-[#94A3B8]">
              Contact details will appear here once updated by this distributor.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-10">
      {[0, 1].map((groupIdx) => (
        <div key={groupIdx} className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="size-9 animate-pulse rounded-xl bg-[#E9EEF5]" />
            <div className="h-6 w-36 animate-pulse rounded-lg bg-[#E9EEF5]" />
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((cardIdx) => (
              <div
                key={cardIdx}
                className="rounded-2xl border border-[#E5EBF3] bg-white p-6"
              >
                <div className="flex items-center gap-4">
                  <div className="size-14 animate-pulse rounded-xl bg-[#EEF2F7]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-24 animate-pulse rounded-full bg-[#EEF2F7]" />
                    <div className="h-5 w-4/5 animate-pulse rounded-md bg-[#E9EEF5]" />
                  </div>
                </div>
                <div className="mt-5 h-12 animate-pulse rounded-xl bg-[#F4F6FA]" />
                <div className="mt-5 flex gap-2 border-t border-[#EEF2F7] pt-4">
                  <div className="h-9 w-24 animate-pulse rounded-full bg-[#E9EEF5]" />
                  <div className="h-9 w-20 animate-pulse rounded-full bg-[#EEF2F7]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function DistributorsDirectory() {
  const [distributors, setDistributors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedState, setSelectedState] = useState("ALL");

  const loadDistributors = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await commerceApi.getPublicDistributors();
      const list = Array.isArray(res?.data) ? res.data : [];
      setDistributors(list);
    } catch (err) {
      setError(
        err?.message || "We could not load our distributors right now. Please try again."
      );
      setDistributors([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDistributors();
  }, [loadDistributors]);

  // All available states with total counts
  const stateOptions = useMemo(() => {
    const counts = new Map();
    for (const d of distributors) {
      const st = String(d.businessState || "Lagos").trim() || "Lagos";
      counts.set(st, (counts.get(st) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([state, count]) => ({ state, count }))
      .sort((a, b) => a.state.localeCompare(b.state));
  }, [distributors]);

  // Filtered and grouped by state
  const filteredGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = distributors.filter((d) => {
      const st = String(d.businessState || "Lagos").trim() || "Lagos";
      if (selectedState !== "ALL" && st !== selectedState) return false;
      if (!q) return true;
      const hay = [
        d.businessName,
        d.name,
        d.businessCity,
        d.businessState,
        d.businessAddress,
        d.bio,
        d.tier,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });

    const grouped = new Map();
    for (const d of filtered) {
      const st = String(d.businessState || "Lagos").trim() || "Lagos";
      if (!grouped.has(st)) grouped.set(st, []);
      grouped.get(st).push(d);
    }

    return Array.from(grouped.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([state, items]) => ({
        state,
        items: [...items].sort((a, b) => {
          const aPrem = a.role === "premium_wholesale" ? 0 : 1;
          const bPrem = b.role === "premium_wholesale" ? 0 : 1;
          if (aPrem !== bPrem) return aPrem - bPrem;
          return String(a.businessName || a.name).localeCompare(
            String(b.businessName || b.name)
          );
        }),
      }));
  }, [distributors, search, selectedState]);

  const totalVisible = useMemo(
    () => filteredGroups.reduce((sum, g) => sum + g.items.length, 0),
    [filteredGroups]
  );

  const hasFilters = Boolean(search.trim()) || selectedState !== "ALL";

  const clearFilters = () => {
    setSearch("");
    setSelectedState("ALL");
  };

  return (
    <>
      <PageHeroBanner
        eyebrow="Authorized Network"
        title="Find a Distributor"
        description="Shop Humaiddan Stores stock closer to you. Browse approved distributors and premium partners grouped by state across Nigeria."
        breadcrumbs={[
          { label: "Home", href: "/home" },
          { label: "Distributors" },
        ]}
        rightSlot={
          !loading && distributors.length > 0 ? (
            <div className="flex items-center gap-6 rounded-2xl border border-white/15 bg-white/8 px-5 py-3.5 backdrop-blur-xs">
              <div>
                <p className="font-display text-2xl font-bold leading-none text-white tabular-nums">
                  {distributors.length}
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-white/65">
                  {distributors.length === 1 ? "Distributor" : "Distributors"}
                </p>
              </div>
              <span aria-hidden="true" className="h-8 w-px bg-white/15" />
              <div>
                <p className="font-display text-2xl font-bold leading-none text-accent-300 tabular-nums">
                  {stateOptions.length}
                </p>
                <p className="mt-1 text-[11px] font-medium uppercase tracking-[0.12em] text-white/65">
                  {stateOptions.length === 1 ? "State" : "States"}
                </p>
              </div>
            </div>
          ) : null
        }
      />

      <section className="bg-[#F6F8FB] py-10 sm:py-14 lg:py-16">
        <div className="site-container space-y-8 sm:space-y-10">
          {/* Search & State Filter Bar */}
          {!loading && !error && distributors.length > 0 && (
            <div className="rounded-2xl border border-[#E5EBF3] bg-white p-4 shadow-[0_1px_2px_rgba(13,26,61,0.03)] sm:p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-md">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#94A3B8]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by business name, city, or street..."
                    aria-label="Search distributors"
                    className="h-11 w-full rounded-full border border-[#DCE3EE] bg-[#F8FAFC] pl-10 pr-9 text-sm text-[#0D1A3D] placeholder:text-[#94A3B8] transition-colors focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                  {search && (
                    <button
                      type="button"
                      onClick={() => setSearch("")}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-[#E5EBF3] hover:text-[#0D1A3D]"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3 text-xs text-[#64748B]">
                  <span className="tabular-nums">
                    Showing{" "}
                    <strong className="font-semibold text-[#0D1A3D]">
                      {totalVisible}
                    </strong>{" "}
                    of {distributors.length}
                  </span>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="cursor-pointer font-semibold text-[#8E6514] underline decoration-[#E6CFA0] underline-offset-4 hover:text-[#0D1A3D]"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {/* State Chips */}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#EEF2F7] pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedState("ALL")}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    selectedState === "ALL"
                      ? "bg-[#0D1A3D] text-white"
                      : "border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D]/35 hover:text-[#0D1A3D]"
                  }`}
                >
                  <span>All states</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      selectedState === "ALL"
                        ? "bg-white/15 text-white"
                        : "bg-[#F1F5F9] text-[#64748B]"
                    }`}
                  >
                    {distributors.length}
                  </span>
                </button>

                {stateOptions.map(({ state, count }) => {
                  const active = selectedState === state;
                  return (
                    <button
                      key={state}
                      type="button"
                      onClick={() => setSelectedState(state)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#0D1A3D] text-white"
                          : "border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D]/35 hover:text-[#0D1A3D]"
                      }`}
                    >
                      <span>{state}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                          active
                            ? "bg-white/15 text-white"
                            : "bg-[#F1F5F9] text-[#64748B]"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Main Content */}
          {loading ? (
            <LoadingSkeleton />
          ) : error ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-[#E5EBF3] bg-white p-8 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#FEF8EA] text-[#8E6514]">
                <RefreshCw className="size-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-[#0D1A3D]">
                Could not load distributors
              </h2>
              <p className="mt-2 text-sm text-[#64748B]">{error}</p>
              <Button
                type="button"
                variant="outlineWhite"
                shape="pill"
                size="sm"
                onClick={loadDistributors}
                className="mt-5 h-10 px-5 text-xs font-semibold normal-case tracking-normal"
              >
                <RefreshCw className="size-3.5" aria-hidden="true" />
                <span>Try again</span>
              </Button>
            </div>
          ) : distributors.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-2xl border border-[#E5EBF3] bg-white px-6 py-12 text-center sm:px-10">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#0D1A3D]">
                <Store className="size-6" strokeWidth={1.7} aria-hidden="true" />
              </div>
              <h2 className="mt-5 font-display text-2xl font-semibold text-[#0D1A3D]">
                Our public distributor list is growing
              </h2>
              <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-[#64748B]">
                No approved distributors are listed publicly yet. Apply to stock
                Humaiddan Stores in your state and get featured here once approved.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <Button
                  asChild
                  shape="pill"
                  className="h-11 bg-[#0D1A3D] px-6 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                >
                  <Link href="/distributor/apply">
                    <span>Become a Distributor</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outlineWhite"
                  shape="pill"
                  className="h-11 px-6 text-xs font-semibold normal-case tracking-normal"
                >
                  <Link href="/contact">Contact sales desk</Link>
                </Button>
              </div>
            </div>
          ) : filteredGroups.length === 0 ? (
            <div className="mx-auto max-w-lg rounded-2xl border border-[#E5EBF3] bg-white px-6 py-10 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
                <Search className="size-5" aria-hidden="true" />
              </div>
              <h2 className="mt-4 font-display text-xl font-semibold text-[#0D1A3D]">
                No matching distributors
              </h2>
              <p className="mt-2 text-sm text-[#64748B]">
                Try a different city, business name, or select all states.
              </p>
              <Button
                type="button"
                variant="outlineWhite"
                shape="pill"
                size="sm"
                onClick={clearFilters}
                className="mt-5 h-10 px-5 text-xs font-semibold normal-case tracking-normal"
              >
                Clear filters
              </Button>
            </div>
          ) : (
            <div className="space-y-12">
              {filteredGroups.map(({ state, items }) => (
                <section key={state} aria-labelledby={`state-${state}`}>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#8E6514] ring-1 ring-inset ring-[#E5EBF3]">
                        <MapPin className="size-4" strokeWidth={2} aria-hidden="true" />
                      </span>
                      <h2
                        id={`state-${state}`}
                        className="font-display text-2xl font-semibold tracking-[-0.015em] text-[#0D1A3D]"
                      >
                        {state}
                      </h2>
                      <span className="inline-flex items-center rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#475569] ring-1 ring-inset ring-[#DCE3EE] tabular-nums">
                        {items.length} {items.length === 1 ? "partner" : "partners"}
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((distributor) => (
                      <DistributorCard
                        key={distributor.id}
                        distributor={distributor}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          {/* Become a Distributor Strip */}
          <div className="relative overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white p-6 sm:p-8 lg:p-10">
            <span
              aria-hidden="true"
              className="absolute inset-y-4 left-0 w-[3px] rounded-r-full bg-accent-400"
            />
            <div className="flex flex-col justify-between gap-6 pl-2 sm:flex-row sm:items-center">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#8E6514]">
                  <Building2 className="size-4" aria-hidden="true" />
                  <span>Join the network</span>
                </div>
                <h2 className="mt-2 font-display text-2xl font-semibold leading-snug text-[#0D1A3D]">
                  Want your boutique listed here?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#64748B]">
                  Approved distributors unlock bulk pricing tiers, Quick Order Sheet,
                  and a public listing with their logo, address, and direct contact
                  links grouped by state. Already approved? Update your store details
                  in your dashboard.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Button
                  asChild
                  shape="pill"
                  className="h-11 bg-[#0D1A3D] px-6 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
                >
                  <Link href="/distributor/apply">
                    <span>Become a Distributor</span>
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outlineWhite"
                  shape="pill"
                  className="h-11 px-5 text-xs font-semibold normal-case tracking-normal"
                >
                  <Link href="/dashboard">Manage profile</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
