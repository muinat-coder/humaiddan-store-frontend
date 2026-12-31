"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Archive,
  ArrowUpDown,
  CheckCircle2,
  Clock3,
  Flag,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Star,
  StickyNote,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { AdminPageHeader, KpiValueSkeleton } from "@/components/admin/AdminWidgets";
import { AdminFilterPanel } from "@/components/admin/AdminFilterPanel";
import { EnquiryReaderModal } from "@/components/admin/EnquiryReaderModal";
import { Select } from "@/components/ui/select";
import {
  ENQUIRY_PRIORITY,
  ENQUIRY_PRIORITY_LIST,
  ENQUIRY_STATUS,
  ENQUIRY_STATUS_META,
  MAIL_VIEW,
  MAIL_VIEW_TABS,
  formatMailDate,
  getEnquiryId,
  matchesMailView,
  normalizeInitialMailView,
} from "@/lib/enquiry-enums";

const PRIORITY_RANK = {
  [ENQUIRY_PRIORITY.HIGH]: 3,
  [ENQUIRY_PRIORITY.NORMAL]: 2,
  [ENQUIRY_PRIORITY.LOW]: 1,
};

function mergeUpdatedEnquiry(prev, updated) {
  const id = getEnquiryId(updated);
  if (!id) return prev;
  return prev.map((item) => (getEnquiryId(item) === id ? { ...item, ...updated } : item));
}

