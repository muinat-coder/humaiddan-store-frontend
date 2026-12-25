"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { PasswordInput } from "@/components/ui/password-input";

function safeNextPath(raw, fallback = "/shop") {
  if (!raw || typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//")) return fallback;
  return raw;
}

function SetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams?.get("next"), "/shop");

  const role = useSessionStore((state) => state.role);
  const user = useSessionStore((state) => state.user);
  const setPassword = useSessionStore((state) => state.setPassword);

  const [password, setPasswordValue] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [hydrated, setHydrated] = useState(
    () => useSessionStore.persist?.hasHydrated?.() ?? false
  );

  useEffect(() => {
    if (hydrated) return;
    const unsub = useSessionStore.persist?.onFinishHydration?.(() => {
      setHydrated(true);
    });
    if (useSessionStore.persist?.hasHydrated?.()) setHydrated(true);
    return () => unsub?.();
  }, [hydrated]);

  useEffect(() => {
    if (hydrated && role === "guest") {
      router.replace("/login");
    }
  }, [hydrated, role, router]);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");

    if (password.length < 8) {
      setErrorMessage("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await setPassword(password);
      toast.success("Password saved! You can now sign in with email or Google.");
      router.replace(nextPath);
    } catch (err) {
      setErrorMessage(err.message || "Could not save your password.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!hydrated || role === "guest") {
    return <div className="py-16 text-center text-sm text-gray-500">Loading…</div>;
  }

  return (
    <div className="mx-auto w-full max-w-[420px]">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-primary-950">
          Set a password
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          {user?.email
            ? `Finish setting up ${user.email} so you can also sign in with email.`
            : "Add a password so you can sign in with either Google or email."}
        </p>
      </div>

      <div className="mt-7 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs sm:p-8">
        {errorMessage && (
          <FormAlert
            variant="error"
            message={errorMessage}
            onClose={() => setErrorMessage("")}
            className="mb-4"
          />
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField
            id="sp-password"
            label="New Password"
            hint="Minimum 8 characters"
            required
          >
            <PasswordInput
              id="sp-password"
              autoComplete="new-password"
              minLength={8}
              value={password}
              onChange={(e) => {
                setPasswordValue(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder="Create a password"
              required
            />
          </FormField>

          <FormField id="sp-confirm" label="Confirm Password" required>
            <PasswordInput
              id="sp-confirm"
              autoComplete="new-password"
              minLength={8}
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder="Repeat your password"
              required
            />
          </FormField>

          <Button
            type="submit"
            size="lg"
            shape="rounded"
            disabled={submitting}
            className="press-scale mt-1 w-full"
          >
            {submitting ? "Saving..." : "Save password"}
          </Button>
        </form>

        <div className="mt-5 text-center">
          <Link
            href={nextPath}
            className="text-xs font-medium text-gray-500 underline decoration-gray-300 underline-offset-4 transition-colors hover:text-primary-500"
          >
            Skip for now
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function SetPasswordPage() {
  return (
    <section className="bg-[#F7F6F3] px-4 py-12 sm:py-20">
      <Suspense fallback={<div className="py-16 text-center text-sm text-gray-500">Loading…</div>}>
        <SetPasswordForm />
      </Suspense>
    </section>
  );
}
