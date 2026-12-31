"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Loader2,
  Mail,
  Phone,
  Send,
  Trash2,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { formatShortDate, normalizeWhatsAppDigits } from "@/lib/format";
import { AddToWaitlistModal } from "@/components/admin/AddToWaitlistModal";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { Button } from "@/components/ui/button";

function buildWhatsAppAlertUrl(alert, productName, productSlug) {
  const digits = normalizeWhatsAppDigits(alert?.phone || "");
  if (!digits) return "";
  const url = productSlug
    ? `https://www.humaiddanstore.com/products/${encodeURIComponent(productSlug)}`
    : "https://www.humaiddanstore.com/shop";
  const greeting = alert?.name ? `Hi ${alert.name}` : "Hi";
  const msg = `${greeting}, good news! ${productName || "The item you requested"} is now available at Humaiddan Stores. View & order here: ${url}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(msg)}`;
}

export function ProductAlertsPanel({ productId, productName, productSlug }) {
  const liveApi = isApiConfigured();
  const getValidAccessToken = useSessionStore((s) => s.getValidAccessToken);

  const [loading, setLoading] = useState(liveApi);
  const [alerts, setAlerts] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    waiting: 0,
    notified: 0,
    emailSent: 0,
    emailPending: 0,
  });
  const [busyId, setBusyId] = useState("");
  const [sendingEmails, setSendingEmails] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const loadAlerts = useCallback(async () => {
    if (!liveApi || !productId) {
      setLoading(false);
      return;
    }
    try {
      const token = await getValidAccessToken();
      if (!token) return;
      const res = await adminApi.getProductAlerts(productId, token);
      const data = res?.data || res;
      setAlerts(Array.isArray(data?.alerts) ? data.alerts : []);
      setCounts(
        data?.counts || {
          total: 0,
          waiting: 0,
          notified: 0,
          emailSent: 0,
          emailPending: 0,
        }
      );
    } catch (err) {
      toast.error(err?.message || "Could not load notify list.");
    } finally {
      setLoading(false);
    }
  }, [liveApi, productId, getValidAccessToken]);

  useEffect(() => {
    void loadAlerts();
  }, [loadAlerts]);

  async function handleToggleNotified(alert) {
    if (busyId) return;
    setBusyId(alert.id);
    const nextNotified = !alert.notified;
    try {
      const token = await getValidAccessToken();
      await adminApi.updateProductAlert(
        productId,
        alert.id,
        {
          notified: nextNotified,
          channel: nextNotified ? (alert.emailNotified ? "both" : "whatsapp") : undefined,
        },
        token
      );
      toast.success(
        nextNotified ? "Marked as notified" : "Moved back to waiting"
      );
      await loadAlerts();
    } catch (err) {
      toast.error(err?.message || "Could not update alert status.");
    } finally {
      setBusyId("");
    }
  }

  async function handleDelete(alert) {
    if (busyId) return;
    setBusyId(alert.id);
    try {
      const token = await getValidAccessToken();
      await adminApi.deleteProductAlert(productId, alert.id, token);
      toast.success("Removed from notify list");
      await loadAlerts();
    } catch (err) {
      toast.error(err?.message || "Could not remove alert.");
    } finally {
      setBusyId("");
    }
  }

  async function handleSendEmails() {
    if (sendingEmails || counts.emailPending === 0) return;
    setSendingEmails(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.sendProductAlertEmails(productId, token);
      const result = res?.data || res;
      toast.success(res?.message || result?.message || "Email alerts processed.");
      setConfirmSend(false);
      await loadAlerts();
    } catch (err) {
      toast.error(err?.message || "Could not send email alerts.");
    } finally {
      setSendingEmails(false);
    }
  }

  async function handleCopyPhones() {
    const phones = Array.from(
      new Set(
        alerts
          .filter((a) => !a.notified && a.phone)
          .map((a) => String(a.phone).trim())
      )
    );
    const target = phones.length > 0 ? phones : alerts.map((a) => String(a.phone).trim()).filter(Boolean);
    if (target.length === 0) {
      toast.info("No phone numbers to copy.");
      return;
    }
    try {
      await navigator.clipboard.writeText(target.join(", "));
      toast.success(`Copied ${target.length} phone ${target.length === 1 ? "number" : "numbers"}`);
    } catch {
      toast.error("Could not copy automatically.");
    }
  }

  function handleExportCsv() {
    if (alerts.length === 0) {
      toast.info("Nothing to export.");
      return;
    }
    const header = ["Phone", "Email", "Name", "Status", "Email Sent", "Channel", "Date Added"];
    const rows = alerts.map((a) => [
      a.phone || "",
      a.email || "",
      a.name || "",
      a.notified ? "Notified" : "Waiting",
      a.emailNotified ? "Yes" : "No",
      a.channel || "",
      a.createdAt ? new Date(a.createdAt).toISOString().slice(0, 10) : "",
    ]);
    const csv = [header, ...rows]
      .map((line) =>
        line
          .map((cell) => {
            const s = String(cell ?? "");
            const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
            return `"${safe.replace(/"/g, '""')}"`;
          })
          .join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `notify-list-${productSlug || productId}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_1px_3px_rgba(13,26,61,0.03)]">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#EEF2F7] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Bell className="size-4" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
                Notify Me Waitlist
              </h2>
              {counts.waiting > 0 && (
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
                  {counts.waiting} waiting
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Buyers waiting for this product. Emails only send when you click Send Email Alerts (never sent twice).
            </p>
          </div>
        </div>

        {/* Summary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-3 text-[11px] font-semibold text-white hover:bg-emerald-700"
          >
            <UserPlus className="size-3" />
            <span>Add</span>
          </button>
          <button
            type="button"
            disabled={alerts.length === 0}
            onClick={() => void handleCopyPhones()}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D] disabled:opacity-45"
          >
            <Copy className="size-3" />
            <span>Copy Phones</span>
          </button>
          <button
            type="button"
            disabled={alerts.length === 0}
            onClick={handleExportCsv}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3 text-[11px] font-semibold text-[#0D1A3D] hover:border-[#0D1A3D] disabled:opacity-45"
          >
            <Download className="size-3" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            disabled={counts.emailPending === 0 || sendingEmails}
            onClick={() => setConfirmSend(true)}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-3.5 text-[11px] font-semibold text-white hover:bg-[#162857] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="size-3" />
            <span>
              Send Email Alerts{counts.emailPending > 0 ? ` (${counts.emailPending})` : ""}
            </span>
          </button>
        </div>
      </div>

      {/* Confirm Send Emails Strip */}
      {confirmSend && (
        <div className="flex flex-col gap-3 border-b border-amber-200 bg-amber-50/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-amber-950">
            Send a <strong className="font-semibold">&ldquo;Now Available&rdquo;</strong> email to{" "}
            <strong className="font-semibold">{counts.emailPending}</strong> waiting{" "}
            {counts.emailPending === 1 ? "buyer" : "buyers"} with unsent emails? Already-emailed buyers will be skipped automatically.
          </p>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="pill"
              disabled={sendingEmails}
              onClick={() => setConfirmSend(false)}
              className="h-8 px-3 text-xs font-semibold normal-case tracking-normal"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              shape="pill"
              disabled={sendingEmails}
              onClick={() => void handleSendEmails()}
              className="h-8 bg-[#0D1A3D] px-4 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#162857]"
            >
              {sendingEmails ? (
                <>
                  <Loader2 className="size-3 animate-spin" />
                  <span>Sending...</span>
                </>
              ) : (
                <span>Yes, Send Now</span>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Body */}
      {!liveApi ? (
        <div className="p-6 text-xs text-[#64748B]">
          Connect NEXT_PUBLIC_API_URL to manage saved waitlist alerts.
        </div>
      ) : loading ? (
        <div className="flex items-center justify-center gap-2 p-8 text-xs text-[#64748B]">
          <Loader2 className="size-4 animate-spin" />
          <span>Loading notify list...</span>
        </div>
      ) : alerts.length === 0 ? (
        <div className="p-8 text-center">
          <p className="text-sm font-semibold text-[#0D1A3D]">No one waiting yet</p>
          <p className="mt-1 text-xs text-[#64748B]">
            Shoppers who tap &ldquo;Notify me&rdquo; on this product will appear here with their phone number and email.
          </p>
        </div>
      ) : (
        <>
          {/* Compact Stat Row */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-b border-[#EEF2F7] bg-[#F8FAFC] px-4 py-2 text-[11px] text-[#64748B] sm:px-6 tabular-nums">
            <span>
              Total: <strong className="font-semibold text-[#0D1A3D]">{counts.total}</strong>
            </span>
            <span>
              Waiting: <strong className="font-semibold text-amber-700">{counts.waiting}</strong>
            </span>
            <span>
              Emails Sent: <strong className="font-semibold text-sky-700">{counts.emailSent}</strong>
            </span>
            <span>
              Notified: <strong className="font-semibold text-emerald-700">{counts.notified}</strong>
            </span>
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full table-fixed text-left text-xs xl:table-auto">
              <thead>
                <tr className="border-b border-[#EEF2F7] text-[10px] font-semibold uppercase tracking-wide text-[#64748B] xl:text-[10.5px]">
                  <th className="w-[24%] px-4 py-2.5 xl:w-auto xl:px-6">Phone</th>
                  <th className="w-[27%] px-2 py-2.5 xl:w-auto xl:px-3">Email</th>
                  <th className="w-[14%] px-2 py-2.5 xl:w-auto xl:px-3">Added</th>
                  <th className="w-[15%] px-2 py-2.5 xl:w-auto xl:px-3">Status</th>
                  <th className="w-[20%] py-2.5 pl-2 pr-4 text-right xl:w-auto xl:pl-3 xl:pr-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {alerts.map((alert) => {
                  const waUrl = buildWhatsAppAlertUrl(alert, productName, productSlug);
                  const isBusy = busyId === alert.id;
                  return (
                    <tr key={alert.id} className={alert.notified ? "bg-[#F9FBFD]/70" : "bg-white"}>
                      <td className="px-4 py-3 xl:px-6">
                        {alert.phone ? (
                          <div className="flex items-center gap-2">
                            <a
                              href={`tel:${String(alert.phone || "").replace(/[^\d+]/g, "")}`}
                              className="inline-flex items-center gap-1.5 font-semibold text-[#0D1A3D] tabular-nums hover:underline"
                            >
                              <Phone className="size-3 text-emerald-600" />
                              <span>{alert.phone}</span>
                            </a>
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Send WhatsApp notification"
                                className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-600 hover:text-white"
                              >
                                <WhatsAppIcon className="size-3.5" />
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#94A3B8]">—</span>
                        )}
                        {alert.name && (
                          <p className="mt-0.5 text-[10.5px] text-[#64748B]">{alert.name}</p>
                        )}
                      </td>
                      <td className="px-2 py-3 xl:px-3">
                        {alert.email ? (
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span className="inline-flex min-w-0 max-w-full items-center gap-1 text-[#334155]">
                              <Mail className="size-3 shrink-0 text-[#94A3B8]" />
                              <span className="truncate">{alert.email}</span>
                            </span>
                            {alert.emailNotified && (
                              <span className="rounded-full bg-sky-50 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-800 ring-1 ring-inset ring-sky-200">
                                Email sent
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-[#94A3B8]">-</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-[#64748B]">
                        {formatShortDate(alert.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {alert.notified ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                            <CheckCircle2 className="size-3 text-emerald-600" />
                            <span>Notified</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
                            <span>Waiting</span>
                          </span>
                        )}
                      </td>
                      <td className="whitespace-nowrap py-3 pl-3 pr-6 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleToggleNotified(alert)}
                            className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                              alert.notified
                                ? "border border-[#DCE3EE] bg-white text-[#475569] hover:border-[#0D1A3D]"
                                : "bg-emerald-600 text-white hover:bg-emerald-700"
                            }`}
                          >
                            <Check className="size-3" />
                            <span>{alert.notified ? "Undo" : "Mark Notified"}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            aria-label="Remove entry"
                            onClick={() => void handleDelete(alert)}
                            className="flex size-7 cursor-pointer items-center justify-center rounded-full text-[#94A3B8] hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-[#EEF2F6] md:hidden">
            {alerts.map((alert) => {
              const waUrl = buildWhatsAppAlertUrl(alert, productName, productSlug);
              const isBusy = busyId === alert.id;
              return (
                <div key={alert.id} className="space-y-2.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      {alert.phone ? (
                        <a
                          href={`tel:${String(alert.phone || "").replace(/[^\d+]/g, "")}`}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0D1A3D] tabular-nums"
                        >
                          <Phone className="size-3.5 text-emerald-600" />
                          <span>{alert.phone}</span>
                        </a>
                      ) : (
                        <p className="text-sm font-semibold text-[#64748B]">Email only</p>
                      )}
                      {alert.email && (
                        <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#475569]">
                          <span>{alert.email}</span>
                          {alert.emailNotified && (
                            <span className="rounded-full bg-sky-50 px-1.5 py-0.5 text-[9.5px] font-bold text-sky-800 ring-1 ring-inset ring-sky-200">
                              Email sent
                            </span>
                          )}
                        </p>
                      )}
                      <p className="mt-0.5 text-[10.5px] text-[#94A3B8]">
                        {alert.name ? `${alert.name} · ` : ""}
                        {formatShortDate(alert.createdAt)}
                      </p>
                    </div>
                    {alert.notified ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-800 ring-1 ring-inset ring-emerald-200">
                        <CheckCircle2 className="size-3 text-emerald-600" />
                        <span>Notified</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-800 ring-1 ring-inset ring-amber-200">
                        <span>Waiting</span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {waUrl && (
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800"
                      >
                        <WhatsAppIcon className="size-3.5 text-emerald-600" />
                        <span>WhatsApp</span>
                      </a>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleNotified(alert)}
                      className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3 text-xs font-semibold ${
                        alert.notified
                          ? "border border-[#DCE3EE] bg-white text-[#475569]"
                          : "bg-emerald-600 text-white"
                      }`}
                    >
                      <Check className="size-3.5" />
                      <span>{alert.notified ? "Undo" : "Mark Notified"}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      aria-label="Remove entry"
                      onClick={() => void handleDelete(alert)}
                      className="ml-auto flex size-8 cursor-pointer items-center justify-center rounded-full border border-[#E2E8F0] text-[#94A3B8]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <AddToWaitlistModal
        open={addOpen}
        onOpenChange={setAddOpen}
        fixedProduct={{
          id: productId,
          name: productName || "Product Waitlist",
        }}
        onAdded={() => {
          void loadAlerts();
        }}
      />
    </section>
  );
}
