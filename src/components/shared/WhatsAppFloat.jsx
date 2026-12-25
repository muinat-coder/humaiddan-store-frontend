"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  Clock,
  Phone,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { STORE_INFO } from "@/lib/constants";
import { cn } from "@/lib/utils";

const DESK_STYLES = {
  goods: {
    icon: ShoppingBag,
    title: "Sales & Order Desk",
    subtitle: "Stock checks, pricing, sizing & bulk orders",
    iconClass:
      "bg-[#EEF1F7] text-[#0D1A3D] group-hover:bg-whatsapp group-hover:text-white",
  },
  delivery: {
    icon: Truck,
    title: "Dispatch & Waybills",
    subtitle: "Lagos pickup, riders & Tue/Fri park delivery",
    iconClass:
      "bg-amber-50 text-[#9A7A2E] ring-1 ring-amber-200/70 group-hover:bg-whatsapp group-hover:text-white group-hover:ring-whatsapp",
  },
};

// Check live Lagos WAT (UTC+1) business hours: Mon–Fri, 9:00 AM–6:00 PM
function getLagosDeskStatus() {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      weekday: "short",
      hour: "numeric",
      hour12: false,
    }).formatToParts(new Date());
    const weekday = parts.find((p) => p.type === "weekday")?.value || "";
    const hour = Number(parts.find((p) => p.type === "hour")?.value || 0);
    const isWeekday = ["Mon", "Tue", "Wed", "Thu", "Fri"].includes(weekday);
    return isWeekday && hour >= 9 && hour < 18;
  } catch {
    return true;
  }
}

export function WhatsAppFloat() {
  const pathname = usePathname() || "";
  const hasStickyBottomBar =
    pathname.startsWith("/products/") || pathname.startsWith("/checkout");

  const [open, setOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const containerRef = useRef(null);

  useEffect(() => {
    setIsOnline(getLagosDeskStatus());
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [open]);

  const contacts = useMemo(() => STORE_INFO.whatsappContacts || [], []);

  return (
    <div
      ref={containerRef}
      className={cn(
        "pointer-events-none fixed right-4 z-40 flex flex-col items-end gap-3 sm:right-6",
        hasStickyBottomBar
          ? "bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-6"
          : "bottom-[max(1.25rem,env(safe-area-inset-bottom))] lg:bottom-6"
      )}
    >
      {/* Premium WhatsApp Concierge Popover */}
      <div
        role="dialog"
        aria-modal="false"
        aria-label="Humaiddan Stores WhatsApp support"
        aria-hidden={!open}
        className={cn(
          "w-[min(calc(100vw-2rem),360px)] origin-bottom-right overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-[0_28px_70px_-20px_rgba(13,26,61,0.32)] transition-all duration-200 ease-out motion-reduce:transition-none",
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none invisible translate-y-3 scale-95 opacity-0"
        )}
      >
        {/* Minimal Midnight Navy Header */}
        <div className="relative bg-[#0D1A3D] px-5 pb-5 pt-5 text-white">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15">
                <WhatsAppIcon className="size-5.5 text-[#3FE07F]" />
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-[#0D1A3D]",
                    isOnline ? "bg-[#25D366]" : "bg-amber-400"
                  )}
                />
              </div>
              <div>
                <p className="font-display text-[15px] font-semibold tracking-[-0.015em] text-white">
                  Humaiddan Stores
                </p>
                <p className="mt-0.5 text-[11.5px] text-white/75">
                  {isOnline
                    ? "Online now · Typically replies fast"
                    : "Away · Replies next business morning"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp menu"
              className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white/65 transition-colors hover:bg-white/12 hover:text-white"
            >
              <X className="size-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        {/* Soft Chat Body */}
        <div className="space-y-4 bg-[#F5F6F8] p-4">
          {/* Warm Incoming Greeting Bubble */}
          <div className="rounded-2xl rounded-tl-md border border-[#E5E7EB]/80 bg-white px-4 py-3 text-[12.5px] leading-relaxed text-gray-700 shadow-[0_1px_2px_rgba(13,26,61,0.03)]">
            <p className="font-semibold text-[#0D1A3D]">Welcome to our WhatsApp desk</p>
            <p className="mt-0.5 text-gray-500">
              Select a team below to start a chat with a pre-filled message.
            </p>
          </div>

          {/* Desk Selection Rows */}
          <div className="space-y-2.5">
            {contacts.map((contact) => {
              const style = DESK_STYLES[contact.id] || DESK_STYLES.goods;
              const Icon = style.icon;
              const href = `${contact.whatsappUrl}?text=${encodeURIComponent(contact.prefill)}`;

              return (
                <a
                  key={contact.id}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setOpen(false)}
                  tabIndex={open ? 0 : -1}
                  className="group flex items-center gap-3.5 rounded-2xl border border-[#E5E7EB] bg-white p-3.5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] transition-all duration-150 hover:border-whatsapp/55 hover:bg-[#F2FBF5] hover:shadow-[0_8px_20px_-10px_rgba(21,128,61,0.22)]"
                >
                  <span
                    className={cn(
                      "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-150",
                      style.iconClass
                    )}
                  >
                    <Icon className="size-[18px]" strokeWidth={1.8} />
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[13.5px] font-semibold leading-tight text-[#0D1A3D] transition-colors group-hover:text-[#126B36]">
                      {style.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11.5px] text-gray-500">
                      {style.subtitle}
                    </p>
                  </div>

                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-all duration-150 group-hover:translate-x-0.5 group-hover:bg-whatsapp group-hover:text-white">
                    <ArrowRight className="size-3.5" strokeWidth={2} />
                  </span>
                </a>
              );
            })}
          </div>
        </div>

        {/* Minimal Direct Call & Hours Footer */}
        <div className="border-t border-[#E5E7EB] bg-white px-5 py-3.5 text-[11.5px]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-gray-500">
              <Phone className="size-3.5 text-[#0D1A3D]" strokeWidth={1.9} />
              <span>Call directly</span>
            </span>
            <span className="flex items-center gap-2 tabular-nums">
              {STORE_INFO.phones.map((entry, idx) => (
                <span key={entry.number} className="inline-flex items-center gap-2">
                  {idx > 0 && <span className="text-gray-300">·</span>}
                  <a
                    href={entry.href}
                    tabIndex={open ? 0 : -1}
                    className="font-semibold text-[#0D1A3D] transition-colors hover:text-[#9A7A2E] hover:underline underline-offset-4"
                  >
                    {entry.display}
                  </a>
                </span>
              ))}
            </span>
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-gray-400">
            <Clock className="size-3 shrink-0" />
            <span>Mon–Fri, 9am–6pm · Park: Tue &amp; Fri</span>
          </p>
        </div>
      </div>

      {/* Floating Trigger */}
      <div className="pointer-events-auto group flex items-center gap-2.5">
        {!open && (
          <span className="pointer-events-none hidden translate-x-2 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-semibold text-[#0D1A3D] opacity-0 shadow-lg shadow-primary-950/10 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 lg:inline-flex">
            Need help? Chat with us
          </span>
        )}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={
            open
              ? "Close WhatsApp contact options"
              : "Open WhatsApp contact options"
          }
          className="press-scale flex size-13 cursor-pointer items-center justify-center rounded-full bg-whatsapp text-white shadow-lg shadow-[#0D1A3D]/20 ring-4 ring-white/85 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:size-14"
        >
          {open ? (
            <X className="size-6" strokeWidth={2.1} />
          ) : (
            <WhatsAppIcon className="size-7" />
          )}
        </button>
      </div>
    </div>
  );
}
