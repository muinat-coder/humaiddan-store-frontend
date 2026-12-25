"use client";

import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { commerceApi, isApiConfigured } from "@/lib/api-client";

const schema = z.string().trim().email("Please enter a valid email address.");

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    const result = schema.safeParse(email);
    if (!result.success) {
      setError(result.error.issues[0]?.message || "Enter a valid email.");
      return;
    }
    setError("");
    if (!isApiConfigured()) {
      setDone(true);
      setEmail("");
      toast.success("Subscribed (simulated demo)");
      return;
    }

    setSubmitting(true);
    try {
      await commerceApi.subscribeNewsletter(result.data, "footer");
      setDone(true);
      setEmail("");
      toast.success("Subscribed to Humaiddan Stores updates!");
    } catch (err) {
      setError(err.message || "Could not subscribe right now.");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="flex items-center gap-3 border border-accent-500/40 bg-white px-5 py-4 text-sm text-primary-500">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary-500 text-white">
          <Check className="h-4 w-4" />
        </span>
        <span>Thank you. You are subscribed to Humaiddan Stores updates.</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-2.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:border-b-2 sm:border-primary-500 sm:pb-2">
        <label htmlFor="newsletter-email" className="sr-only">
          Email address
        </label>
        <input
          id="newsletter-email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError("");
          }}
          placeholder="Enter your email address"
          className="h-12 min-w-0 flex-1 border-b-2 border-primary-500 bg-transparent text-sm text-gray-900 placeholder:text-gray-600/80 focus:outline-none sm:h-auto sm:border-b-0 sm:text-base"
        />
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 bg-primary-500 px-6 text-xs font-bold uppercase tracking-[0.15em] text-white transition-colors hover:bg-primary-900 disabled:opacity-60 sm:h-auto sm:bg-transparent sm:px-2 sm:py-2 sm:text-primary-500 sm:hover:bg-transparent sm:hover:text-accent-800 cursor-pointer"
        >
          <span>{submitting ? "Saving..." : "Subscribe"}</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      {error && <p className="text-xs font-medium text-secondary-500">{error}</p>}
    </form>
  );
}
