"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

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
    <div className="site-container py-16 md:py-24">
      <div className="mx-auto max-w-md border border-gray-300 bg-white p-8 shadow-sm sm:p-10">
        <h1 className="display-heading text-3xl text-primary-500">
          CREATE <span className="display-italic text-accent-800">ACCOUNT.</span>
        </h1>
        <p className="mt-2 text-sm text-gray-600">Shop faster, save addresses, and track orders.</p>
        <form onSubmit={handleSubmit} className="mt-7 space-y-5">
          <div><Label htmlFor="r-name">Full Name</Label><Input id="r-name" required className="mt-2" /></div>
          <div><Label htmlFor="r-email">Email</Label><Input id="r-email" type="email" required className="mt-2" /></div>
          <div><Label htmlFor="r-pass">Password</Label><Input id="r-pass" type="password" required className="mt-2" /></div>
          <Button type="submit" size="lg" className="w-full">Register (Simulated)</Button>
        </form>
        <p className="mt-6 text-center text-xs text-gray-600">
          Already registered? <Link href="/login" className="font-semibold text-primary-500 underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
