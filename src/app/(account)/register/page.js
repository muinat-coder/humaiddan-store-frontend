"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, User } from "lucide-react";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

export default function RegisterPage() {
  const router = useRouter();
  const setRole = useSessionStore((state) => state.setRole);

  function handleSubmit(event) {
    event.preventDefault();
    setRole("retail");
    toast.success("Account created (simulated)");
    router.push("/account");
  }

  return (
    <div className="bg-gray-50 py-14 md:py-24">
      <div className="site-container">
        <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-7 shadow-sm sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-800">
            New Account
          </p>
          <h1 className="display-heading mt-1.5 text-3xl text-primary-500">
            CREATE <span className="display-italic text-accent-800">ACCOUNT.</span>
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Shop faster, save delivery addresses, and track your orders.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <FormField id="r-name" label="Full Name" required>
              <Input
                id="r-name"
                required
                leftIcon={User}
                placeholder="e.g. Amina Bello"
              />
            </FormField>
            <FormField id="r-email" label="Email Address" required>
              <Input
                id="r-email"
                type="email"
                required
                leftIcon={Mail}
                placeholder="you@example.com"
              />
            </FormField>
            <FormField
              id="r-pass"
              label="Password"
              hint="Minimum 8 characters"
              required
            >
              <PasswordInput
                id="r-pass"
                required
                placeholder="Create a strong password"
              />
            </FormField>
            <Button type="submit" size="lg" shape="rounded" className="press-scale mt-2 w-full">
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-gray-600">
            Already registered?{" "}
            <Link href="/login" className="font-semibold text-primary-500 underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
