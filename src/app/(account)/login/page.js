"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { GoogleSignInButton } from "@/components/shared/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

const REMEMBERED_ACCOUNT_KEY = "hmd_remembered_account";

function readRememberedAccount() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(REMEMBERED_ACCOUNT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const email = String(parsed?.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) return null;
    return {
      email,
      name: String(parsed?.name || "").trim(),
    };
  } catch {
    return null;
  }
}

function saveRememberedAccount({ email = "", name = "" } = {}) {
  if (typeof window === "undefined") return;
  const cleanEmail = String(email || "").trim().toLowerCase();
  if (!cleanEmail) return;
  try {
    window.localStorage.setItem(
      REMEMBERED_ACCOUNT_KEY,
      JSON.stringify({
        email: cleanEmail,
        name: String(name || "").trim(),
      })
    );
  } catch {
    // Ignore storage errors in private/restricted browsers.
  }
}

function clearRememberedAccount() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(REMEMBERED_ACCOUNT_KEY);
  } catch {
    // Ignore storage errors.
  }
}

function getAccountInitials(name = "", email = "") {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  const local = String(email || "").split("@")[0] || "U";
  return local.slice(0, 2).toUpperCase();
}

function getFirstName(name = "") {
  const first = String(name || "").trim().split(/\s+/)[0] || "";
  return first;
}

