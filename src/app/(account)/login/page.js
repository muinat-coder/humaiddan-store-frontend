"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { GoogleSignInButton } from "@/components/shared/GoogleSignInButton";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

function safeNextPath(raw, fallback = "/dashboard") {
  if (!raw || typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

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
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    if (!liveApi) {
      setRole("retail");
      toast.success("Signed in");
      router.replace(nextPath);
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({ email: email.trim(), password });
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
          Sign in
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Welcome back to Humaiddan Stores.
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
          <FormField id="login-email" label="Email" required>
            <Input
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
              id="login-pass"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              required
            />
          </div>

          <Button
            type="submit"
            size="lg"
            shape="rounded"
            disabled={submitting}
            className="press-scale mt-1 w-full"
          >
            {submitting ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <GoogleSignInButton
          text="signin_with"
          label="Sign in with Google"
          onSuccess={(user, meta) => {
            const target = user?.role === "admin" ? "/admin" : nextPath;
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
              Quick local demo access
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => {
                  setRole("retail");
                  router.replace(nextPath);
                }}
                className="min-h-9 cursor-pointer rounded-lg border border-gray-200 px-2 text-xs font-medium text-gray-700 transition-colors hover:border-primary-400 hover:text-primary-600"
              >
                Buyer
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole("wholesale");
                  router.replace(nextPath);
                }}
                className="min-h-9 cursor-pointer rounded-lg border border-gray-200 px-2 text-xs font-medium text-gray-700 transition-colors hover:border-primary-400 hover:text-primary-600"
              >
                Wholesale
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole("admin");
                  router.push("/admin");
                }}
                className="min-h-9 cursor-pointer rounded-lg border border-gray-200 px-2 text-xs font-medium text-gray-700 transition-colors hover:border-primary-400 hover:text-primary-600"
              >
                Admin
              </button>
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
