"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, LogOut, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";

const ROLE_LABELS = {
  retail: "Standard Buyer",
  wholesale_applicant: "Distributor Applicant",
  wholesale: "Distributor",
  premium_wholesale: "Premium Distributor",
  staff: "Staff",
};

function formatRemaining(expiresAt) {
  if (!expiresAt) return "";
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const mins = Math.ceil(ms / 60000);
  if (mins >= 60) return `${Math.floor(mins / 60)}h ${mins % 60}m left`;
  return `${mins}m left`;
}

export function ImpersonationBanner() {
  const router = useRouter();
  const impersonation = useSessionStore((s) => s.impersonation);
  const stopImpersonation = useSessionStore((s) => s.stopImpersonation);
  const [exiting, setExiting] = useState(false);
  const [remaining, setRemaining] = useState("");

  useEffect(() => {
    if (!impersonation?.expiresAt) {
      setRemaining("");
      return;
    }
    const tick = () => {
      const ms = new Date(impersonation.expiresAt).getTime() - Date.now();
      setRemaining(formatRemaining(impersonation.expiresAt));
      if (ms <= 0) {
        void stopImpersonation().then((targetId) => {
          toast.info("Impersonation session expired. Returned to your admin account.");
          router.push(targetId ? `/admin/customers/${encodeURIComponent(targetId)}` : "/admin/customers");
        });
      }
    };
    tick();
    const id = window.setInterval(tick, 15000);
    return () => window.clearInterval(id);
  }, [impersonation?.expiresAt, stopImpersonation, router]);

  if (!impersonation?.active) return null;

  const targetName =
    impersonation.targetUser?.name || impersonation.targetUser?.email || "User";
  const targetRole =
    ROLE_LABELS[impersonation.targetUser?.role] || impersonation.targetUser?.role || "User";
  const adminName =
    impersonation.adminUser?.name || impersonation.adminUser?.email || "Admin";

  async function handleExit() {
    if (exiting) return;
    setExiting(true);
    try {
      const targetId = await stopImpersonation();
      toast.success("Returned to your admin account");
      router.push(
        targetId ? `/admin/customers/${encodeURIComponent(targetId)}` : "/admin/customers"
      );
    } catch {
      toast.error("Could not exit impersonation cleanly. Refreshing...");
      window.location.href = "/admin/customers";
    } finally {
      setExiting(false);
    }
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="sticky top-0 z-[70] border-b border-[#D9A73A]/45 bg-[#0D1A3D] text-white shadow-md"
    >
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#EAD08B]/20 text-[#EAD08B]">
            <Eye className="size-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold leading-tight text-white">
              Viewing as <span className="text-[#EAD08B]">{targetName}</span>{" "}
              <span className="font-normal text-white/70">({targetRole})</span>
            </p>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10.5px] leading-none text-white/65">
              <span className="inline-flex items-center gap-1">
                <ShieldAlert className="size-3 text-[#EAD08B]" aria-hidden="true" />
                Actions logged as {adminName}
              </span>
              {remaining && <span>· {remaining}</span>}
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={exiting}
          onClick={() => void handleExit()}
          className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#EAD08B] px-3.5 text-[11px] font-bold text-[#0D1A3D] transition-colors hover:bg-[#F3DC9E] disabled:opacity-60"
        >
          <LogOut className="size-3.5" aria-hidden="true" />
          <span>{exiting ? "Exiting..." : "Exit & Return to Admin"}</span>
        </button>
      </div>
    </div>
  );
}
