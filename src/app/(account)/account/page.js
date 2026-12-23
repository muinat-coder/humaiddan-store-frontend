"use client";

import Link from "next/link";
import { useSessionStore } from "@/store/useSessionStore";
import { useAdminStore } from "@/store/useAdminStore";
import { useWishlistStore } from "@/store/useWishlistStore";
import { CUSTOMER_ROLES } from "@/lib/constants";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function AccountOverviewPage() {
  const { role, user } = useSessionStore();
  const orders = useAdminStore((state) => state.orders);
  const wishlistIds = useWishlistStore((state) => state.productIds);
  const roleMeta = CUSTOMER_ROLES.find((r) => r.id === role) || CUSTOMER_ROLES[0];

  return (
    <div className="space-y-6">
      <div className="border border-gray-300 bg-white p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge variant={roleMeta.canOrderWholesale ? "accent" : "default"}>
              {roleMeta.label}
            </Badge>
            <h1 className="mt-3 font-display text-2xl font-extrabold text-primary-500">
              Welcome, {user.name || "Guest Visitor"}
            </h1>
            <p className="mt-1.5 text-sm text-gray-600">{roleMeta.description}</p>
          </div>
          {roleMeta.canOrderWholesale ? (
            <Button asChild><Link href="/account/wholesale">Open Bulk Ordering</Link></Button>
          ) : (
            <Button asChild variant="outline"><Link href="/wholesale/apply">Apply for Wholesale</Link></Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="border border-gray-300 bg-white p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-600">Sample Orders</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-primary-500 tabular-nums">{orders.length}</p>
        </div>
        <div className="border border-gray-300 bg-white p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-600">Saved Items</p>
          <p className="mt-2 font-display text-3xl font-extrabold text-primary-500 tabular-nums">{wishlistIds.length}</p>
        </div>
        <div className="border border-gray-300 bg-white p-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-gray-600">Pricing Group</p>
          <p className="mt-2 font-display text-lg font-extrabold text-primary-500">{roleMeta.shortLabel}</p>
        </div>
      </div>
    </div>
  );
}
