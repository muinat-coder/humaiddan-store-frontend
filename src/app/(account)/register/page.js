"use client";

import { Suspense, useState } from "react";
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

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams?.get("next"), "/dashboard");

  const setRole = useSessionStore((state) => state.setRole);
  const register = useSessionStore((state) => state.register);
  const liveApi = isApiConfigured();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");

    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    if (!liveApi) {
      setRole("retail");
      toast.success("Account created");
      router.replace(nextPath);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      toast.success(
        "Account created! Check your email for your 4-digit verification code."
      );
      router.replace(nextPath);
    } catch (err) {
      const message =
        err?.message === "Failed to fetch"
          ? "Could not reach the server. Please try again in a moment."
          : err.message || "Could not create account.";
      setErrorMessage(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[420px]">
      <div className="text-center">
        <h1 className="font-display text-3xl font-bold tracking-[-0.025em] text-primary-950">
          Create account
        </h1>
        <p className="mt-2 text-sm text-gray-600">
          Track orders, save addresses, and check out faster.
        </p>
      </div>

      <div className="mt-7 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs sm:p-8">
        {errorMessage && (
          <FormAlert
            variant="error"
            title="Could not create account"
            message={errorMessage}
            onClose={() => setErrorMessage("")}
            className="mb-4"
          />
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="r-name" label="Full Name" required>
            <Input
              id="r-name"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Amina Bello"
            />
          </FormField>

          <FormField id="r-email" label="Email" required>
            <Input
              id="r-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </FormField>

          <FormField id="r-pass" label="Password" hint="Minimum 6 characters" required>
            <PasswordInput
              id="r-pass"
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder="Create a password"
            />
          </FormField>

          <FormField
            id="r-confirm-pass"
            label="Confirm Password"
            required
            error={
              confirmPassword && password !== confirmPassword
                ? "Passwords do not match."
                : undefined
            }
          >
            <PasswordInput
              id="r-confirm-pass"
              autoComplete="new-password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => {
                setConfirmPassword(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              error={Boolean(confirmPassword && password !== confirmPassword)}
              placeholder="Re-enter your password"
            />
          </FormField>

          <Button
            type="submit"
            size="lg"
            shape="rounded"
            disabled={submitting}
            className="press-scale mt-1 w-full"
          >
            {submitting ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <GoogleSignInButton
          text="signup_with"
          label="Sign up with Google"
          onSuccess={(_user, meta) => {
            if (meta?.needsPassword) {
              router.replace(`/set-password?next=${encodeURIComponent(nextPath)}`);
              return;
            }
            router.replace(nextPath);
          }}
        />
      </div>

      <p className="mt-6 text-center text-sm text-gray-600">
        Already have an account?{" "}
        <Link
          href={nextPath !== "/dashboard" ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"}
          className="font-semibold text-primary-500 hover:underline underline-offset-4"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <section className="bg-[#F7F6F3] px-4 py-12 sm:py-20">
      <Suspense fallback={<div className="py-16 text-center text-sm text-gray-500">Loading…</div>}>
        <RegisterForm />
      </Suspense>
    </section>
  );
}
