import { buildSafeWhatsAppUrl, normalizeWhatsAppDigits } from "@/lib/format";

/**
 * Canonical enquiry workflow status enum matching backend/src/models/Enquiry.js.
 */
export const ENQUIRY_STATUS = Object.freeze({
  NEW: "New",
  IN_PROGRESS: "In Progress",
  REPLIED: "Replied",
  CLOSED: "Closed",
  ARCHIVED: "Archived",
});

export const ENQUIRY_STATUS_LIST = [
  ENQUIRY_STATUS.NEW,
  ENQUIRY_STATUS.IN_PROGRESS,
  ENQUIRY_STATUS.REPLIED,
  ENQUIRY_STATUS.CLOSED,
  ENQUIRY_STATUS.ARCHIVED,
];

export const ENQUIRY_STATUS_META = {
  [ENQUIRY_STATUS.NEW]: {
    label: "New",
    dot: "bg-amber-500",
    pill: "bg-amber-50 text-amber-800 ring-amber-200/80",
    description: "Awaiting first reply",
  },
  [ENQUIRY_STATUS.IN_PROGRESS]: {
    label: "In Progress",
    dot: "bg-sky-500",
    pill: "bg-sky-50 text-sky-800 ring-sky-200/80",
    description: "Checking stock, quote, or delivery",
  },
  [ENQUIRY_STATUS.REPLIED]: {
    label: "Replied",
    dot: "bg-emerald-500",
    pill: "bg-emerald-50 text-emerald-800 ring-emerald-200/80",
    description: "Follow-up sent to customer",
  },
  [ENQUIRY_STATUS.CLOSED]: {
    label: "Closed",
    dot: "bg-slate-400",
    pill: "bg-slate-100 text-slate-600 ring-slate-200",
    description: "Resolved conversation",
  },
  [ENQUIRY_STATUS.ARCHIVED]: {
    label: "Archived",
    dot: "bg-slate-300",
    pill: "bg-slate-50 text-slate-500 ring-slate-200/80",
    description: "Hidden from main inbox",
  },
};

/**
 * Canonical enquiry priority enum matching backend/src/models/Enquiry.js.
 */
export const ENQUIRY_PRIORITY = Object.freeze({
  LOW: "Low",
  NORMAL: "Normal",
  HIGH: "High",
});

export const ENQUIRY_PRIORITY_LIST = [
  ENQUIRY_PRIORITY.LOW,
  ENQUIRY_PRIORITY.NORMAL,
  ENQUIRY_PRIORITY.HIGH,
];

export const ENQUIRY_PRIORITY_META = {
  [ENQUIRY_PRIORITY.LOW]: {
    label: "Low",
    pill: "bg-slate-100 text-slate-600 ring-slate-200",
    dot: "bg-slate-400",
  },
  [ENQUIRY_PRIORITY.NORMAL]: {
    label: "Normal",
    pill: "bg-blue-50/70 text-[#2B4C8C] ring-[#D6E2F5]",
    dot: "bg-blue-400",
  },
  [ENQUIRY_PRIORITY.HIGH]: {
    label: "High",
    pill: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
  },
};

export const MAIL_VIEW = Object.freeze({
  INBOX: "inbox",
  UNREAD: "unread",
  STARRED: "starred",
  NEW: ENQUIRY_STATUS.NEW,
  IN_PROGRESS: ENQUIRY_STATUS.IN_PROGRESS,
  REPLIED: ENQUIRY_STATUS.REPLIED,
  CLOSED: ENQUIRY_STATUS.CLOSED,
  ARCHIVED: ENQUIRY_STATUS.ARCHIVED,
});

export const MAIL_VIEW_TABS = [
  { id: MAIL_VIEW.INBOX, label: "Inbox", dot: null, alwaysShow: true },
  { id: MAIL_VIEW.UNREAD, label: "Unread", dot: "bg-blue-600" },
  { id: MAIL_VIEW.STARRED, label: "Starred", dot: "bg-amber-400" },
  { id: MAIL_VIEW.NEW, label: "New", dot: "bg-amber-500" },
  { id: MAIL_VIEW.IN_PROGRESS, label: "In Progress", dot: "bg-sky-500" },
  { id: MAIL_VIEW.REPLIED, label: "Replied", dot: "bg-emerald-500" },
  { id: MAIL_VIEW.CLOSED, label: "Closed", dot: "bg-slate-400" },
  { id: MAIL_VIEW.ARCHIVED, label: "Archived", dot: "bg-slate-300" },
];

const AVATAR_TONES = [
  "bg-[#EEF2FA] text-[#0D1A3D] ring-[#D9E2F1]",
  "bg-emerald-50 text-emerald-800 ring-emerald-200/70",
  "bg-amber-50 text-amber-800 ring-amber-200/70",
  "bg-sky-50 text-sky-800 ring-sky-200/70",
  "bg-indigo-50 text-indigo-800 ring-indigo-200/70",
  "bg-rose-50 text-rose-800 ring-rose-200/70",
];

export function getEnquiryId(item) {
  return String(item?._id || item?.id || "");
}

export function isEnquiryUnread(item) {
  return !item?.isRead;
}

export function getSenderInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function getAvatarTone(name) {
  const str = String(name || "H");
  let hash = 0;
  for (let i = 0; i < str.length; i += 1) {
    hash = (hash * 31 + str.charCodeAt(i)) | 0;
  }
  return AVATAR_TONES[Math.abs(hash) % AVATAR_TONES.length];
}

export function formatMailDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value).slice(0, 10);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });
  }
  if (d.getFullYear() === now.getFullYear()) {
    return d.toLocaleDateString("en-NG", { day: "numeric", month: "short" });
  }
  return d.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
  });
}

export function formatRelativeTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const diffSec = Math.round((Date.now() - d.getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 30) return `${diffDay}d ago`;
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

export function formatFullDateTime(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function buildEnquiryWhatsAppUrl(phone, name, topic) {
  if (!normalizeWhatsAppDigits(phone)) return "";
  const msg = `Hello ${name || "there"}, this is Humaiddan Stores replying to your enquiry about "${topic || "our wholesale catalog"}".`;
  return buildSafeWhatsAppUrl(phone, msg);
}

export function matchesMailView(item, view) {
  const status = item?.status || ENQUIRY_STATUS.NEW;
  switch (view) {
    case MAIL_VIEW.INBOX:
      return status !== ENQUIRY_STATUS.ARCHIVED;
    case MAIL_VIEW.UNREAD:
      return !item?.isRead && status !== ENQUIRY_STATUS.ARCHIVED;
    case MAIL_VIEW.STARRED:
      return Boolean(item?.isStarred) && status !== ENQUIRY_STATUS.ARCHIVED;
    case MAIL_VIEW.NEW:
    case MAIL_VIEW.IN_PROGRESS:
    case MAIL_VIEW.REPLIED:
    case MAIL_VIEW.CLOSED:
    case MAIL_VIEW.ARCHIVED:
      return status === view;
    default:
      return status !== ENQUIRY_STATUS.ARCHIVED;
  }
}

export function normalizeInitialMailView(param) {
  if (!param) return MAIL_VIEW.INBOX;
  const values = Object.values(MAIL_VIEW);
  if (values.includes(param)) return param;
  if (param === "all") return MAIL_VIEW.INBOX;
  return MAIL_VIEW.INBOX;
}
