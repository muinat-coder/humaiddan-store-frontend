"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSessionStore } from "@/store/useSessionStore";
import { CUSTOMER_ROLES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const ACCOUNT_NAV = [
  { href: "/account", label: "Overview" },
  { href: "/account/profile", label: "Profile" },
  { href: "/account/addresses", label: "Address Book" },
  { href: "/account/orders", label: "Order History" },
  { href: "/account/wishlist", label: "Wishlist" },
  { href: "/account/wholesale", label: "Wholesale Portal" },
  { href: "/account/settings", label: "Settings" },
];

export default function AccountLayout({ children }) {
  const pathname = usePathname();
  const role = useSessionStore((state) => state.role);
  const setRole = useSessionStore((state) => state.setRole);
  const user = useSessionStore((state) => state.user);

  return (
    <div className="site-container py-10 md:py-14">
      <div className="mb-8 flex flex-col justify-between gap-4 border border-accent-500/40 bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-accent-800">
            Demo Account Role Switcher
          </p>
          <p className="mt-0.5 text-sm font-semibold text-primary-500">
            Viewing as: {user.name || "Guest Visitor"}
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CUSTOMER_ROLES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setRole(item.id)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.1em] transition-colors cursor-pointer",
                role === item.id
                  ? "border-primary-500 bg-primary-500 text-white"
                  : "border-gray-300 bg-gray-100 text-primary-500 hover:border-primary-500"
              )}
            >
              {item.shortLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside className="border border-gray-300 bg-white p-4 h-fit">
          <nav className="flex flex-wrap gap-1 lg:flex-col">
            {ACCOUNT_NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "px-3.5 py-2.5 text-xs font-bold uppercase tracking-[0.1em] transition-colors",
                    active
                      ? "bg-primary-500 text-white"
                      : "text-primary-500 hover:bg-gray-100"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
