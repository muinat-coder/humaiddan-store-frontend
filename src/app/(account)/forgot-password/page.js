"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { apiRequest, isApiConfigured } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { Input, Label } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

function ForgotPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams?.get("token") || "";
  const liveApi = isApiConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleRequestReset(event) {
    event.preventDefault();
    setErrorMessage("");
    if (!liveApi) {
      setSent(true);
      toast.success("Reset link sent");
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest("/api/auth/forgot-password", {
        method: "POST",
        body: { email: email.trim() },
      });
      setSent(true);
      toast.success("Check your inbox for the reset link.");
    } catch (err) {
      setErrorMessage(
        err?.message === "Failed to fetch"
          ? "Could not reach the server. Please try again in a moment."
          : err.message || "Could not send reset link."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCompleteReset(event) {
    event.preventDefault();
    setErrorMessage("");
    setSubmitting(true);
    try {
      await apiRequest("/api/auth/reset-password", {
        method: "POST",
        body: { token, password },
      });
      toast.success("Password updated. Please sign in.");
      router.push("/login");
    } catch (err) {
      setErrorMessage(
        err?.message === "Failed to fetch"
          ? "Could not reach the server. Please try again in a moment."
          : err.message || "Reset link is invalid or expired."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (token) {
    return (
      <form onSubmit={handleCompleteReset} className="mt-7 space-y-5">
        {errorMessage && (
          <FormAlert
            variant="error"
            message={errorMessage}
            onClose={() => setErrorMessage("")}
          />
        )}
        <div>
          <Label htmlFor="fp-new-pass">New Password</Label>
          <PasswordInput
            id="fp-new-pass"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Minimum 8 characters"
            className="mt-2"
          />
        </div>
        <Button type="submit" size="lg" disabled={submitting} className="w-full">
          {submitting ? "Updating..." : "Update Password"}
        </Button>
      </form>
    );
  }

  if (sent) {
    return (
      <p className="mt-5 text-sm leading-relaxed text-gray-600">
        If an account matches that email, a password reset link has been sent (valid for 1 hour).
      </p>
    );
  }

  return (
    <form onSubmit={handleRequestReset} className="mt-7 space-y-5">
      {errorMessage && (
        <FormAlert
          variant="error"
          message={errorMessage}
          onClose={() => setErrorMessage("")}
        />
      )}
      <div>
        <Label htmlFor="fp-email">Email Address</Label>
        <Input
          id="fp-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-2"
        />
      </div>
      <Button type="submit" size="lg" disabled={submitting} className="w-full">
        {submitting ? "Sending..." : "Send Reset Link"}
      </Button>
    </form>
  );
}

export default function ForgotPasswordPage() {
  return (
    <div className="site-container py-16 md:py-24">
      <div className="mx-auto max-w-md border border-gray-300 bg-white p-8 shadow-sm sm:p-10">
        <h1 className="display-heading text-3xl text-primary-500">
          RESET <span className="display-italic text-accent-800">PASSWORD.</span>
        </h1>
        <Suspense fallback={<p className="mt-5 text-sm text-gray-500">Loading…</p>}>
          <ForgotPasswordForm />
        </Suspense>
        <p className="mt-6 text-center text-xs text-gray-600">
          <Link href="/login" className="font-semibold text-primary-500 underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
