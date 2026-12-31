"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  CheckCircle2,
  GitMerge,
  Loader2,
  Package,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { formatNaira } from "@/lib/format";
import { CustomerLookupInput } from "@/components/admin/CustomerLookupInput";

const ROLE_LABEL = {
  retail: "Standard Buyer",
  wholesale_applicant: "Applicant",
  wholesale: "Distributor",
  premium_wholesale: "Premium Distributor",
};

function AccountCard({ title, user, tone = "neutral" }) {
  if (!user) return null;
  const toneClass =
    tone === "target"
      ? "border-emerald-200 bg-emerald-50/35"
      : "border-amber-200 bg-amber-50/35";
  const badgeClass =
    tone === "target"
      ? "bg-emerald-100 text-emerald-800"
      : "bg-amber-100 text-amber-800";

  return (
    <div className={`min-w-0 rounded-xl border p-3.5 ${toneClass}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] ${badgeClass}`}>
          {title}
        </span>
        <span className="truncate text-[10.5px] font-medium text-[#64748B]">
          {ROLE_LABEL[user.role] || user.role}
        </span>
      </div>
      <p className="mt-2 truncate text-[13.5px] font-semibold text-[#0D1A3D]">
        {user.name}
      </p>
      <p className="mt-0.5 truncate text-[11px] text-[#5B6C84]">
        {user.email || "No email"}
        {user.email ? (user.emailVerified ? " · Verified" : " · Unverified") : ""}
      </p>
      <p className="truncate text-[11px] text-[#5B6C84]">
        {user.phone || "No phone"}
        {user.businessName ? ` · ${user.businessName}` : ""}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-black/6 pt-2 text-[11px] tabular-nums">
        <span className="font-semibold text-[#0D1A3D]">
          {user.ordersCount || 0} {user.ordersCount === 1 ? "order" : "orders"}
        </span>
        <span className="text-[#CBD5E1]">·</span>
        <span className="text-[#475569]">{formatNaira(user.totalSpend || 0)}</span>
        {user.isActive === false && (
          <span className="rounded-full bg-slate-200/80 px-1.5 py-0.5 text-[9.5px] font-semibold text-slate-700">
            Inactive
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * Admin-only modal for:
 * - Tab "merge": Merge an unverified / duplicate customer account into another account (with dry-run preview & swap direction).
 * - Tab "assign": Assign unassigned (guest) orders to a customer account while preserving historical order snapshots.
 */
export function CustomerMergeModal({
  open,
  onOpenChange,
  initialTab = "merge",
  initialSource = null,
  initialTarget = null,
  initialOrderRefs = [],
  onCompleted = null,
}) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);

  const [tab, setTab] = useState(initialTab);
  const [sourceUser, setSourceUser] = useState(initialSource);
  const [targetUser, setTargetUser] = useState(initialTarget);
  const [preview, setPreview] = useState(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [fillMissingContact, setFillMissingContact] = useState(true);
  const [copyMissingEmail, setCopyMissingEmail] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Assign Guest Orders tab state
  const [guestQuery, setGuestQuery] = useState("");
  const [guestOrders, setGuestOrders] = useState([]);
  const [loadingGuests, setLoadingGuests] = useState(false);
  const [selectedRefs, setSelectedRefs] = useState(new Set(initialOrderRefs));

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setSourceUser(initialSource);
    setTargetUser(initialTarget);
    setPreview(null);
    setPreviewError("");
    setFillMissingContact(true);
    setCopyMissingEmail(false);
    setReason("");
    setGuestQuery("");
    setSelectedRefs(new Set(initialOrderRefs || []));
  }, [open, initialTab, initialSource, initialTarget, initialOrderRefs]);

  const sourceId = sourceUser?.id || sourceUser?._id || "";
  const targetId = targetUser?.id || targetUser?._id || "";

  // Auto-load dry-run preview whenever both source and target are picked on Merge tab
  useEffect(() => {
    if (!open || tab !== "merge" || !sourceId || !targetId) {
      setPreview(null);
      setPreviewError("");
      return;
    }
    if (sourceId === targetId) {
      setPreview(null);
      setPreviewError("Choose two different customer accounts.");
      return;
    }

    let cancelled = false;
    (async () => {
      setLoadingPreview(true);
      setPreviewError("");
      try {
        const token = await getValidAccessToken();
        if (!token) throw new Error("Session expired. Please sign in again.");
        const res = await adminApi.previewCustomerMerge(sourceId, targetId, token);
        if (!cancelled) {
          setPreview(res?.data || null);
          setCopyMissingEmail(false);
        }
      } catch (err) {
        if (!cancelled) {
          setPreview(null);
          setPreviewError(err?.message || "Could not load merge preview.");
        }
      } finally {
        if (!cancelled) setLoadingPreview(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, tab, sourceId, targetId, getValidAccessToken]);

  const fetchGuestOrders = useCallback(
    async (queryText = "") => {
      setLoadingGuests(true);
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const matchUserId = targetId || sourceId || "";
        const res = await adminApi.getUnassignedOrders(
          { q: queryText.trim(), matchUserId, limit: 50 },
          token
        );
        setGuestOrders(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        toast.error(err?.message || "Could not load unassigned orders.");
      } finally {
        setLoadingGuests(false);
      }
    },
    [getValidAccessToken, targetId, sourceId]
  );

  useEffect(() => {
    if (!open || tab !== "assign") return;
    const timer = setTimeout(() => {
      void fetchGuestOrders(guestQuery);
    }, 180);
    return () => clearTimeout(timer);
  }, [open, tab, guestQuery, fetchGuestOrders]);

  const assignTarget = targetUser || sourceUser;
  const assignTargetId = assignTarget?.id || assignTarget?._id || "";

  const selectedTotal = useMemo(() => {
    let sum = 0;
    for (const o of guestOrders) {
      if (selectedRefs.has(o.orderRef) && o.status !== "Cancelled") {
        sum += Number(o.total) || 0;
      }
    }
    return sum;
  }, [guestOrders, selectedRefs]);

  function handleSwapDirection() {
    const prevSource = sourceUser;
    const prevTarget = targetUser;
    setSourceUser(prevTarget);
    setTargetUser(prevSource);
  }

  function toggleOrderRef(ref) {
    setSelectedRefs((prev) => {
      const next = new Set(prev);
      if (next.has(ref)) next.delete(ref);
      else next.add(ref);
      return next;
    });
  }

  async function handleConfirmMerge() {
    if (!preview || !sourceId || !targetId || submitting) return;
    setSubmitting(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Session expired. Please sign in again.");
      const res = await adminApi.mergeCustomers(
        sourceId,
        {
          targetUserId: targetId,
          fillMissingContact,
          copyMissingEmailIfTargetEmpty: Boolean(preview.canCopyEmailToTarget && copyMissingEmail),
          reason: reason.trim(),
        },
        token
      );
      toast.success(
        `Merged ${res?.data?.sourceName || "account"} into ${res?.data?.targetName || "target"} (${res?.data?.movedOrderRefs?.length || 0} orders moved).`
      );
      onOpenChange?.(false);
      onCompleted?.({ kind: "merge", data: res?.data });
    } catch (err) {
      toast.error(err?.message || "Could not merge accounts.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssignOrders() {
    if (!assignTargetId || selectedRefs.size === 0 || submitting) return;
    setSubmitting(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Session expired. Please sign in again.");
      const res = await adminApi.assignGuestOrders(
        assignTargetId,
        Array.from(selectedRefs),
        token
      );
      toast.success(
        `Assigned ${res?.data?.assignedOrderRefs?.length || 0} unassigned orders to ${res?.data?.targetName || "customer"}.`
      );
      onOpenChange?.(false);
      onCompleted?.({ kind: "assign", data: res?.data });
    } catch (err) {
      toast.error(err?.message || "Could not assign orders.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/45 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-3 top-1/2 z-50 mx-auto flex max-h-[90dvh] w-auto max-w-[700px] -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-[#DCE3EE] bg-white shadow-[0_32px_70px_-20px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-x-auto sm:left-1/2 sm:w-[min(94vw,700px)] sm:-translate-x-1/2">
          {/* Light Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#E5EBF3] bg-[#F7F9FC] px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#0D1A3D] ring-1 ring-[#DCE3EE]">
                <GitMerge className="size-4" strokeWidth={1.9} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-[16px] font-semibold text-[#0D1A3D]">
                  Merge Accounts &amp; Assign Orders
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-0.5 text-xs text-[#64748B]">
                  Historical order snapshots stay intact. Source accounts are archived safely.
                </DialogPrimitive.Description>
              </div>
            </div>
            <DialogPrimitive.Close
              aria-label="Close modal"
              className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Tabs */}
          <div className="border-b border-[#EEF2F7] bg-white px-5 pt-3">
            <div className="inline-flex rounded-xl border border-[#E3EAF4] bg-[#F4F7FB] p-1">
              {[
                { id: "merge", label: "Merge Account", icon: GitMerge },
                { id: "assign", label: "Assign Guest Orders", icon: ShoppingBag },
              ].map(({ id, label, icon: Icon }) => {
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
                  </button>
                );
              })}
            </div>
          </div>

          {/* Body */}
          <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain p-5">
            {tab === "merge" ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                      Source (will be archived)
                    </span>
                    <CustomerLookupInput
                      value={sourceUser}
                      newCustomerDraft={null}
                      allowCreate={false}
                      allowSelectInactive={true}
                      placeholder="Search duplicate / unverified account…"
                      onSelectExisting={(cust) => {
                        if (!cust.userId && !cust.id) return;
                        setSourceUser({
                          id: cust.userId || cust.id,
                          name: cust.name,
                          email: cust.email,
                          phone: cust.phone,
                          businessName: cust.businessName,
                          role: cust.role,
                        });
                      }}
                      onClear={() => setSourceUser(null)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                      Target (account to keep)
                    </span>
                    <CustomerLookupInput
                      value={targetUser}
                      newCustomerDraft={null}
                      allowCreate={false}
                      placeholder="Search target customer account…"
                      onSelectExisting={(cust) => {
                        if (!cust.userId && !cust.id) return;
                        setTargetUser({
                          id: cust.userId || cust.id,
                          name: cust.name,
                          email: cust.email,
                          phone: cust.phone,
                          businessName: cust.businessName,
                          role: cust.role,
                        });
                      }}
                      onClear={() => setTargetUser(null)}
                    />
                  </div>
                </div>

                {sourceId && targetId && sourceId !== targetId && (
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={handleSwapDirection}
                      className="inline-flex h-8 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-[#F7F9FC] px-3 text-[11px] font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-white"
                    >
                      <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                      <span>Swap direction</span>
                    </button>
                  </div>
                )}

                {loadingPreview && (
                  <div className="flex items-center justify-center gap-2 rounded-xl border border-[#EEF2F7] bg-[#FAFBFD] py-8 text-xs font-medium text-[#5B6C84]">
                    <Loader2 className="size-4 animate-spin text-[#0D1A3D]" />
                    <span>Calculating records to merge…</span>
                  </div>
                )}

                {previewError && (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                    <AlertTriangle className="size-4 shrink-0 text-rose-600" />
                    <span>{previewError}</span>
                  </div>
                )}

                {preview && !loadingPreview && (
                  <div className="space-y-3.5">
                    <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                      <AccountCard title="Archive Source" user={preview.source} tone="source" />
                      <span className="hidden size-8 items-center justify-center rounded-full border border-[#DCE3EE] bg-[#F7F9FC] text-[#5B6C84] sm:flex">
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </span>
                      <AccountCard title="Keep Target" user={preview.target} tone="target" />
                    </div>

                    {/* Records moving */}
                    <div className="overflow-hidden rounded-xl border border-[#E3EAF4] bg-white">
                      <div className="border-b border-[#EEF2F7] bg-[#F4F7FB] px-3.5 py-2 text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#526379]">
                        Records moving to {preview.target.name}
                      </div>
                      <div className="grid grid-cols-3 gap-2 p-3 text-center text-xs tabular-nums sm:grid-cols-6">
                        {[
                          { label: "Orders", value: preview.counts.orders },
                          { label: "Payments", value: preview.counts.payments },
                          { label: "Uploads", value: preview.counts.uploads },
                          { label: "Reviews", value: preview.counts.reviews },
                          { label: "Alerts", value: preview.counts.productAlerts },
                          { label: "Addresses", value: preview.counts.addressesToAdd },
                        ].map((s) => (
                          <div key={s.label} className="rounded-lg bg-[#F8FAFC] px-2 py-2">
                            <p className="font-display text-sm font-bold text-[#0D1A3D]">
                              {s.value}
                            </p>
                            <p className="mt-0.5 text-[10px] text-[#64748B]">{s.label}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {preview.warnings?.length > 0 && (
                      <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                        {preview.warnings.map((w, idx) => (
                          <p key={idx} className="flex items-start gap-2">
                            <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-amber-600" />
                            <span>{w}</span>
                          </p>
                        ))}
                      </div>
                    )}

                    {preview.conflicts?.length > 0 && (
                      <div className="space-y-1.5 rounded-xl border border-[#E3EAF4] bg-[#FAFBFD] p-3 text-xs">
                        <p className="font-semibold text-[#0D1A3D]">Field differences</p>
                        {preview.conflicts.map((c) => (
                          <p key={c.field} className="text-[11.5px] text-[#475569]">
                            <strong className="font-semibold text-[#0D1A3D]">{c.label}:</strong>{" "}
                            Source <span className="font-mono">{c.sourceValue || "-"}</span> · Target{" "}
                            <span className="font-mono">{c.targetValue || "empty"}</span>{" "}
                            <span className="text-[#64748B]">({c.note})</span>
                          </p>
                        ))}
                      </div>
                    )}

                    {/* Optional safe toggles */}
                    <div className="space-y-2 rounded-xl border border-[#E3EAF4] bg-white p-3 text-xs">
                      <label className="flex cursor-pointer items-center gap-2.5 text-[#334155]">
                        <input
                          type="checkbox"
                          checked={fillMissingContact}
                          onChange={(e) => setFillMissingContact(e.target.checked)}
                          className="size-4 rounded border-[#CBD5E1] text-[#0D1A3D] focus:ring-[#0D1A3D]"
                        />
                        <span>Fill empty phone / business profile fields on target from source</span>
                      </label>
                      {preview.canCopyEmailToTarget && (
                        <label className="flex cursor-pointer items-center gap-2.5 text-[#334155]">
                          <input
                            type="checkbox"
                            checked={copyMissingEmail}
                            onChange={(e) => setCopyMissingEmail(e.target.checked)}
                            className="size-4 rounded border-[#CBD5E1] text-[#0D1A3D] focus:ring-[#0D1A3D]"
                          />
                          <span>
                            Copy source email (<strong className="font-mono">{preview.source.email}</strong>) to target (target has no email)
                          </span>
                        </label>
                      )}
                      <input
                        type="text"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Optional note for audit log (e.g. Same buyer on WhatsApp and web)…"
                        className="mt-1 h-9 w-full rounded-lg border border-[#DCE3EE] bg-[#FAFBFD] px-3 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                    Assign selected orders to
                  </span>
                  <CustomerLookupInput
                    value={assignTarget}
                    newCustomerDraft={null}
                    allowCreate={false}
                    placeholder="Choose customer account…"
                    onSelectExisting={(cust) => {
                      if (!cust.userId && !cust.id) return;
                      setTargetUser({
                        id: cust.userId || cust.id,
                        name: cust.name,
                        email: cust.email,
                        phone: cust.phone,
                        businessName: cust.businessName,
                        role: cust.role,
                      });
                    }}
                    onClear={() => {
                      setTargetUser(null);
                      setSourceUser(null);
                    }}
                  />
                </div>

                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-[#64748B]" />
                  <input
                    type="search"
                    value={guestQuery}
                    onChange={(e) => setGuestQuery(e.target.value)}
                    placeholder="Search unassigned orders by ref, name, phone, or email…"
                    className="h-10 w-full rounded-xl border border-[#DCE3EE] bg-[#FAFBFD] pl-9 pr-3 text-xs text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#0D1A3D] focus:bg-white focus:outline-none"
                  />
                </div>

                {loadingGuests ? (
                  <div className="flex items-center justify-center gap-2 py-8 text-xs text-[#64748B]">
                    <Loader2 className="size-4 animate-spin text-[#0D1A3D]" />
                    <span>Loading unassigned orders…</span>
                  </div>
                ) : guestOrders.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DCE3EE] bg-[#FAFBFD] px-4 py-8 text-center">
                    <Package className="size-6 text-[#94A3B8]" />
                    <p className="mt-2 text-xs font-semibold text-[#0D1A3D]">
                      No unassigned orders found
                    </p>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-[#E3EAF4]">
                    <div className="flex items-center justify-between border-b border-[#E3EAF4] bg-[#F4F7FB] px-3.5 py-2 text-[11px] font-semibold text-[#526379]">
                      <span>{guestOrders.length} unassigned orders</span>
                      <button
                        type="button"
                        onClick={() => {
                          if (selectedRefs.size === guestOrders.length) {
                            setSelectedRefs(new Set());
                          } else {
                            setSelectedRefs(new Set(guestOrders.map((o) => o.orderRef)));
                          }
                        }}
                        className="cursor-pointer text-[#0D1A3D] hover:underline"
                      >
                        {selectedRefs.size === guestOrders.length ? "Clear all" : "Select all"}
                      </button>
                    </div>
                    <ul className="max-h-64 divide-y divide-[#EDF1F7] overflow-y-auto overscroll-contain">
                      {guestOrders.map((o) => {
                        const checked = selectedRefs.has(o.orderRef);
                        return (
                          <li key={o.orderRef}>
                            <label className="flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-xs transition-colors odd:bg-white even:bg-[#F8FAFC] hover:bg-[#EBF2FC]">
                              <div className="flex min-w-0 items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleOrderRef(o.orderRef)}
                                  className="size-4 shrink-0 rounded border-[#CBD5E1] text-[#0D1A3D] focus:ring-[#0D1A3D]"
                                />
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-mono font-semibold text-[#0D1A3D]">
                                      {o.orderRef}
                                    </span>
                                    {o.matchesPhone && (
                                      <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                                        Same phone
                                      </span>
                                    )}
                                    {o.matchesEmail && (
                                      <span className="rounded-full bg-sky-50 px-1.5 py-0.5 text-[9.5px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-200">
                                        {o.emailMatchType === "same_email_alias"
                                          ? "Same email"
                                          : "Similar email"}
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-0.5 truncate text-[11px] text-[#64748B]">
                                    {o.customer?.name || "Guest"}
                                    {o.customer?.phone ? ` · ${o.customer.phone}` : ""}
                                    {o.customer?.email ? ` · ${o.customer.email}` : ""}
                                  </p>
                                </div>
                              </div>
                              <div className="shrink-0 text-right tabular-nums">
                                <p className="font-display font-semibold text-[#0D1A3D]">
                                  {formatNaira(o.total)}
                                </p>
                                <p className="text-[10px] text-[#64748B]">{o.paymentStatus}</p>
                              </div>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-[#E5EBF3] bg-[#F7F9FC] px-5 py-3.5">
            <div className="text-xs text-[#64748B] tabular-nums">
              {tab === "assign" && selectedRefs.size > 0 && (
                <span>
                  <strong className="font-semibold text-[#0D1A3D]">{selectedRefs.size}</strong>{" "}
                  selected · {formatNaira(selectedTotal)}
                </span>
              )}
              {tab === "merge" && preview && (
                <span>
                  Moves <strong className="font-semibold text-[#0D1A3D]">{preview.counts.orders}</strong>{" "}
                  orders &amp; archives source
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <DialogPrimitive.Close className="inline-flex h-9 cursor-pointer items-center rounded-full border border-[#DCE3EE] bg-white px-4 text-xs font-semibold text-[#475569] hover:border-[#0D1A3D] hover:text-[#0D1A3D]">
                Cancel
              </DialogPrimitive.Close>
              {tab === "merge" ? (
                <button
                  type="button"
                  disabled={!preview || loadingPreview || submitting}
                  onClick={() => void handleConfirmMerge()}
                  className="inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-3.5" />
                  )}
                  <span>Confirm Merge</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!assignTargetId || selectedRefs.size === 0 || submitting}
                  onClick={() => void handleAssignOrders()}
                  className="inline-flex h-9 cursor-pointer touch-manipulation select-none items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-3.5" />
                  )}
                  <span>
                    Assign {selectedRefs.size || ""} {selectedRefs.size === 1 ? "Order" : "Orders"}
                  </span>
                </button>
              )}
            </div>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
