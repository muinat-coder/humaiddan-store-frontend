"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Phone,
  ShoppingBag,
  Truck,
  X,
} from "lucide-react";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { STORE_INFO } from "@/lib/constants";
import { cn } from "@/lib/utils";

const CONTACT_ICONS = {
  goods: ShoppingBag,
  delivery: Truck,
};

export function WhatsAppFloat() {
  const pathname = usePathname() || "";
  const hasStickyBottomBar =
    pathname.startsWith("/products/") || pathname.startsWith("/checkout");

  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }

    function handleClickOutside(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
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

  const contacts = STORE_INFO.whatsappContacts || [];

  return (
    <div
      ref={containerRef}
      className={cn(
        "pointer-events-none fixed right-4 z-40 flex flex-col items-end gap-3 sm:right-6",
        hasStickyBottomBar
          ? "bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-6"
          : "bottom-[max(1.25rem,env(safe-area-inset-bottom))] lg:bottom-6",
      )}
    >
      {/* Slide-in Contact Chooser Panel */}
      <div
        role="dialog"
        aria-modal="false"
        aria-label="Choose who to contact on WhatsApp"
        aria-hidden={!open}
        className={cn(
          "w-[min(calc(100vw-2rem),344px)] origin-bottom-right overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-primary-950/20 transition-all duration-250 ease-out motion-reduce:transition-none",
          open
            ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
            : "pointer-events-none invisible translate-y-3 scale-95 opacity-0",
        )}
      >
        {/* Navy Brand Header */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-b-accent-500 bg-primary-900 px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-whatsapp text-white">
              <WhatsAppIcon className="size-5" />
            </span>
            <div>
              <p className="font-display text-sm font-bold leading-tight text-white">
                Chat on WhatsApp
              </p>
              <p className="mt-0.5 text-[11.5px] text-white/75">
                Choose the right desk for faster help
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close WhatsApp menu"
            className="flex size-8 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="size-4" strokeWidth={2} />
          </button>
        </div>

        {/* Enquiry Options */}
        <div className="space-y-2.5 p-4">
          {contacts.map((contact) => {
            const Icon = CONTACT_ICONS[contact.id] || ShoppingBag;
            const href = `${contact.whatsappUrl}?text=${encodeURIComponent(
              contact.prefill,
            )}`;

            return (
              <a
                key={contact.id}
                href={href}
                target="_blank"
                rel="noreferrer"
                onClick={() => setOpen(false)}
                tabIndex={open ? 0 : -1}
                className="group flex items-start gap-3.5 rounded-xl border border-gray-200 bg-gray-50 p-3.5 transition-all duration-150 hover:border-whatsapp/60 hover:bg-success-50/60"
              >
                <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary-500 shadow-xs ring-1 ring-gray-200 transition-colors group-hover:bg-whatsapp group-hover:text-white group-hover:ring-whatsapp">
                  <Icon className="size-[18px]" strokeWidth={1.75} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.1em] text-accent-800">
                      {contact.badge}
                    </span>
                    <ArrowUpRight
                      className="size-3.5 shrink-0 text-gray-400 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-success-700"
                      strokeWidth={2}
                    />
                  </div>
                  <p className="mt-0.5 font-display text-sm font-bold text-primary-500">
                    {contact.role}
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-gray-600">
                    {contact.description}
                  </p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-success-700 tabular-nums">
                    <WhatsAppIcon className="size-3.5" />
                    <span>{contact.number}</span>
                  </p>
                </div>
              </a>
            );
          })}
        </div>

        {/* Call Fallback Footer */}
        <div className="border-t border-gray-200 bg-gray-50 px-4 py-3 text-[11px] text-gray-600">
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1 font-semibold text-primary-500">
              <Phone className="size-3" strokeWidth={2} />
              <span>Prefer to call?</span>
            </span>
            <span className="tabular-nums">
              {STORE_INFO.phones.map((entry, index) => (
                <span key={entry.number}>
                  {index > 0 && " · "}
                  <a
                    href={entry.href}
                    tabIndex={open ? 0 : -1}
                    className="font-semibold text-gray-800 underline decoration-gray-300 underline-offset-2 hover:text-primary-500"
                  >
                    {entry.display}
                  </a>
                </span>
              ))}
            </span>
          </div>
          <p className="mt-1 text-[10.5px] text-gray-500">{STORE_INFO.hours}</p>
        </div>
      </div>

      {/* Trigger Row */}
      <div className="pointer-events-auto group flex items-center gap-2.5">
        {!open && (
          <span className="pointer-events-none hidden translate-x-2 rounded-full border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-primary-500 opacity-0 shadow-lg shadow-primary-950/10 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100 lg:inline-flex">
            Chat on WhatsApp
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
          className="press-scale flex size-13 items-center justify-center rounded-full bg-whatsapp text-white shadow-lg shadow-primary-950/20 ring-4 ring-white/80 transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-xl sm:size-14 cursor-pointer"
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
