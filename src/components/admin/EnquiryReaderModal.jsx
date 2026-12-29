"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  Archive,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flag,
  Inbox,
  Mail,
  MailOpen,
  MessageCircle,
  Phone,
  RotateCcw,
  Star,
  StickyNote,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Select } from "@/components/ui/select";
import {
  ENQUIRY_PRIORITY,
  ENQUIRY_PRIORITY_LIST,
  ENQUIRY_PRIORITY_META,
  ENQUIRY_STATUS,
  ENQUIRY_STATUS_LIST,
  ENQUIRY_STATUS_META,
  buildEnquiryWhatsAppUrl,
  formatFullDateTime,
  formatRelativeTime,
  getAvatarTone,
  getEnquiryId,
  getSenderInitials,
} from "@/lib/enquiry-enums";

export function EnquiryReaderModal({
  enquiry,
  open,
  onOpenChange,
  onUpdate,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  positionLabel,
  busyId,
}) {
  const [noteDraft, setNoteDraft] = useState("");
  const [copiedField, setCopiedField] = useState("");

  const id = getEnquiryId(enquiry);
  const isBusy = Boolean(id && busyId === id);

  useEffect(() => {
    setNoteDraft(enquiry?.internalNote || "");
    setCopiedField("");
  }, [id, enquiry?.internalNote]);

  useEffect(() => {
    if (!open) return undefined;
    function handleKeyDown(e) {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "textarea" || tag === "input") return;
      if (e.key === "ArrowLeft" && hasPrev) {
        e.preventDefault();
        onPrev?.();
      } else if (e.key === "ArrowRight" && hasNext) {
        e.preventDefault();
        onNext?.();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, hasPrev, hasNext, onPrev, onNext]);

  async function handleCopy(field, value) {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      toast.success(`${field === "email" ? "Email" : "Phone"} copied`);
      window.setTimeout(() => {
        setCopiedField((cur) => (cur === field ? "" : cur));
      }, 1800);
    } catch {
      toast.error("Could not copy to clipboard.");
    }
  }

  function handleExternalReply(channelLabel) {
    if (
      enquiry &&
      (enquiry.status === ENQUIRY_STATUS.NEW ||
        enquiry.status === ENQUIRY_STATUS.IN_PROGRESS)
    ) {
      toast(`Opened ${channelLabel} reply`, {
        description: "Mark this thread as Replied once sent.",
        action: {
          label: "Mark Replied",
          onClick: () => onUpdate?.(enquiry, { status: ENQUIRY_STATUS.REPLIED }),
        },
      });
    }
  }

  const status = enquiry?.status || ENQUIRY_STATUS.NEW;
  const priority = enquiry?.priority || ENQUIRY_PRIORITY.NORMAL;
  const statusMeta = ENQUIRY_STATUS_META[status] || ENQUIRY_STATUS_META[ENQUIRY_STATUS.NEW];
  const priorityMeta =
    ENQUIRY_PRIORITY_META[priority] || ENQUIRY_PRIORITY_META[ENQUIRY_PRIORITY.NORMAL];
  const topic = enquiry?.topic || "General Enquiry";
  const waUrl = enquiry ? buildEnquiryWhatsAppUrl(enquiry.phone, enquiry.name, topic) : "";
  const noteChanged = noteDraft.trim() !== (enquiry?.internalNote || "").trim();

  return (
    <DialogPrimitive.Root open={open && Boolean(enquiry)} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0A1430]/50" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-24px_64px_-16px_rgba(10,20,48,0.35)] ring-1 ring-[#DCE5F0] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-h-[88dvh] sm:w-[min(94vw,740px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[22px] sm:pb-0 sm:shadow-[0_32px_90px_-24px_rgba(10,20,48,0.42)]"
        >
          {enquiry && (
            <>
              {/* Calm Floating-Feel Top Chrome */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#EDF2F7] bg-[#F8FAFD] px-4 py-3 sm:px-6">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onPrev}
                    disabled={!hasPrev}
                    title="Previous enquiry (Left arrow)"
                    aria-label="Previous enquiry"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#475569] transition-colors hover:bg-white hover:text-[#0D1A3D] hover:shadow-xs disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronLeft className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onNext}
                    disabled={!hasNext}
                    title="Next enquiry (Right arrow)"
                    aria-label="Next enquiry"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#475569] transition-colors hover:bg-white hover:text-[#0D1A3D] hover:shadow-xs disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                  {positionLabel && (
                    <span className="ml-1.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#526379] ring-1 ring-inset ring-[#E3EAF4] tabular-nums">
                      {positionLabel}
                    </span>
                  )}
                  <span className="ml-2 hidden text-[11px] text-[#94A3B8] sm:inline">
                    Use arrow keys to switch
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onUpdate?.(enquiry, { isStarred: !enquiry.isStarred })}
                    title={enquiry.isStarred ? "Remove star" : "Star enquiry"}
                    aria-label={enquiry.isStarred ? "Remove star" : "Star enquiry"}
                    className={`inline-flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors ${
                      enquiry.isStarred
                        ? "bg-amber-50 text-amber-500 hover:bg-amber-100/70"
                        : "text-[#64748B] hover:bg-white hover:text-[#0D1A3D]"
                    }`}
                  >
                    <Star
                      className="size-4"
                      fill={enquiry.isStarred ? "currentColor" : "none"}
                    />
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onUpdate?.(enquiry, { isRead: !enquiry.isRead })}
                    title={enquiry.isRead ? "Mark as unread" : "Mark as read"}
                    aria-label={enquiry.isRead ? "Mark as unread" : "Mark as read"}
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-white hover:text-[#0D1A3D]"
                  >
                    {enquiry.isRead ? (
                      <Mail className="size-4" />
                    ) : (
                      <MailOpen className="size-4" />
                    )}
                  </button>

                  {status !== ENQUIRY_STATUS.ARCHIVED ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onUpdate?.(enquiry, { status: ENQUIRY_STATUS.ARCHIVED })}
                      title="Archive enquiry"
                      aria-label="Archive enquiry"
                      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-white hover:text-[#0D1A3D]"
                    >
                      <Archive className="size-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onUpdate?.(enquiry, { status: ENQUIRY_STATUS.NEW })}
                      title="Move back to Inbox"
                      aria-label="Move back to Inbox"
                      className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-white hover:text-[#0D1A3D]"
                    >
                      <Inbox className="size-4" />
                    </button>
                  )}

                  <span className="mx-1 h-4 w-px bg-[#DDE5F0]" aria-hidden="true" />

                  <DialogPrimitive.Close
                    aria-label="Close reader"
                    className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-white hover:text-[#0D1A3D]"
                  >
                    <X className="size-4" />
                  </DialogPrimitive.Close>
                </div>
              </div>

              {/* Airy Scrollable Editorial Mail View */}
              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6 sm:px-8 sm:py-7">
                {/* Subject + Compact Enum Controls */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${statusMeta.pill}`}
                      >
                        <span className={`size-1.5 rounded-full ${statusMeta.dot}`} />
                        {statusMeta.label}
                      </span>
                      {priority === ENQUIRY_PRIORITY.HIGH && (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${priorityMeta.pill}`}
                        >
                          <Flag className="size-3" />
                          High priority
                        </span>
                      )}
                    </div>
                    <DialogPrimitive.Title className="mt-2.5 font-display text-[21px] font-bold leading-snug tracking-[-0.025em] text-[#0D1A3D] sm:text-[24px]">
                      {topic}
                    </DialogPrimitive.Title>
                  </div>

                  <div className="flex shrink-0 items-center gap-2 sm:pt-1">
                    <Select
                      value={status}
                      disabled={isBusy}
                      onValueChange={(value) => onUpdate?.(enquiry, { status: value })}
                      aria-label="Enquiry status"
                      size="sm"
                      popoverWidth="auto"
                      className="min-w-[132px]"
                      options={ENQUIRY_STATUS_LIST.map((st) => ({
                        value: st,
                        label: st,
                      }))}
                    />
                    <Select
                      value={priority}
                      disabled={isBusy}
                      onValueChange={(value) => onUpdate?.(enquiry, { priority: value })}
                      aria-label="Enquiry priority"
                      size="sm"
                      popoverWidth="auto"
                      leftIcon={Flag}
                      className="min-w-[110px]"
                      options={ENQUIRY_PRIORITY_LIST.map((pr) => ({
                        value: pr,
                        label: pr,
                      }))}
                    />
                  </div>
                </div>

                {/* Refined Sender Row */}
                <div className="mt-6 flex flex-col gap-3 border-t border-[#EEF2F7] pt-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex size-12 shrink-0 items-center justify-center rounded-full font-display text-sm font-bold ring-1 ring-inset ${getAvatarTone(
                        enquiry.name
                      )}`}
                    >
                      {getSenderInitials(enquiry.name)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-[15.5px] font-bold tracking-[-0.01em] text-[#0D1A3D]">
                        {enquiry.name}
                      </p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#64748B]">
                        {enquiry.email && (
                          <button
                            type="button"
                            onClick={() => handleCopy("email", enquiry.email)}
                            className="inline-flex max-w-full cursor-pointer items-center gap-1 rounded px-1 -mx-1 py-0.5 transition-colors hover:bg-[#F1F5FA] hover:text-[#0D1A3D]"
                          >
                            <span className="truncate">{enquiry.email}</span>
                            {copiedField === "email" ? (
                              <Check className="size-3 shrink-0 text-emerald-600" />
                            ) : (
                              <Copy className="size-3 shrink-0 text-[#94A3B8]" />
                            )}
                          </button>
                        )}
                        {enquiry.phone && (
                          <button
                            type="button"
                            onClick={() => handleCopy("phone", enquiry.phone)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded px-1 -mx-1 py-0.5 transition-colors hover:bg-[#F1F5FA] hover:text-[#0D1A3D]"
                          >
                            <span className="tabular-nums">{enquiry.phone}</span>
                            {copiedField === "phone" ? (
                              <Check className="size-3 shrink-0 text-emerald-600" />
                            ) : (
                              <Copy className="size-3 shrink-0 text-[#94A3B8]" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {enquiry.createdAt && (
                    <div className="shrink-0 pl-[62px] sm:pl-0 sm:text-right">
                      <p className="text-[12.5px] font-semibold text-[#334155]">
                        {formatRelativeTime(enquiry.createdAt)}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-[#94A3B8] tabular-nums">
                        {formatFullDateTime(enquiry.createdAt)}
                      </p>
                    </div>
                  )}
                </div>

                {/* Borderless Editorial Message Body */}
                <div className="mt-7 min-h-[120px] pb-7">
                  <p className="whitespace-pre-line text-[15px] leading-[1.82] text-[#1E293B]">
                    {enquiry.message}
                  </p>
                </div>

                {/* Calm Private Team Note */}
                <div className="rounded-2xl bg-[#F6F8FC] p-4 ring-1 ring-inset ring-[#E6ECF4] sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="enquiry-internal-note"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D1A3D]"
                    >
                      <StickyNote className="size-3.5 text-[#5B6C84]" />
                      Internal note
                    </label>
                    <span className="text-[11px] text-[#8494AB]">Only visible to your team</span>
                  </div>
                  <textarea
                    id="enquiry-internal-note"
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add quote details, dispatch check, or follow-up reminder..."
                    className="mt-2.5 w-full resize-none rounded-xl border border-[#DCE5F0] bg-white px-3.5 py-2.5 text-base leading-relaxed text-[#0D1A3D] placeholder:text-[#94A3B8] focus:border-[#2B4C8C] focus:outline-none focus:ring-2 focus:ring-[#2B4C8C]/12 sm:text-[13px]"
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11.5px] text-[#64748B]">
                      {enquiry.handledByName ? (
                        <span>
                          Updated by{" "}
                          <span className="font-semibold text-[#334155]">
                            {enquiry.handledByName}
                          </span>
                          {enquiry.repliedAt && (
                            <span className="text-[#94A3B8]">
                              {" "}
                              &middot; Replied {formatRelativeTime(enquiry.repliedAt)}
                            </span>
                          )}
                        </span>
                      ) : enquiry.repliedAt ? (
                        <span>Replied {formatFullDateTime(enquiry.repliedAt)}</span>
                      ) : (
                        <span className="text-[#94A3B8]">No team updates yet</span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={isBusy || !noteChanged}
                      onClick={() => onUpdate?.(enquiry, { internalNote: noteDraft.trim() })}
                      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-[color,background-color,border-color,opacity,transform] disabled:cursor-not-allowed ${
                        noteChanged
                          ? "border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] hover:border-[#A5B4FC] hover:bg-[#E0E7FF]"
                          : "border-transparent bg-[#E6ECF4] text-[#8494AB]"
                      }`}
                    >
                      {isBusy ? "Saving..." : "Save note"}
                    </button>
                  </div>
                </div>
              </div>

              {/* Elevated Reply & Workflow Footer */}
              <div className="flex shrink-0 flex-col gap-2.5 border-t border-[#EDF2F7] bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
                <div className="flex flex-wrap items-center gap-2">
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => handleExternalReply("WhatsApp")}
                      className="inline-flex h-9.5 items-center gap-1.5 rounded-full border border-[#C6E8D2] bg-[#EFFBF3] px-4 text-xs font-semibold text-[#15803D] transition-colors active:scale-[0.98] hover:border-[#86EFAC] hover:bg-[#DCFCE7]"
                    >
                      <MessageCircle className="size-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {enquiry.email && (
                    <a
                      href={`mailto:${enquiry.email}?subject=${encodeURIComponent(
                        `Re: ${topic} - Humaiddan Stores`
                      )}`}
                      onClick={() => handleExternalReply("Email")}
                      className="inline-flex h-9.5 items-center gap-1.5 rounded-full border border-[#C8DCF6] bg-[#EFF6FF] px-4 text-xs font-semibold text-[#1D4ED8] transition-colors active:scale-[0.98] hover:border-[#93C5FD] hover:bg-[#DBEAFE]"
                    >
                      <Mail className="size-3.5" />
                      <span>Email</span>
                    </a>
                  )}
                  {enquiry.phone && (
                    <a
                      href={`tel:${String(enquiry.phone).replace(/[^\d+]/g, "")}`}
                      className="inline-flex h-9.5 items-center gap-1.5 rounded-full border border-[#F1DFB5] bg-[#FEF8EA] px-4 text-xs font-semibold text-[#9A6B16] transition-colors active:scale-[0.98] hover:border-[#E5C67D] hover:bg-[#FDF0D1]"
                    >
                      <Phone className="size-3.5" />
                      <span>Call</span>
                    </a>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {status !== ENQUIRY_STATUS.REPLIED && status !== ENQUIRY_STATUS.ARCHIVED && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onUpdate?.(enquiry, { status: ENQUIRY_STATUS.REPLIED })}
                      className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-4.5 text-xs font-semibold text-[#4338CA] transition-colors active:scale-[0.98] hover:border-[#A5B4FC] hover:bg-[#E0E7FF] disabled:opacity-50"
                    >
                      <CheckCircle2 className="size-3.5" />
                      <span>Mark replied</span>
                    </button>
                  )}
                  {status === ENQUIRY_STATUS.REPLIED && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onUpdate?.(enquiry, { status: ENQUIRY_STATUS.CLOSED })}
                      className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-full border border-[#F5CFD5] bg-[#FFF1F2] px-4 text-xs font-semibold text-[#BE123C] transition-colors active:scale-[0.98] hover:border-[#FDA4AF] hover:bg-[#FFE4E6] disabled:opacity-50"
                    >
                      <XCircle className="size-3.5" />
                      <span>Close thread</span>
                    </button>
                  )}
                  {(status === ENQUIRY_STATUS.CLOSED || status === ENQUIRY_STATUS.ARCHIVED) && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onUpdate?.(enquiry, { status: ENQUIRY_STATUS.NEW })}
                      className="inline-flex h-9.5 cursor-pointer items-center gap-1.5 rounded-full border border-[#B8E3DF] bg-[#F0FDFA] px-4.5 text-xs font-semibold text-[#0F766E] transition-colors active:scale-[0.98] hover:border-[#5EEAD4] hover:bg-[#CCFBF1] disabled:opacity-50"
                    >
                      <RotateCcw className="size-3.5" />
                      <span>{status === ENQUIRY_STATUS.ARCHIVED ? "Move to Inbox" : "Reopen"}</span>
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
