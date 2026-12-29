"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function CopyButton({ value, label = "Copy", variant = "dark", className = "" }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`Copied: ${value}`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy automatically.");
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(
        "inline-flex select-none touch-manipulation items-center justify-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] transition-all active:scale-[0.97] cursor-pointer",
        variant === "light"
          ? "border-gray-300 bg-white text-primary-500 hover:border-primary-500 hover:bg-primary-50"
          : "border-white/25 bg-white/10 text-white hover:bg-white hover:text-primary-500",
        className
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      <span>{copied ? "Copied" : label}</span>
    </button>
  );
}
