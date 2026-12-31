"use client";

import Link from "next/link";
import { Eye, Printer } from "lucide-react";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";

/**
 * Shared desktop table row action group for /admin/orders and /admin/payments.
 * - Opens consolidated OrderDocumentModal (Print / Download / Share) via Print.
 * - Calm A5-aligned palette (light mist Print, soft blue View).
 */
export function TableRowActions({
  href,
  primaryLabel = "View",
  printTitle = "Print, download or share document",
  openAriaLabel = "View details",
  onPrint,
}) {
  return (
    <div className="inline-flex items-center justify-end gap-1 xl:gap-1.5">
      <button
        type="button"
        onClick={onPrint}
        title={printTitle}
        aria-label={printTitle}
        className="inline-flex h-8.5 w-8.5 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#CFD8E6] bg-[#F3F5F9] text-[12px] font-semibold text-[#0D1A3D] shadow-[0_1px_2px_rgba(13,26,61,0.03)] transition-[color,background-color,border-color,transform] duration-150 hover:border-[#0D1A3D]/40 hover:bg-[#E6ECF5] active:scale-[0.97] xl:h-9 xl:w-auto xl:px-3"
      >
        <Printer className="size-3.5 shrink-0" strokeWidth={1.9} aria-hidden="true" />
        <span className="hidden xl:inline">Print</span>
      </button>

      <Link
        href={href}
        title={openAriaLabel}
        aria-label={openAriaLabel}
        className="inline-flex h-8.5 w-8.5 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#BDD3F2] bg-[#EEF4FC] text-[12px] font-semibold text-[#1D4ED8] shadow-[0_1px_2px_rgba(29,78,216,0.06)] transition-[color,background-color,border-color,transform] duration-150 hover:border-[#93B8EA] hover:bg-[#DCE9FB] hover:text-[#1E40AF] active:scale-[0.97] xl:h-9 xl:w-auto xl:px-3"
      >
        <Eye className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="hidden xl:inline">{primaryLabel}</span>
      </Link>
    </div>
  );
}

/**
 * Shared mobile card primary action bar for /admin/orders and /admin/payments.
 * - Defaults to Share on mobile (opens OrderDocumentModal in colorful Share mode).
 * - Print / Download stays one tap away inside the modal.
 * - Equal 2-column 40px thumb-friendly grid: Share | View.
 */
export function MobileRowActions({
  href,
  primaryLabel = "View",
  shareAriaLabel = "Share document",
  onShare,
}) {
  return (
    <div className="grid grid-cols-2 gap-2 pt-0.5">
      <button
        type="button"
        onClick={onShare}
        aria-label={shareAriaLabel}
        className="inline-flex h-10 cursor-pointer touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#B7DEC9] bg-[#EFF7F2] px-3 text-[12px] font-semibold text-[#235E42] transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] active:bg-[#DCF0E4]"
      >
        <WhatsAppIcon className="size-3.5 shrink-0" />
        <span>Share</span>
      </button>

      <Link
        href={href}
        className="inline-flex h-10 touch-manipulation select-none items-center justify-center gap-1.5 rounded-xl border border-[#BDD3F2] bg-[#EEF4FC] px-3 text-[12px] font-semibold text-[#1D4ED8] transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] active:bg-[#DCE9FB]"
      >
        <Eye className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span>{primaryLabel}</span>
      </Link>
    </div>
  );
}
