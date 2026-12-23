"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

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
    <div className="site-container py-16 md:py-24">
      <div className="mx-auto max-w-md border border-gray-300 bg-white p-8 shadow-sm sm:p-10">
        <h1 className="display-heading text-3xl text-primary-500">
          SIGN <span className="display-italic text-accent-800">IN.</span>
        </h1>
        <p className="mt-2 text-sm text-gray-600">Simulated authentication for Stage 1 preview.</p>

        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div>
            <Label htmlFor="login-email">Email</Label>
            <Input id="login-email" type="email" defaultValue="amina.bello@example.ng" required className="mt-2" />
          </div>
          <div>
            <Label htmlFor="login-pass">Password</Label>
            <Input id="login-pass" type="password" defaultValue="password123" required className="mt-2" />
          </div>
          <Button type="submit" size="lg" className="w-full">Sign In</Button>
        </form>

        <div className="mt-6 flex items-center justify-between text-xs text-gray-600">
          <Link href="/forgot-password" className="hover:text-primary-500 underline underline-offset-4">Forgot password?</Link>
          <Link href="/register" className="font-semibold text-primary-500 hover:underline">Create account</Link>
        </div>

        <div className="mt-7 border-t border-gray-300 pt-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-600">Quick Demo Login</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => { setRole("wholesale"); router.push("/account/wholesale"); }}>
              Wholesale Demo
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setRole("premium_wholesale"); router.push("/account/wholesale"); }}>
              Premium Trade
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
