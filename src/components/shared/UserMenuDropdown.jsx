"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Heart,
  LayoutDashboard,
  LogIn,
  LogOut,
  Package,
  Settings,
  User,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { AccountAvatar } from "@/components/shared/ProfileSettingsPanels";
import { useSessionStore } from "@/store/useSessionStore";
import { CUSTOMER_ROLES } from "@/lib/constants";
import { cn } from "@/lib/utils";

export function UserMenuDropdown({ className }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const menuRef = useRef(null);

  const role = useSessionStore((state) => state.role);
  const user = useSessionStore((state) => state.user);
  const logout = useSessionStore((state) => state.logout);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isSignedIn = mounted && role !== "guest" && Boolean(user?.email || user?.name);
  const roleLabel =
    role === "admin"
      ? "Admin"
      : role === "staff"
        ? "Staff"
        : CUSTOMER_ROLES.find((r) => r.id === role)?.shortLabel || "Buyer";

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function onKeyDown(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  async function handleLogout() {
    setOpen(false);
    await logout();
    toast.success("Signed out");
    router.replace("/login");
  }

  return (
    <div ref={menuRef} className={cn("relative hidden sm:flex", className)}>
      <button
        type="button"
        aria-label={isSignedIn ? `Account menu (${user?.name || roleLabel})` : "Account menu"}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-10 w-10 cursor-pointer items-center justify-center overflow-hidden rounded-full transition-colors lg:h-9 lg:w-9 xl:h-10 xl:w-10",
          isSignedIn
            ? "bg-primary-500 text-[11px] font-bold text-white hover:opacity-90"
            : "text-primary-500 hover:bg-gray-200"
        )}
      >
        {isSignedIn ? (
          <AccountAvatar
            user={user}
            role={role}
            size="sm"
            className="size-full"
          />
        ) : (
          <User className="h-[19px] w-[19px]" strokeWidth={1.8} />
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-gray-200 bg-white p-1.5 shadow-xl shadow-primary-950/12"
        >
          {isSignedIn ? (
            <>
              <div className="border-b border-gray-100 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-primary-950">
                    {user?.name || "Member"}
                  </p>
                  <span className="shrink-0 rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-primary-600">
                    {roleLabel}
                  </span>
                </div>
                {user?.email && (
                  <p className="mt-0.5 truncate text-xs text-gray-500">{user.email}</p>
                )}
              </div>

              <div className="py-1">
                {role === "admin" || role === "staff" ? (
                  <Link
                    href="/admin"
                    onClick={() => setOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-primary-950 transition-colors hover:bg-primary-50"
                  >
                    <LayoutDashboard className="size-4 text-primary-500" aria-hidden="true" />
                    <span>
                      {role === "staff" ? "Staff Dashboard" : "Admin Dashboard"}
                    </span>
                  </Link>
                ) : (
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-primary-950 transition-colors hover:bg-primary-50"
                  >
                    <LayoutDashboard className="size-4 text-primary-500" aria-hidden="true" />
                    <span>My Dashboard</span>
                  </Link>
                )}
                {["wholesale", "premium_wholesale"].includes(role) && (
                  <Link
                    href="/dashboard/quick-order"
                    onClick={() => setOpen(false)}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-[#0D1A3D] transition-colors hover:bg-[#EEF1F7]"
                  >
                    <Package className="size-4 text-[#9A7A2E]" aria-hidden="true" />
                    <span>Quick Order Sheet</span>
                  </Link>
                )}
                <Link
                  href={role === "admin" || role === "staff" ? "/admin/settings" : "/dashboard/profile"}
                  onClick={() => setOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                >
                  <Settings className="size-4 text-gray-500" aria-hidden="true" />
                  <span>Profile &amp; Settings</span>
                </Link>
                <Link
                  href="/shop"
                  onClick={() => setOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                >
                  <Package className="size-4 text-gray-500" aria-hidden="true" />
                  <span>Browse Products</span>
                </Link>
                <Link
                  href="/wishlist"
                  onClick={() => setOpen(false)}
                  role="menuitem"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-gray-700 transition-colors hover:bg-gray-100"
                >
                  <Heart className="size-4 text-gray-500" aria-hidden="true" />
                  <span>Wishlist</span>
                </Link>
              </div>

              <div className="border-t border-gray-100 pt-1">
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleLogout}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-secondary-600 transition-colors hover:bg-secondary-50"
                >
                  <LogOut className="size-4" aria-hidden="true" />
                  <span>Sign out</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-1 p-1">
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                role="menuitem"
                className="flex items-center gap-2.5 rounded-xl bg-primary-500 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-primary-700"
              >
                <LogIn className="size-4" aria-hidden="true" />
                <span>Sign in</span>
              </Link>
              <Link
                href="/register"
                onClick={() => setOpen(false)}
                role="menuitem"
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-100"
              >
                <UserPlus className="size-4 text-gray-500" aria-hidden="true" />
                <span>Create account</span>
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