export default function AdminEnquiriesPage() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(liveApi);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [bulkBusy, setBulkBusy] = useState(false);

  const [activeView, setActiveView] = useState(MAIL_VIEW.INBOX);
  const [topicFilter, setTopicFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [query, setQuery] = useState("");

  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [openEnquiryId, setOpenEnquiryId] = useState("");
  const [readerQueueIds, setReaderQueueIds] = useState([]);

  const selectAllRef = useRef(null);

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("status");
    if (param) setActiveView(normalizeInitialMailView(param));
  }, []);

  const loadEnquiries = useCallback(
    async ({ silent = false } = {}) => {
      if (!liveApi) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const token = await getValidAccessToken();
        if (!token) return;
        const res = await adminApi.getEnquiries(token);
        setEnquiries(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        toast.error(err.message || "Could not load enquiries.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [liveApi, getValidAccessToken]
  );

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  // Clear stale selection whenever the visible view changes
  useEffect(() => {
    setSelectedIds(new Set());
  }, [activeView]);

  const handleUpdate = useCallback(
    async (item, patch, { quiet = false } = {}) => {
      const id = getEnquiryId(item);
      if (!id) return;
      setBusyId(id);
      // Optimistic update for snappy Gmail feel
      setEnquiries((prev) =>
        prev.map((row) => (getEnquiryId(row) === id ? { ...row, ...patch } : row))
      );
      try {
        const token = await getValidAccessToken();
        const res = await adminApi.updateEnquiry(id, patch, token);
        if (res?.data) {
          setEnquiries((prev) => mergeUpdatedEnquiry(prev, res.data));
        }
        if (!quiet) {
          if (patch.status) {
            toast.success(`Moved to ${patch.status}`);
          } else if (patch.internalNote !== undefined) {
            toast.success("Internal note saved");
          } else if (patch.priority) {
            toast.success(`Priority set to ${patch.priority}`);
          } else if (patch.isStarred !== undefined) {
            toast.success(patch.isStarred ? "Starred" : "Star removed");
          } else if (patch.isRead !== undefined) {
            toast.success(patch.isRead ? "Marked as read" : "Marked as unread");
          }
        }
      } catch (err) {
        // Revert cleanly by reloading
        toast.error(err.message || "Could not update enquiry.");
        loadEnquiries({ silent: true });
      } finally {
        setBusyId("");
      }
    },
    [getValidAccessToken, loadEnquiries]
  );

  const handleBulkUpdate = useCallback(
    async (patch, successLabel) => {
      const ids = Array.from(selectedIds);
      if (ids.length === 0) return;
      setBulkBusy(true);
      try {
        const token = await getValidAccessToken();
        const res = await adminApi.bulkUpdateEnquiries({ ids, ...patch }, token);
        const updatedItems = res?.data?.items || [];
        if (updatedItems.length > 0) {
          const map = new Map(updatedItems.map((doc) => [getEnquiryId(doc), doc]));
          setEnquiries((prev) =>
            prev.map((row) => map.get(getEnquiryId(row)) || row)
          );
        } else {
          setEnquiries((prev) =>
            prev.map((row) =>
              selectedIds.has(getEnquiryId(row)) ? { ...row, ...patch } : row
            )
          );
        }
        setSelectedIds(new Set());
        toast.success(successLabel);
      } catch (err) {
        toast.error(err.message || "Bulk update failed.");
      } finally {
        setBulkBusy(false);
      }
    },
    [selectedIds, getValidAccessToken]
  );

  const topics = useMemo(() => {
    const set = new Set();
    for (const item of enquiries) {
      if (item.topic) set.add(item.topic);
    }
    return Array.from(set).sort();
  }, [enquiries]);

  const counts = useMemo(() => {
    const map = {};
    for (const tab of MAIL_VIEW_TABS) {
      map[tab.id] = enquiries.filter((e) => matchesMailView(e, tab.id)).length;
    }
    return map;
  }, [enquiries]);

  const metrics = useMemo(
    () => ({
      inbox: counts[MAIL_VIEW.INBOX] || 0,
      unread: counts[MAIL_VIEW.UNREAD] || 0,
      newCount: counts[MAIL_VIEW.NEW] || 0,
      inProgressCount: counts[MAIL_VIEW.IN_PROGRESS] || 0,
      repliedCount: counts[MAIL_VIEW.REPLIED] || 0,
    }),
    [counts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = enquiries.filter((item) => {
      if (!matchesMailView(item, activeView)) return false;
      if (topicFilter !== "all" && (item.topic || "General Enquiry") !== topicFilter) {
        return false;
      }
      if (
        priorityFilter !== "all" &&
        (item.priority || ENQUIRY_PRIORITY.NORMAL) !== priorityFilter
      ) {
        return false;
      }
      if (q) {
        const hay = [
          item.name,
          item.email,
          item.phone,
          item.topic,
          item.message,
          item.internalNote,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      }
      if (sortBy === "priority") {
        const rankDiff =
          (PRIORITY_RANK[b.priority || ENQUIRY_PRIORITY.NORMAL] || 0) -
          (PRIORITY_RANK[a.priority || ENQUIRY_PRIORITY.NORMAL] || 0);
        if (rankDiff !== 0) return rankDiff;
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });
    return list;
  }, [enquiries, activeView, topicFilter, priorityFilter, sortBy, query]);

  const visibleIds = useMemo(() => filtered.map(getEnquiryId).filter(Boolean), [filtered]);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.has(id));
  const someVisibleSelected =
    visibleIds.some((id) => selectedIds.has(id)) && !allVisibleSelected;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someVisibleSelected;
    }
  }, [someVisibleSelected]);

  function toggleSelectAll() {
    if (allVisibleSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(visibleIds));
    }
  }

  function toggleSelectOne(id, e) {
    e?.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const activeReaderIds = readerQueueIds.length > 0 ? readerQueueIds : visibleIds;

  const openIndex = useMemo(() => {
    if (!openEnquiryId) return -1;
    return activeReaderIds.findIndex((id) => id === openEnquiryId);
  }, [activeReaderIds, openEnquiryId]);

  const openEnquiry = useMemo(() => {
    if (!openEnquiryId) return null;
    return enquiries.find((item) => getEnquiryId(item) === openEnquiryId) || null;
  }, [enquiries, openEnquiryId]);

  function handleOpenRow(item) {
    const id = getEnquiryId(item);
    setReaderQueueIds(visibleIds);
    setOpenEnquiryId(id);
    if (!item.isRead) {
      handleUpdate(item, { isRead: true }, { quiet: true });
    }
  }

  function navigateReader(delta) {
    if (openIndex < 0) return;
    const nextId = activeReaderIds[openIndex + delta];
    if (!nextId) return;
    const nextItem = enquiries.find((item) => getEnquiryId(item) === nextId);
    if (!nextItem) return;
    setOpenEnquiryId(nextId);
    if (!nextItem.isRead) {
      handleUpdate(nextItem, { isRead: true }, { quiet: true });
    }
  }

  const kpiCards = [
    {
      id: MAIL_VIEW.INBOX,
      label: "Inbox",
      value: metrics.inbox,
      hint: metrics.unread > 0 ? `${metrics.unread} unread` : "All caught up",
      icon: Inbox,
      iconWrap: "bg-[#EEF2FA] text-[#0D1A3D]",
      activeRing: "border-[#0D1A3D] ring-2 ring-[#0D1A3D]/15",
      hoverBorder: "hover:border-[#0D1A3D]/40",
    },
    {
      id: MAIL_VIEW.NEW,
      label: "New",
      value: metrics.newCount,
      hint: "Awaiting first reply",
      icon: Clock3,
      iconWrap: "bg-[#FEF8EA] text-[#8E6514]",
      activeRing: "border-amber-500 ring-2 ring-amber-500/20",
      hoverBorder: "hover:border-amber-400",
    },
    {
      id: MAIL_VIEW.IN_PROGRESS,
      label: "In Progress",
      value: metrics.inProgressCount,
      hint: "Checking details",
      icon: Loader2,
      iconWrap: "bg-sky-50 text-sky-700",
      activeRing: "border-sky-600 ring-2 ring-sky-500/20",
      hoverBorder: "hover:border-sky-400",
    },
    {
      id: MAIL_VIEW.REPLIED,
      label: "Replied",
      value: metrics.repliedCount,
      hint: "Follow-up sent",
      icon: CheckCircle2,
      iconWrap: "bg-emerald-50 text-emerald-700",
      activeRing: "border-emerald-600 ring-2 ring-emerald-500/20",
      hoverBorder: "hover:border-emerald-400",
    },
  ];

  const visibleTabs = useMemo(
    () =>
      MAIL_VIEW_TABS.map((tab) => ({
        id: tab.id,
        label: tab.label,
        dot: tab.dot,
        count: counts[tab.id] || 0,
        alwaysShow: Boolean(tab.alwaysShow),
      })).filter(
        (tab) => tab.alwaysShow || tab.count > 0 || tab.id === activeView
      ),
    [counts, activeView]
  );

  const selectedCount = selectedIds.size;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Enquiries"
        description="Manage storefront messages, bulk quotes, and delivery questions like a clean inbox."
      />

      {/* 4 Clickable KPI Filter Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          const active = activeView === card.id;
          return (
            <button
              key={card.id}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setActiveView(
                  card.id === MAIL_VIEW.INBOX || active ? MAIL_VIEW.INBOX : card.id
                )
              }
              className={`min-w-0 cursor-pointer rounded-2xl border bg-white p-4 text-left shadow-[0_1px_3px_rgba(13,26,61,0.04)] transition-[color,background-color,border-color,opacity,transform] active:scale-[0.99] sm:p-5 ${
                active ? card.activeRing : `border-[#E3EAF4] ${card.hoverBorder}`
              }`}
            >
              <div className="flex items-start justify-between gap-2 sm:gap-3">
                <p className="min-w-0 text-[12px] font-medium leading-snug text-[#5B6C84] sm:text-[12.5px]">
                  {card.label}
                </p>
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-xl sm:size-9 ${card.iconWrap}`}
                >
                  <Icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 truncate font-display text-[1.4rem] font-semibold leading-none tracking-[-0.025em] text-[#0D1A3D] tabular-nums sm:mt-3 sm:text-[1.85rem]">
                {loading ? <KpiValueSkeleton /> : card.value}
              </p>
              <p className="mt-2 truncate text-[11px] leading-snug text-[#64748B] sm:mt-2.5 sm:text-xs">
                {card.hint}
              </p>
            </button>
          );
        })}
      </div>

      {/* Unified Filter Panel */}
      <AdminFilterPanel
        ariaLabel="Filter enquiries"
        tabAriaLabel="Mailbox views"
        loading={loading}
        activeTab={activeView}
        onTabChange={setActiveView}
        tabs={visibleTabs}
        searchValue={query}
        onSearchChange={setQuery}
        searchPlaceholder="Search sender, topic, message, or note"
        searchAriaLabel="Search enquiries"
        controls={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            {topics.length > 0 && (
              <Select
                value={topicFilter}
                onValueChange={setTopicFilter}
                aria-label="Filter by topic"
                size="sm"
                popoverWidth="auto"
                leftIcon={MessageSquareText}
                active={topicFilter !== "all"}
                className="w-full sm:w-auto sm:min-w-[152px]"
                options={[
                  { value: "all", label: "All topics" },
                  ...topics.map((topic) => ({ value: topic, label: topic })),
                ]}
              />
            )}
            <Select
              value={priorityFilter}
              onValueChange={setPriorityFilter}
              aria-label="Filter by priority"
              size="sm"
              popoverWidth="auto"
              leftIcon={Flag}
              active={priorityFilter !== "all"}
              className="w-full sm:w-auto sm:min-w-[132px]"
              options={[
                { value: "all", label: "All priorities" },
                ...ENQUIRY_PRIORITY_LIST.map((pr) => ({
                  value: pr,
                  label: `${pr} priority`,
                })),
              ]}
            />
          </div>
        }
        summary={
          loading ? (
            "Loading mailbox..."
          ) : (
            <>
              <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
              {filtered.length === 1 ? "thread" : "threads"}
            </>
          )
        }
        chips={[
          activeView !== MAIL_VIEW.INBOX && {
            key: "view",
            label: MAIL_VIEW_TABS.find((t) => t.id === activeView)?.label || activeView,
            clear: () => setActiveView(MAIL_VIEW.INBOX),
          },
          topicFilter !== "all" && {
            key: "topic",
            label: topicFilter,
            clear: () => setTopicFilter("all"),
          },
          priorityFilter !== "all" && {
            key: "priority",
            label: `${priorityFilter} priority`,
            clear: () => setPriorityFilter("all"),
          },
          query.trim() && {
            key: "query",
            label: `"${query.trim()}"`,
            clear: () => setQuery(""),
          },
        ]}
        onClearAll={() => {
          setActiveView(MAIL_VIEW.INBOX);
          setTopicFilter("all");
          setPriorityFilter("all");
          setQuery("");
        }}
      />

      {/* Gmail-Style Striped Mail Inbox */}
      <div className="flex min-h-[540px] flex-col overflow-hidden rounded-2xl border border-[#DCE5F0] bg-white shadow-[0_1px_4px_rgba(13,26,61,0.05)]">
        {/* Contextual Mailbox Toolbar */}
        <div
          className={`flex min-h-[48px] flex-wrap items-center justify-between gap-2 border-b px-3 py-2 transition-colors sm:px-4 ${
            selectedCount > 0
              ? "border-[#C7D9F2] bg-[#EFF5FE]"
              : "border-[#E6ECF4] bg-[#FAFBFD]"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-black/[0.03]">
              <input
                ref={selectAllRef}
                type="checkbox"
                checked={allVisibleSelected}
                onChange={toggleSelectAll}
                disabled={filtered.length === 0}
                aria-label="Select all visible enquiries"
                className="size-4 cursor-pointer rounded border-[#CBD5E1] accent-[#0D1A3D]"
              />
              {selectedCount > 0 && (
                <span className="text-xs font-semibold text-[#0D1A3D] tabular-nums">
                  {selectedCount} selected
                </span>
              )}
            </label>

            {selectedCount > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() =>
                    handleBulkUpdate({ isRead: true }, `Marked ${selectedCount} as read`)
                  }
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#C8DCF6] bg-[#EFF6FF] px-2.5 text-[11.5px] font-semibold text-[#1D4ED8] transition-colors hover:border-[#93C5FD] hover:bg-[#DBEAFE] disabled:opacity-50"
                >
                  <MailOpen className="size-3.5" />
                  <span>Read</span>
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() =>
                    handleBulkUpdate({ isRead: false }, `Marked ${selectedCount} as unread`)
                  }
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#DDD6FE] bg-[#F5F3FF] px-2.5 text-[11.5px] font-semibold text-[#6D28D9] transition-colors hover:border-[#C4B5FD] hover:bg-[#EDE9FE] disabled:opacity-50"
                >
                  <Mail className="size-3.5" />
                  <span>Unread</span>
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() =>
                    handleBulkUpdate({ isStarred: true }, `Starred ${selectedCount}`)
                  }
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#F1DFB5] bg-[#FEF8EA] px-2.5 text-[11.5px] font-semibold text-[#9A6B16] transition-colors hover:border-[#E5C67D] hover:bg-[#FDF0D1] disabled:opacity-50"
                >
                  <Star className="size-3.5" />
                  <span>Star</span>
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() =>
                    handleBulkUpdate(
                      { status: ENQUIRY_STATUS.REPLIED },
                      `Marked ${selectedCount} as replied`
                    )
                  }
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#C6E8D2] bg-[#EFFBF3] px-2.5 text-[11.5px] font-semibold text-[#15803D] transition-colors hover:border-[#86EFAC] hover:bg-[#DCFCE7] disabled:opacity-50"
                >
                  <CheckCircle2 className="size-3.5" />
                  <span>Replied</span>
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() =>
                    handleBulkUpdate(
                      { status: ENQUIRY_STATUS.CLOSED },
                      `Closed ${selectedCount}`
                    )
                  }
                  className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border border-[#F5CFD5] bg-[#FFF1F2] px-2.5 text-[11.5px] font-semibold text-[#BE123C] transition-colors hover:border-[#FDA4AF] hover:bg-[#FFE4E6] disabled:opacity-50"
                >
                  <XCircle className="size-3.5" />
                  <span>Close</span>
                </button>
                <button
                  type="button"
                  disabled={bulkBusy}
                  onClick={() =>
                    handleBulkUpdate(
                      {
                        status:
                          activeView === MAIL_VIEW.ARCHIVED
                            ? ENQUIRY_STATUS.NEW
                            : ENQUIRY_STATUS.ARCHIVED,
                      },
                      activeView === MAIL_VIEW.ARCHIVED
                        ? `Moved ${selectedCount} to Inbox`
                        : `Archived ${selectedCount}`
                    )
                  }
                  className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full border px-2.5 text-[11.5px] font-semibold transition-colors disabled:opacity-50 ${
                    activeView === MAIL_VIEW.ARCHIVED
                      ? "border-[#B8E3DF] bg-[#F0FDFA] text-[#0F766E] hover:border-[#5EEAD4] hover:bg-[#CCFBF1]"
                      : "border-[#D5DCE6] bg-[#F1F5F9] text-[#475569] hover:border-[#CBD5E1] hover:bg-[#E2E8F0]"
                  }`}
                >
                  {activeView === MAIL_VIEW.ARCHIVED ? (
                    <>
                      <RotateCcw className="size-3.5" />
                      <span>Restore</span>
                    </>
                  ) : (
                    <>
                      <Archive className="size-3.5" />
                      <span>Archive</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  aria-label="Clear selection"
                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-white hover:text-[#0D1A3D]"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={refreshing || loading}
                onClick={() => loadEnquiries({ silent: true })}
                title="Refresh inbox"
                aria-label="Refresh inbox"
                className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg border border-transparent px-2 text-xs font-medium text-[#526379] transition-colors hover:border-[#DCE3EE] hover:bg-white hover:text-[#0D1A3D] disabled:opacity-50"
              >
                <RefreshCw
                  className={`size-3.5 ${refreshing ? "animate-spin" : ""}`}
                />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {selectedCount === 0 && (
              <Select
                value={sortBy}
                onValueChange={setSortBy}
                aria-label="Sort enquiries"
                size="sm"
                popoverWidth="auto"
                leftIcon={ArrowUpDown}
                className="w-[136px]"
                options={[
                  { value: "newest", label: "Newest" },
                  { value: "oldest", label: "Oldest" },
                  { value: "priority", label: "Priority" },
                ]}
              />
            )}
            <span className="hidden text-xs font-medium text-[#64748B] tabular-nums sm:inline">
              {filtered.length === 0 ? "0 threads" : `1-${filtered.length} of ${filtered.length}`}
            </span>
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="flex-1 divide-y divide-[#EEF2F7]">
            {[0, 1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className={`flex items-center gap-4 px-4 py-4.5 ${
                  i % 2 === 1 ? "bg-[#F8FAFD]" : "bg-white"
                }`}
              >
                <div className="size-4 animate-pulse rounded bg-[#E6ECF4]" />
                <div className="size-4 animate-pulse rounded-full bg-[#E6ECF4]" />
                <div className="h-3.5 w-32 animate-pulse rounded bg-[#E6ECF4]" />
                <div className="h-3.5 flex-1 animate-pulse rounded bg-[#EEF2F7]" />
                <div className="h-5 w-16 animate-pulse rounded-full bg-[#E9EEF5]" />
                <div className="h-3 w-12 animate-pulse rounded bg-[#EEF2F7]" />
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-[#F4F6FA] text-[#64748B]">
              <Inbox className="size-5" strokeWidth={1.6} aria-hidden="true" />
            </span>
            <p className="mt-3 font-display text-[15px] font-semibold text-[#0D1A3D]">
              {enquiries.length === 0 ? "Your inbox is empty" : "No matching messages"}
            </p>
            <p className="mt-1 text-xs text-[#64748B]">
              {enquiries.length === 0
                ? "Messages sent from the Contact page will arrive here."
                : "Try another tab or clear your search and filters."}
            </p>
          </div>
        ) : (
          <div className="flex flex-1 flex-col">
            {/* Desktop Gmail-Style Striped Table */}
            <div className="hidden flex-1 overflow-x-auto md:block">
              <table className="w-full table-fixed border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#E6ECF4] bg-[#F4F7FB] text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[#64748B]">
                    <th className="w-[68px] py-2.5 pl-3 pr-1.5 xl:w-[74px] xl:pl-4 xl:pr-2">
                      <span className="sr-only">Select and star</span>
                    </th>
                    <th className="w-[155px] py-2.5 pr-2.5 xl:w-[190px] xl:pr-3">Sender</th>
                    <th className="py-2.5 pr-3 xl:pr-4">Subject &amp; Message</th>
                    <th className="w-[106px] py-2.5 pr-2 xl:w-[118px] xl:pr-3">Status</th>
                    <th className="w-[108px] py-2.5 pl-1.5 pr-3.5 text-right xl:w-[138px] xl:pl-2 xl:pr-4">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E9EEF5]">
                  {filtered.map((item, idx) => {
                    const id = getEnquiryId(item);
                    const unread = !item.isRead;
                    const selected = selectedIds.has(id);
                    const status = item.status || ENQUIRY_STATUS.NEW;
                    const statusMeta =
                      ENQUIRY_STATUS_META[status] || ENQUIRY_STATUS_META[ENQUIRY_STATUS.NEW];
                    const topic = item.topic || "General Enquiry";
                    const isHigh = item.priority === ENQUIRY_PRIORITY.HIGH;
                    const isBusy = busyId === id;

                    const rowBg = selected
                      ? "bg-[#EBF3FE]"
                      : unread
                        ? "bg-white hover:bg-[#F3F7FE]"
                        : idx % 2 === 1
                          ? "bg-[#F7F9FC] hover:bg-[#EEF3FA]"
                          : "bg-white hover:bg-[#F3F7FE]";

                    return (
                      <tr
                        key={id}
                        tabIndex={0}
                        onClick={() => handleOpenRow(item)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleOpenRow(item);
                          }
                        }}
                        className={`group relative cursor-pointer border-l-[3px] transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#2B4C8C]/30 ${
                          unread ? "border-l-[#2563EB]" : "border-l-transparent"
                        } ${rowBg}`}
                      >
                        {/* Controls: Checkbox + Star */}
                        <td className="py-4 pl-3.5 pr-1 align-middle">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={selected}
                              onChange={(e) => toggleSelectOne(id, e)}
                              onClick={(e) => e.stopPropagation()}
                              aria-label={`Select enquiry from ${item.name}`}
                              className="size-4 cursor-pointer rounded border-[#CBD5E1] accent-[#0D1A3D]"
                            />
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdate(item, { isStarred: !item.isStarred }, { quiet: true });
                              }}
                              aria-label={item.isStarred ? "Remove star" : "Star enquiry"}
                              className={`inline-flex size-6 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-amber-50 ${
                                item.isStarred
                                  ? "text-amber-500"
                                  : "text-[#CBD5E1] hover:text-amber-500"
                              }`}
                            >
                              <Star
                                className="size-4"
                                fill={item.isStarred ? "currentColor" : "none"}
                              />
                            </button>
                          </div>
                        </td>

                        {/* Sender */}
                        <td className="py-4 pr-3 align-middle">
                          <div className="flex min-w-0 items-center gap-2">
                            {unread && (
                              <span
                                aria-label="Unread"
                                className="size-2 shrink-0 rounded-full bg-[#2563EB]"
                              />
                            )}
                            <span
                              className={`truncate text-[13.5px] ${
                                unread
                                  ? "font-bold text-[#0D1A3D]"
                                  : "font-medium text-[#334155]"
                              }`}
                            >
                              {item.name}
                            </span>
                            {isHigh && (
                              <Flag
                                title="High priority"
                                aria-label="High priority"
                                className="size-3.5 shrink-0 text-rose-500"
                              />
                            )}
                          </div>
                        </td>

                        {/* Topic + Snippet */}
                        <td className="py-4 pr-4 align-middle">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] ${
                                unread
                                  ? "bg-[#E8F0FE] font-semibold text-[#1D4ED8]"
                                  : "bg-[#EEF2F7] font-medium text-[#526379]"
                              }`}
                            >
                              {topic}
                            </span>
                            <span
                              className={`truncate text-[13px] ${
                                unread ? "font-medium text-[#1E293B]" : "text-[#64748B]"
                              }`}
                            >
                              {item.message}
                            </span>
                            {item.internalNote && (
                              <StickyNote
                                title="Has internal note"
                                aria-label="Has internal note"
                                className="size-3.5 shrink-0 text-amber-600/80"
                              />
                            )}
                          </div>
                        </td>

                        {/* Status Enum Pill */}
                        <td className="py-4 pr-3 align-middle">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset whitespace-nowrap ${statusMeta.pill}`}
                          >
                            <span className={`size-1.5 rounded-full ${statusMeta.dot}`} />
                            {statusMeta.label}
                          </span>
                        </td>

                        {/* Date (swaps cleanly to Gmail Quick Actions on hover) */}
                        <td className="py-4 pl-2 pr-4 text-right align-middle">
                          <span
                            className={`inline-block text-[12px] tabular-nums [@media(hover:hover)]:group-hover:hidden ${
                              unread ? "font-semibold text-[#0D1A3D]" : "text-[#64748B]"
                            }`}
                          >
                            {formatMailDate(item.createdAt)}
                          </span>

                          <div className="mt-1 flex items-center justify-end gap-1 [@media(hover:hover)]:mt-0 [@media(hover:hover)]:hidden [@media(hover:hover)]:gap-0.5 [@media(hover:hover)]:group-hover:flex">
                            <button
                              type="button"
                              disabled={isBusy}
                              title={unread ? "Mark as read" : "Mark as unread"}
                              aria-label={unread ? "Mark as read" : "Mark as unread"}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUpdate(item, { isRead: unread }, { quiet: true });
                              }}
                              className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-[#526379] hover:bg-white hover:text-[#0D1A3D]"
                            >
                              {unread ? (
                                <MailOpen className="size-3.5" />
                              ) : (
                                <Mail className="size-3.5" />
                              )}
                            </button>

                            {status !== ENQUIRY_STATUS.REPLIED &&
                              status !== ENQUIRY_STATUS.ARCHIVED && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  title="Mark replied"
                                  aria-label="Mark replied"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUpdate(item, { status: ENQUIRY_STATUS.REPLIED });
                                  }}
                                  className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-emerald-700 hover:bg-emerald-50"
                                >
                                  <CheckCircle2 className="size-3.5" />
                                </button>
                              )}

                            {status !== ENQUIRY_STATUS.ARCHIVED ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                title="Archive"
                                aria-label="Archive"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUpdate(item, { status: ENQUIRY_STATUS.ARCHIVED });
                                }}
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-[#526379] hover:bg-white hover:text-[#0D1A3D]"
                              >
                                <Archive className="size-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                title="Move to Inbox"
                                aria-label="Move to Inbox"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUpdate(item, { status: ENQUIRY_STATUS.NEW });
                                }}
                                className="inline-flex size-7 cursor-pointer items-center justify-center rounded-full text-[#526379] hover:bg-white hover:text-[#0D1A3D]"
                              >
                                <RotateCcw className="size-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Gmail-Style Striped List */}
            <ul className="flex-1 divide-y divide-[#E9EEF5] md:hidden">
              {filtered.map((item, idx) => {
                const id = getEnquiryId(item);
                const unread = !item.isRead;
                const selected = selectedIds.has(id);
                const status = item.status || ENQUIRY_STATUS.NEW;
                const statusMeta =
                  ENQUIRY_STATUS_META[status] || ENQUIRY_STATUS_META[ENQUIRY_STATUS.NEW];
                const topic = item.topic || "General Enquiry";
                const isHigh = item.priority === ENQUIRY_PRIORITY.HIGH;

                return (
                  <li
                    key={id}
                    onClick={() => handleOpenRow(item)}
                    className={`flex cursor-pointer items-start gap-3 border-l-[3px] px-3.5 py-4 transition-colors active:bg-[#EBF3FE] ${
                      unread ? "border-l-[#2563EB]" : "border-l-transparent"
                    } ${
                      selected
                        ? "bg-[#EBF3FE]"
                        : unread
                          ? "bg-white"
                          : idx % 2 === 1
                            ? "bg-[#F7F9FC]"
                            : "bg-white"
                    }`}
                  >
                    <div className="flex flex-col items-center gap-2.5 pt-0.5">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(e) => toggleSelectOne(id, e)}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Select enquiry from ${item.name}`}
                        className="size-4 cursor-pointer rounded border-[#CBD5E1] accent-[#0D1A3D]"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleUpdate(item, { isStarred: !item.isStarred }, { quiet: true });
                        }}
                        aria-label={item.isStarred ? "Remove star" : "Star enquiry"}
                        className={`inline-flex size-6 items-center justify-center rounded-full ${
                          item.isStarred ? "text-amber-500" : "text-[#CBD5E1]"
                        }`}
                      >
                        <Star
                          className="size-4"
                          fill={item.isStarred ? "currentColor" : "none"}
                        />
                      </button>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          {unread && (
                            <span className="size-1.5 shrink-0 rounded-full bg-[#2563EB]" />
                          )}
                          <p
                            className={`truncate text-[14px] ${
                              unread
                                ? "font-bold text-[#0D1A3D]"
                                : "font-medium text-[#334155]"
                            }`}
                          >
                            {item.name}
                          </p>
                          {isHigh && <Flag className="size-3 shrink-0 text-rose-500" />}
                        </div>
                        <span
                          className={`shrink-0 text-[11px] tabular-nums ${
                            unread ? "font-semibold text-[#0D1A3D]" : "text-[#64748B]"
                          }`}
                        >
                          {formatMailDate(item.createdAt)}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ring-1 ring-inset ${statusMeta.pill}`}
                        >
                          <span className={`size-1.5 rounded-full ${statusMeta.dot}`} />
                          {statusMeta.label}
                        </span>
                        <span className="truncate rounded-md bg-[#EEF2F7] px-2 py-0.5 text-[10.5px] font-medium text-[#526379]">
                          {topic}
                        </span>
                        {item.internalNote && (
                          <StickyNote className="size-3 shrink-0 text-amber-600/80" />
                        )}
                      </div>

                      <p
                        className={`mt-1.5 line-clamp-2 text-[12.5px] leading-snug ${
                          unread ? "text-[#1E293B]" : "text-[#64748B]"
                        }`}
                      >
                        {item.message}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>

            {/* Quiet Inbox Footer Strip */}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#E6ECF4] bg-[#FAFBFD] px-4 py-3 text-[11.5px] text-[#64748B]">
              <span className="tabular-nums">
                Showing <span className="font-semibold text-[#0D1A3D]">{filtered.length}</span>{" "}
                {filtered.length === 1 ? "message" : "messages"}
                {metrics.unread > 0 && (
                  <>
                    {" "}
                    &middot;{" "}
                    <span className="font-semibold text-[#2563EB]">{metrics.unread} unread</span>
                  </>
                )}
              </span>
              <span className="hidden sm:inline">
                Click any row to open the full message &amp; reply actions
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Full-Detail Mail Reader Modal */}
      <EnquiryReaderModal
        enquiry={openEnquiry}
        open={Boolean(openEnquiry)}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setOpenEnquiryId("");
            setReaderQueueIds([]);
          }
        }}
        onUpdate={handleUpdate}
        onPrev={() => navigateReader(-1)}
        onNext={() => navigateReader(1)}
        hasPrev={openIndex > 0}
        hasNext={openIndex >= 0 && openIndex < activeReaderIds.length - 1}
        positionLabel={
          openIndex >= 0 ? `${openIndex + 1} of ${activeReaderIds.length}` : ""
        }
        busyId={busyId}
      />
    </div>
  );
}