function safeNextPath(raw, fallback = "/dashboard") {
  if (!raw || typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

const LOCAL_QUICK_ACCOUNTS = [
  {
    id: "retail",
    label: "Buyer",
    email: "buyer@humaiddanstore.com",
    role: "retail",
    target: "/dashboard",
    tone: "hover:border-slate-400 hover:bg-slate-50 hover:text-[#0D1A3D]",
  },
  {
    id: "staff",
    label: "Staff",
    email: "staff@humaiddanstore.com",
    role: "staff",
    target: "/admin",
    tone: "hover:border-sky-400 hover:bg-sky-50 hover:text-sky-800",
  },
  {
    id: "wholesale",
    label: "Distributor",
    email: "abuja.distributor@humaiddanstore.com",
    role: "wholesale",
    target: "/dashboard",
    tone: "hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800",
  },
  {
    id: "premium_wholesale",
    label: "Distributor Premium",
    email: "premium.distributor@humaiddanstore.com",
    role: "premium_wholesale",
    target: "/dashboard",
    tone: "hover:border-[#C9A24B] hover:bg-[#FEF8EA] hover:text-[#8E6514]",
  },
  {
    id: "admin",
    label: "Admin",
    email: "haruna.popoola@yahoo.com",
    role: "admin",
    target: "/admin",
    tone: "hover:border-[#0D1A3D] hover:bg-[#EEF2FA] hover:text-[#0D1A3D]",
  },
];

const LOCAL_SEED_PASSWORD =
  process.env.NEXT_PUBLIC_LOCAL_SEED_PASSWORD || "123456";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams?.get("next"), "/dashboard");

  const setRole = useSessionStore((state) => state.setRole);
  const role = useSessionStore((state) => state.role);
  const accessToken = useSessionStore((state) => state.accessToken);
  const refreshSession = useSessionStore((state) => state.refreshSession);
  const login = useSessionStore((state) => state.login);
  const liveApi = isApiConfigured();
  const showDemoLogin = !liveApi || process.env.NODE_ENV !== "production";

  // Keep /login and the top nav 100% consistent: if a stale persisted profile is
  // sitting in localStorage when /login mounts, verify the session cookie immediately.
  // Valid cookie -> redirect straight back to destination; invalid (401) -> clearSession()
  // drops the ghost avatar from the header right away.
  useEffect(() => {
    if (!liveApi || role === "guest") return;
    let active = true;
    (async () => {
      const token = accessToken || (await refreshSession());
      if (!active || !token) return;
      const latestRole = useSessionStore.getState().role;
      if (latestRole === "guest") return;
      if (latestRole === "admin" || latestRole === "staff") {
        router.replace(nextPath.startsWith("/admin") ? nextPath : "/admin");
      } else {
        router.replace(nextPath);
      }
    })();
    return () => {
      active = false;
    };
  }, [liveApi, role, accessToken, refreshSession, nextPath, router]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [rememberedAccount, setRememberedAccount] = useState(null);
  const [showEmailField, setShowEmailField] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [quickSigningId, setQuickSigningId] = useState("");

  async function handleQuickSignIn(account) {
    if (submitting || quickSigningId) return;
    setErrorMessage("");
    const dest =
      account.role === "admin" || account.role === "staff"
        ? nextPath.startsWith("/admin")
          ? nextPath
          : "/admin"
        : nextPath;

    if (!liveApi) {
      setRole(account.role);
      router.replace(dest);
      return;
    }

    setQuickSigningId(account.id);
    try {
      const res = await login({
        email: account.email,
        password: LOCAL_SEED_PASSWORD,
        rememberMe: true,
      });
      const loggedUser = res?.user || res;
      if (loggedUser?.email) {
        saveRememberedAccount({
          email: loggedUser.email,
          name: loggedUser?.name || "",
        });
      }
      toast.success(`Signed in as ${account.label}`);
      router.replace(dest);
    } catch (err) {
      const msg =
        err?.message ||
        `Could not sign in as ${account.label}. Check that local backend is running and seeded.`;
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setQuickSigningId("");
    }
  }

  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    const saved = readRememberedAccount();
    if (!saved) return;
    setRememberedAccount(saved);
    setEmail(saved.email);
    setShowEmailField(false);
    setRememberMe(true);
    // Focus password straight away on fine-pointer devices so returning users just type and hit Enter.
    if (window.matchMedia?.("(pointer: fine)")?.matches) {
      window.requestAnimationFrame(() => passwordRef.current?.focus());
    }
  }, []);

  const isQuickUnlock = Boolean(rememberedAccount && !showEmailField);
  const firstName = getFirstName(rememberedAccount?.name);
  const initials = getAccountInitials(
    rememberedAccount?.name,
    rememberedAccount?.email || email
  );

  function handleSwitchAccount() {
    clearRememberedAccount();
    setRememberedAccount(null);
    setEmail("");
    setPassword("");
    setShowEmailField(true);
    setErrorMessage("");
    window.requestAnimationFrame(() => emailRef.current?.focus());
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    if (!liveApi) {
      setRole("retail");
      if (rememberMe && email.trim()) {
        saveRememberedAccount({ email: email.trim(), name: "Amina Bello" });
      } else {
        clearRememberedAccount();
      }
      toast.success("Signed in");
      router.replace(nextPath);
      return;
    }

    setSubmitting(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const user = await login({ email: cleanEmail, password, rememberMe });
      if (rememberMe) {
        saveRememberedAccount({
          email: user?.email || cleanEmail,
          name: user?.name || "",
        });
      } else {
        clearRememberedAccount();
      }
      toast.success(`Welcome back, ${user?.name || "friend"}!`);
      if (user?.role === "admin" || user?.role === "staff") {
        router.replace("/admin");
      } else {
        router.replace(nextPath);
      }
    } catch (err) {
      const message =
        err?.message === "Failed to fetch"
          ? "Could not reach the server. Please make sure the backend is running and try again."
          : err.message || "Invalid email or password.";
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[420px]">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-primary-950">
          {isQuickUnlock
            ? firstName
              ? `Welcome back, ${firstName}`
              : "Welcome back"
            : "Sign in"}
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          {isQuickUnlock
            ? "Enter your password to continue."
            : "Welcome back to Humaiddan Stores."}
        </p>
      </div>

      <div className="mt-7 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs sm:p-8">
        {errorMessage && (
          <FormAlert
            variant="error"
            title="Unable to sign in"
            message={errorMessage}
            onClose={() => setErrorMessage("")}
            className="mb-4"
          />
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isQuickUnlock ? (
            <div className="space-y-1.5">
              {/* Keep browser password managers paired with the remembered account */}
              <input
                type="email"
                name="email"
                autoComplete="username"
                value={email}
                readOnly
                tabIndex={-1}
                aria-hidden="true"
                className="sr-only"
              />
              <div className="flex items-center gap-3 rounded-2xl border border-[#DCE4F0] bg-[#F7F9FC] p-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#0D1A3D] font-display text-sm font-bold tracking-wide text-[#EAD08B] ring-1 ring-[#C9A24B]/35">
                  {initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#0D1A3D]">
                    {rememberedAccount?.name || "Saved account"}
                  </p>
                  <p className="truncate text-xs text-[#5B6C84]">{email}</p>
                  <p className="mt-0.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-emerald-700">
                    <CheckCircle2 className="size-3 shrink-0" aria-hidden="true" />
                    <span>Remembered on this device</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="inline-flex h-9 shrink-0 cursor-pointer touch-manipulation items-center gap-1 rounded-full border border-[#DCE3EE] bg-white px-2.5 text-[11px] font-semibold text-[#0D1A3D] transition-colors active:scale-[0.97] hover:border-[#0D1A3D]/40 hover:bg-[#EEF2FA]"
                >
                  <ArrowLeftRight className="size-3" aria-hidden="true" />
                  <span>Switch</span>
                </button>
              </div>
            </div>
          ) : (
            <FormField id="login-email" label="Email" required>
              <Input
                ref={emailRef}
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMessage) setErrorMessage("");
                }}
                required
              />
            </FormField>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-pass"
                className="text-xs font-semibold text-gray-700"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-primary-500 hover:underline underline-offset-4"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              ref={passwordRef}
              id="login-pass"
              autoComplete="current-password"
              placeholder={
                isQuickUnlock ? "Enter password to unlock" : "Enter your password"
              }
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              required
            />
          </div>

          <label
            htmlFor="login-remember"
            className="flex min-h-10 cursor-pointer select-none items-center gap-2.5 touch-manipulation"
          >
            <input
              id="login-remember"
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="size-4 shrink-0 cursor-pointer rounded border-gray-300 text-primary-600 accent-primary-600 focus:ring-2 focus:ring-primary-500/30 focus:ring-offset-0"
            />
            <span className="flex flex-col leading-tight">
              <span className="text-xs font-semibold text-gray-800">
                Remember me
              </span>
              <span className="text-[11px] text-gray-500">
                {isQuickUnlock
                  ? "Keep my email saved and stay signed in"
                  : "Keep me signed in on this device"}
              </span>
            </span>
          </label>

          <Button
            type="submit"
            size="lg"
            shape="rounded"
            disabled={submitting}
            className="press-scale mt-1 w-full"
          >
            {submitting
              ? "Signing in..."
              : isQuickUnlock
                ? "Continue"
                : "Sign in"}
          </Button>
        </form>

        <GoogleSignInButton
          text="signin_with"
          label="Sign in with Google"
          rememberMe={rememberMe}
          onSuccess={(user, meta) => {
            if (rememberMe && user?.email) {
              saveRememberedAccount({ email: user.email, name: user?.name || "" });
            } else {
              clearRememberedAccount();
            }
            const target = user?.role === "admin" || user?.role === "staff" ? "/admin" : nextPath;
            if (meta?.needsPassword) {
              router.replace(`/set-password?next=${encodeURIComponent(target)}`);
              return;
            }
            router.replace(target);
          }}
        />

        {showDemoLogin && (
          <div className="mt-6 border-t border-gray-100 pt-5">
            <p className="mb-2.5 text-center text-[11px] font-medium text-gray-500">
              Quick local sign-in
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {LOCAL_QUICK_ACCOUNTS.map((account) => {
                const isBusy = quickSigningId === account.id;
                return (
                  <button
                    key={account.id}
                    type="button"
                    disabled={submitting || Boolean(quickSigningId)}
                    title={account.email}
                    onClick={() => void handleQuickSignIn(account)}
                    className={`min-h-9 cursor-pointer whitespace-nowrap rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors disabled:cursor-not-allowed disabled:opacity-55 ${account.tone}`}
                  >
                    {isBusy ? "Signing in…" : account.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-sm text-gray-600">
        Don&apos;t have an account?{" "}
        <Link
          href={nextPath !== "/dashboard" ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
          className="font-semibold text-primary-500 hover:underline underline-offset-4"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <section className="bg-[#F7F6F3] px-4 py-12 sm:py-20">
      <Suspense fallback={<div className="py-16 text-center text-sm text-gray-500">Loading…</div>}>
        <LoginForm />
      </Suspense>
    </section>
  );
}
