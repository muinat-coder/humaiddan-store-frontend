"use client";

import { useCallback, useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  ArrowRight,
  CheckCircle2,
  GitMerge,
  Loader2,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";

const REASON_META = {
  same_phone: {
    label: "Same phone",
    cls: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  },
  same_email_alias: {
    label: "Same email",
    cls: "bg-sky-50 text-sky-700 ring-sky-200",
  },
  similar_email: {
    label: "Similar email",
    cls: "bg-amber-50 text-amber-800 ring-amber-200",
  },
};

export function CustomerMergeSuggestionsModal({
  open,
  onOpenChange,
  onPickPair = null,
  onPickOrderGroup = null,
}) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const [tab, setTab] = useState("pairs");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({
    accountPairs: [],
    unassignedMatches: [],
    meta: { totalAccountPairs: 0, totalUnassignedGroups: 0, totalUnassignedOrders: 0 },
  });

  const loadSuggestions = useCallback(async () => {
    setLoading(true);
    try {
      const token = await getValidAccessToken();
      if (!token) return;
      const res = await adminApi.getCustomerMergeSuggestions(token);
      if (res?.data) setData(res.data);
    } catch (err) {
      toast.error(err?.message || "Could not check for duplicate accounts.");
    } finally {
      setLoading(false);
    }
  }, [getValidAccessToken]);

  useEffect(() => {
    if (!open) return;
    void loadSuggestions();
  }, [open, loadSuggestions]);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-3 top-1/2 z-50 mx-auto flex max-h-[88dvh] w-auto max-w-[740px] -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_32px_70px_-20px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-x-auto sm:left-1/2 sm:w-[min(94vw,740px)] sm:-translate-x-1/2">
          {/* Light Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#E5EBF3] bg-[#F7F9FC] px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#8E6514] ring-1 ring-[#E9D5A1]">
                <Sparkles className="size-4" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-[16px] font-semibold text-[#0D1A3D]">
                  Duplicate &amp; Merge Checker
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 text-xs text-[#64748B]">
                  Accounts with matching phones, similar emails, or unassigned guest orders.
                </DialogPrimitive.Description>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={loading}
                onClick={() => void loadSuggestions()}
                aria-label="Re-scan duplicates"
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D] disabled:opacity-50"
              >
                <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              </button>
              <DialogPrimitive.Close
                aria-label="Close modal"
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
              >
                <X className="size-4" />
              </DialogPrimitive.Close>
            </div>
          </div>

          {/* Tabs */}
          <div className="border-b border-[#EEF2F7] bg-white px-5 pt-3">
            <div className="inline-flex rounded-xl border border-[#E3EAF4] bg-[#F4F7FB] p-1">
              {[
                {
                  id: "pairs",
                  label: "Duplicate Accounts",
                  count: data.accountPairs.length,
                  icon: GitMerge,
                },
                {
                  id: "orders",
                  label: "Unassigned Orders",
                  count: data.unassignedMatches.length,
                  icon: ShoppingBag,
                },
              ].map(({ id, label, count, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className={`inline-flex h-8.5 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                      active
                        ? "bg-white text-[#0D1A3D] shadow-2xs ring-1 ring-inset ring-[#DCE3EE]"
                        : "text-[#5B6C84] hover:text-[#0D1A3D]"
                    }`}
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                    <span>{label}</span>
                    <span className="rounded-full bg-[#EEF2FA] px-1.5 py-0.5 text-[10px] font-bold text-[#0D1A3D] tabular-nums">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain p-5">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs font-medium text-[#5B6C84]">
                <Loader2 className="size-4 animate-spin text-[#0D1A3D]" />
                <span>Scanning customers and unassigned orders…</span>
              </div>
            ) : tab === "pairs" ? (
              data.accountPairs.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE3EE] bg-[#FAFBFD] px-4 py-12 text-center">
                  <CheckCircle2 className="size-7 text-emerald-600" />
                  <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                    No duplicate accounts found
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-[#64748B]">
                    All active and inactive customer records have distinct phone numbers and emails.
                  </p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {data.accountPairs.map((pair) => {
                    const source =
                      pair.accounts.find((a) => a.id === pair.suggestedSourceId) ||
                      pair.accounts[0];
                    const target =
                      pair.accounts.find((a) => a.id === pair.suggestedTargetId) ||
                      pair.accounts[1];
                    return (
                      <li
                        key={pair.key}
                        className="rounded-xl border border-[#E3EAF4] bg-[#FAFBFD] p-3.5 transition-colors hover:border-[#CBD7E8] hover:bg-white"
                      >
                        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {pair.reasons.map((r) => {
                              const meta = REASON_META[r] || {
                                label: r,
                                cls: "bg-slate-100 text-slate-700 ring-slate-200",
                              };
                              return (
                                <span
                                  key={r}
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${meta.cls}`}
                                >
                                  {meta.label}
                                </span>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() => onPickPair?.({ source, target })}
                            className="inline-flex h-8 cursor-pointer touch-manipulation select-none items-center gap-1 rounded-full bg-[#0D1A3D] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#162857]"
                          >
                            <span>Review &amp; Merge</span>
                            <ArrowRight className="size-3" />
                          </button>
                        </div>
                        <div className="grid gap-2 text-xs sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                          <div className="min-w-0 rounded-lg border border-amber-200/80 bg-white px-3 py-2">
                            <p className="truncate font-semibold text-[#0D1A3D]">{source.name}</p>
                            <p className="truncate text-[11px] text-[#64748B]">
                              {source.email || "No email"} · {source.phone || "No phone"}
                            </p>
                            <p className="mt-1 text-[10.5px] text-[#5B6C84] tabular-nums">
                              {source.ordersCount} orders · {formatNaira(source.totalSpend)}
                              {!source.emailVerified && source.email ? " · Unverified" : ""}
                            </p>
                          </div>
                          <ArrowRight className="hidden size-4 text-[#94A3B8] sm:block" />
                          <div className="min-w-0 rounded-lg border border-emerald-200/80 bg-white px-3 py-2">
                            <p className="truncate font-semibold text-[#0D1A3D]">{target.name}</p>
                            <p className="truncate text-[11px] text-[#64748B]">
                              {target.email || "No email"} · {target.phone || "No phone"}
                            </p>
                            <p className="mt-1 text-[10.5px] text-[#5B6C84] tabular-nums">
                              {target.ordersCount} orders · {formatNaira(target.totalSpend)}
                              {target.emailVerified ? " · Verified" : ""}
                            </p>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )
            ) : data.unassignedMatches.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE3EE] bg-[#FAFBFD] px-4 py-12 text-center">
                <CheckCircle2 className="size-7 text-emerald-600" />
                <p className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                  No matching unassigned orders
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#64748B]">
                  {data.meta.totalUnassignedOrders > 0
                    ? `${data.meta.totalUnassignedOrders} guest orders exist, but none share a matching phone or email with an existing account.`
                    : "Every order is already linked to a customer account."}
                </p>
              </div>
            ) : (
              <ul className="space-y-3">
                {data.unassignedMatches.map((grp) => (
                  <li
                    key={grp.userId}
                    className="rounded-xl border border-[#E3EAF4] bg-[#FAFBFD] p-3.5 transition-colors hover:border-[#CBD7E8] hover:bg-white"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-[13.5px] font-semibold text-[#0D1A3D]">
                            {grp.user.name}
                          </p>
                          {grp.reasons.map((r) => {
                            const meta = REASON_META[r] || {
                              label: r,
                              cls: "bg-slate-100 text-slate-700 ring-slate-200",
                            };
                            return (
                              <span
                                key={r}
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${meta.cls}`}
                              >
                                {meta.label}
                              </span>
                            );
                          })}
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                          {grp.user.email || "No email"} · {grp.user.phone || "No phone"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onPickOrderGroup?.({
                            target: grp.user,
                            orderRefs: grp.orders.map((o) => o.orderRef),
                          })
                        }
                        className="inline-flex h-8 shrink-0 cursor-pointer touch-manipulation select-none items-center gap-1 rounded-full bg-[#0D1A3D] px-3 text-[11px] font-semibold text-white transition-colors hover:bg-[#162857]"
                      >
                        <span>Assign {grp.orders.length}</span>
                        <ArrowRight className="size-3" />
                      </button>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-[#E8EEF5] pt-2.5">
                      {grp.orders.map((o) => (
                        <span
                          key={o.orderRef}
                          className="inline-flex items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 py-0.5 font-mono text-[10.5px] font-medium text-[#334155] tabular-nums"
                        >
                          <span>{o.orderRef}</span>
                          <span className="text-[#94A3B8]">·</span>
                          <span>{formatNaira(o.total)}</span>
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
