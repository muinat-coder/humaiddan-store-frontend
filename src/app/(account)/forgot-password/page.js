"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);

  return (
    <div className="site-container py-16 md:py-24">
      <div className="mx-auto max-w-md border border-gray-300 bg-white p-8 shadow-sm sm:p-10">
        <h1 className="display-heading text-3xl text-primary-500">
          RESET <span className="display-italic text-accent-800">PASSWORD.</span>
        </h1>
        {sent ? (
          <p className="mt-5 text-sm leading-relaxed text-gray-600">
            If an account matches that email, a reset link would be sent (simulated Stage 1 screen).
          </p>
        ) : (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setSent(true);
              toast.success("Reset email simulated");
            }}
            className="mt-7 space-y-5"
          >
            <div>
              <Label htmlFor="fp-email">Email Address</Label>
              <Input id="fp-email" type="email" required className="mt-2" />
            </div>
            <Button type="submit" size="lg" className="w-full">Send Reset Link</Button>
          </form>
        )}
        <p className="mt-6 text-center text-xs text-gray-600">
          <Link href="/login" className="font-semibold text-primary-500 underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
