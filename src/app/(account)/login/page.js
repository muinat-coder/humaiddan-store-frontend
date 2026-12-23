"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

export default function LoginPage() {
  const router = useRouter();
  const setRole = useSessionStore((state) => state.setRole);

  function handleSubmit(event) {
    event.preventDefault();
    setRole("retail");
    toast.success("Signed in as Retail Customer (demo)");
    router.push("/account");
  }

  return (
    <div className="bg-gray-50 py-14 md:py-24">
      <div className="site-container">
        <div className="mx-auto max-w-md rounded-2xl border border-gray-200 bg-white p-7 shadow-sm sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-800">
            Account Access
          </p>
          <h1 className="display-heading mt-1.5 text-3xl text-primary-500">
            SIGN <span className="display-italic text-accent-800">IN.</span>
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            Sign in to view orders, saved items, and wholesale rates.
          </p>

          <FormAlert variant="info" className="mt-5">
            Simulated authentication for Stage 1 UI preview.
          </FormAlert>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <FormField id="login-email" label="Email Address" required>
              <Input
                id="login-email"
                type="email"
                leftIcon={Mail}
                defaultValue="amina.bello@example.ng"
                required
              />
            </FormField>
            <FormField id="login-pass" label="Password" required>
              <PasswordInput
                id="login-pass"
                defaultValue="password123"
                required
              />
            </FormField>
            <Button type="submit" size="lg" shape="rounded" className="press-scale mt-2 w-full">
              Sign In
            </Button>
          </form>

          <div className="mt-6 flex items-center justify-between text-xs text-gray-600">
            <Link
              href="/forgot-password"
              className="underline underline-offset-4 hover:text-primary-500"
            >
              Forgot password?
            </Link>
            <Link
              href="/register"
              className="font-semibold text-primary-500 hover:underline"
            >
              Create account
            </Link>
          </div>

          <div className="mt-7 border-t border-gray-200 pt-5">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-500">
              Quick Demo Login
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <Button
                variant="outline"
                shape="rounded"
                size="sm"
                onClick={() => {
                  setRole("wholesale");
                  router.push("/account/wholesale");
                }}
              >
                Wholesale Demo
              </Button>
              <Button
                variant="outline"
                shape="rounded"
                size="sm"
                onClick={() => {
                  setRole("premium_wholesale");
                  router.push("/account/wholesale");
                }}
              >
                Premium Trade
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
