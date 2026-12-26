"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  CheckCircle2,
  Mail,
  MailWarning,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";

export function UnverifiedBadge({ variant = "light", className = "" }) {
  const styles =
    variant === "dark"
      ? "bg-[#EAD08B]/15 text-[#EAD08B] ring-1 ring-inset ring-[#EAD08B]/35"
      : "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#D9A73A]/35";

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[10.5px] font-semibold leading-none ${styles} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`size-1.5 shrink-0 rounded-full ${
          variant === "dark" ? "bg-[#EAD08B]" : "bg-amber-500"
        }`}
      />
      <span>Unverified</span>
    </span>
  );
}

export function VerifiedBadge({ className = "" }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold leading-none text-emerald-700 ring-1 ring-inset ring-emerald-600/20 ${className}`}
    >
      <CheckCircle2 className="size-3 shrink-0" strokeWidth={2.25} aria-hidden="true" />
      <span>Verified</span>
    </span>
  );
}

export function VerifyEmailModal({
  open,
  onClose,
  email,
  initialNotice = "",
  initialCooldown = 0,
  onVerified,
}) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const setUser = useSessionStore((state) => state.setUser);
  const liveApi = isApiConfigured();

  const [digits, setDigits] = useState(["", "", "", ""]);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(initialNotice);
  const [cooldown, setCooldown] = useState(initialCooldown);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (!open) return;
    setDigits(["", "", "", ""]);
    setError("");
    setNotice(initialNotice);
    setCooldown(initialCooldown);
    const timer = setTimeout(() => inputRefs.current[0]?.focus(), 80);
    return () => clearTimeout(timer);
  }, [open, initialNotice, initialCooldown]);

  useEffect(() => {
    if (!open || cooldown <= 0) return;
    const id = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [open, cooldown]);

  const submitCode = useCallback(
    async (rawCode) => {
      const code = String(rawCode || "").trim();
      if (!/^\d{4}$/.test(code)) {
        setError("Enter the 4-digit code from your email.");
        return;
      }

      if (!liveApi) {
        setUser({ ...useSessionStore.getState().user, emailVerified: true });
        toast.success("Email verified (preview mode).");
        onVerified?.();
        onClose();
        return;
      }

      setSubmitting(true);
      setError("");
      try {
        const token = await getValidAccessToken();
        if (!token) {
          throw new Error("Your session expired. Please sign in again.");
        }
        const res = await commerceApi.confirmEmailVerification(code, token);
        if (res.user) {
          setUser(res.user);
        } else {
          setUser({ ...useSessionStore.getState().user, emailVerified: true });
        }
        toast.success("Email verified! You'll now receive order and account updates.");
        onVerified?.(res.user);
        onClose();
      } catch (err) {
        setError(err?.message || "Incorrect code. Please try again.");
        setDigits(["", "", "", ""]);
        setTimeout(() => inputRefs.current[0]?.focus(), 30);
      } finally {
        setSubmitting(false);
      }
    },
    [liveApi, getValidAccessToken, setUser, onVerified, onClose]
  );

  function handleDigitChange(index, rawValue) {
    const cleaned = rawValue.replace(/\D/g, "");
    if (error) setError("");

    if (!cleaned) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const pasted = cleaned.slice(0, 4).split("");
      const next = ["", "", "", ""];
      pasted.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setDigits(next);
      const focusIdx = Math.min(pasted.length, 3);
      inputRefs.current[focusIdx]?.focus();
      if (pasted.length === 4) {
        void submitCode(next.join(""));
      }
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      if (index < 3) {
        inputRefs.current[index + 1]?.focus();
      } else if (next.every((d) => /^\d$/.test(d))) {
        void submitCode(next.join(""));
      }
      return next;
    });
  }

  function handleKeyDown(index, event) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < 3) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  async function handleResend() {
    if (cooldown > 0 || resending) return;
    setError("");

    if (!liveApi) {
      setCooldown(45);
      setNotice("Preview mode: enter any 4 digits to simulate verification.");
      return;
    }

    setResending(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Your session expired. Please sign in again.");
      const res = await commerceApi.sendEmailVerification(token);
      if (res.alreadyVerified) {
        if (res.user) setUser(res.user);
        toast.success("Your email is already verified.");
        onClose();
        return;
      }
      setCooldown(res.retryAfterSeconds || 45);
      setNotice(
        res.alreadySent
          ? "A 4-digit code was just sent. Please check your inbox and spam folder."
          : "A fresh 4-digit code has been sent to your email."
      );
      setDigits(["", "", "", ""]);
      setTimeout(() => inputRefs.current[0]?.focus(), 30);
    } catch (err) {
      setError(err?.message || "Could not resend verification email.");
    } finally {
      setResending(false);
    }
  }

  const fullCode = digits.join("");

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55 backdrop-blur-[2px]" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-18px_50px_-15px_rgba(13,26,61,0.32)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,440px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:border sm:pb-0 sm:shadow-2xl">
          {/* Brand Navy Header */}
          <div className="relative bg-[#0D1A3D] px-6 py-5 text-white">
            <div className="flex items-start gap-3.5 pr-8">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#EAD08B] ring-1 ring-white/15">
                <Mail className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <DialogPrimitive.Title className="font-display text-lg font-semibold leading-snug text-white">
                  Verify your email
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="mt-1 text-xs leading-relaxed text-white/70">
                  Enter the 4-digit code sent to{" "}
                  <span className="font-medium text-white">{email}</span>
                </DialogPrimitive.Description>
              </div>
            </div>

            <DialogPrimitive.Close
              aria-label="Close verification dialog"
              className="absolute right-4 top-4 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/10 hover:text-white"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submitCode(fullCode);
            }}
            className="space-y-5 p-6"
          >
            {notice && !error && (
              <p className="rounded-xl border border-[#E3EAF4] bg-[#F7F9FC] px-3.5 py-2.5 text-xs leading-relaxed text-[#475569]">
                {notice}
              </p>
            )}

            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs leading-relaxed text-rose-700"
              >
                <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </p>
            )}

            {/* 4-Digit OTP Boxes */}
            <div className="flex items-center justify-center gap-3">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={4}
                  value={digit}
                  aria-label={`Verification digit ${index + 1}`}
                  disabled={submitting}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className={`size-14 rounded-xl border bg-white text-center font-mono text-2xl font-bold text-[#0D1A3D] shadow-2xs transition-all focus:border-[#0D1A3D] focus:outline-none focus:ring-4 focus:ring-[#0D1A3D]/10 disabled:opacity-60 sm:size-15 ${
                    error ? "border-rose-300" : digit ? "border-[#0D1A3D]/40" : "border-[#D5DCE8]"
                  }`}
                />
              ))}
            </div>

            <div className="flex flex-col gap-3">
              <Button
                type="submit"
                shape="pill"
                disabled={submitting || fullCode.length < 4}
                className="h-11 w-full bg-[#8E6514] text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#75520E]"
              >
                {submitting ? "Verifying…" : "Verify account"}
              </Button>

              <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                <span>Code expires in 15 minutes</span>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={cooldown > 0 || resending}
                  className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#0D1A3D] transition-colors hover:underline disabled:cursor-not-allowed disabled:text-[#94A3B8] disabled:no-underline"
                >
                  <RefreshCw
                    className={`size-3 ${resending ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  <span>
                    {resending
                      ? "Sending…"
                      : cooldown > 0
                        ? `Resend in ${cooldown}s`
                        : "Resend code"}
                  </span>
                </button>
              </div>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function EmailVerificationBanner({
  user,
  onVerified,
  compact = false,
  dismissible = true,
}) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const setUser = useSessionStore((state) => state.setUser);
  const liveApi = isApiConfigured();

  const [sending, setSending] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalNotice, setModalNotice] = useState("");
  const [modalCooldown, setModalCooldown] = useState(0);
  const [dismissed, setDismissed] = useState(false);

  const dismissKey = user
    ? `humaiddan-verify-banner-dismissed:${user._id || user.id || user.email || ""}`
    : "";

  useEffect(() => {
    if (!dismissible || !dismissKey) {
      setDismissed(false);
      return;
    }
    try {
      setDismissed(window.sessionStorage.getItem(dismissKey) === "1");
    } catch {
      setDismissed(false);
    }
  }, [dismissible, dismissKey]);

  function handleDismiss() {
    setDismissed(true);
    if (!dismissKey) return;
    try {
      window.sessionStorage.setItem(dismissKey, "1");
    } catch {
      // Ignore storage errors.
    }
  }

  if (!user || user.emailVerified || (dismissible && dismissed)) return null;

  async function handleStartVerify() {
    if (!liveApi) {
      setModalNotice("Preview mode: enter any 4 digits to mark this account verified.");
      setModalCooldown(0);
      setModalOpen(true);
      return;
    }

    setSending(true);
    try {
      const token = await getValidAccessToken();
      if (!token) {
        toast.error("Please sign in again to verify your email.");
        return;
      }
      const res = await commerceApi.sendEmailVerification(token);
      if (res.alreadyVerified) {
        if (res.user) setUser(res.user);
        toast.success("Your email is already verified.");
        onVerified?.(res.user);
        return;
      }
      setModalCooldown(res.retryAfterSeconds || 45);
      if (res.alreadySent) {
        setModalNotice(
          "A 4-digit code was just sent to your inbox. Enter it below or wait a moment to request a new one."
        );
      } else {
        setModalNotice(
          "We just emailed a fresh 4-digit verification code. Check your inbox (and spam folder)."
        );
        toast.success("4-digit verification code sent.");
      }
      setModalOpen(true);
    } catch (err) {
      toast.error(err?.message || "Could not send verification email.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <div
        role="status"
        className={`relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border border-[#EADCC0] bg-[#FEFBF3] pl-6 ${
          dismissible ? "pr-11 sm:pr-5" : "pr-5"
        } sm:flex-row sm:items-center ${compact ? "py-3.5" : "py-4"}`}
      >
        <span
          aria-hidden="true"
          className="absolute bottom-4 left-0 top-4 w-[3px] rounded-r-full bg-[#C9A24B]"
        />
        <div className="flex items-start gap-3.5 sm:items-center">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#9A7A2E] ring-1 ring-[#EADCC0]">
            <MailWarning className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[14px] font-semibold text-[#0D1A3D]">
                Verify your email address
              </p>
              <UnverifiedBadge />
            </div>
            <p className="mt-0.5 text-[13px] leading-relaxed text-[#6B5D42]">
              You can use your dashboard now. Account emails are paused for{" "}
              <span className="font-medium text-[#0D1A3D]">{user.email}</span> until you verify.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={handleStartVerify}
            disabled={sending}
            className="inline-flex h-10 flex-1 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#8E6514] px-5 text-[13px] font-medium text-white shadow-2xs transition-colors hover:bg-[#75520E] disabled:cursor-not-allowed disabled:opacity-65 sm:flex-none"
          >
            <Mail className="size-3.5" aria-hidden="true" />
            <span>{sending ? "Sending code…" : "Verify account"}</span>
          </button>

          {dismissible && (
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss email verification alert"
              title="Dismiss"
              className="absolute right-3 top-3 inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-[#8B7A54] transition-colors hover:bg-[#F3E9D2] hover:text-[#0D1A3D] sm:static"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <VerifyEmailModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        email={user.email}
        initialNotice={modalNotice}
        initialCooldown={modalCooldown}
        onVerified={onVerified}
      />
    </>
  );
}
