"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CreditCard, Landmark, ShieldCheck, Truck } from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useAdminStore } from "@/store/useAdminStore";
import { catalogService, getUnitPriceForRole } from "@/services";
import { formatNaira } from "@/lib/format";
import { NIGERIAN_STATES } from "@/lib/constants";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { EmptyState } from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

const checkoutSchema = z.object({
  fullName: z.string().min(2, "Enter recipient full name."),
  email: z.string().email("Enter a valid email address."),
  phone: z.string().min(7, "Enter a valid phone number."),
  street: z.string().min(5, "Enter your delivery street address."),
  city: z.string().min(2, "Enter your city."),
  state: z.string().min(2, "Select your state."),
});

export default function CheckoutPage() {
  const router = useRouter();
  const { items, discountCode, clearCart } = useCartStore();
  const { user, role } = useSessionStore();
  const addOrder = useAdminStore((state) => state.addOrder);

  const [deliveryMethod, setDeliveryMethod] = useState("standard");
  const [paymentMethod, setPaymentMethod] = useState("bank_transfer");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: role === "guest" ? "" : user.name,
      email: user.email || "",
      phone: user.phone || "",
      street: "",
      city: "",
      state: "Lagos",
    },
  });

  if (items.length === 0) {
    return (
      <div className="site-container py-14">
        <EmptyState
          title="No items in checkout"
          description="Add products to your shopping bag before checking out."
          actionLabel="Go to Shop"
          actionHref="/shop"
        />
      </div>
    );
  }

  const subtotal = items.reduce(
    (sum, item) => sum + getUnitPriceForRole(item, role) * item.quantity,
    0
  );
  const coupon = discountCode
    ? catalogService.validateCoupon(discountCode, subtotal)
    : { discount: 0 };
  const shippingFee = deliveryMethod === "express" ? 6000 : subtotal >= 75000 ? 0 : 3500;
  const total = Math.max(0, subtotal - (coupon.discount || 0) + shippingFee);

  function onSubmit(values) {
    const orderId = `HMD-2026-${Math.floor(1050 + Math.random() * 8900)}`;
    addOrder({
      id: orderId,
      customerId: "demo-checkout",
      customerName: values.fullName,
      customerType: role === "wholesale" || role === "premium_wholesale" ? "Wholesale" : "Retail",
      date: new Date().toISOString().slice(0, 10),
      status: "Pending",
      paymentStatus: paymentMethod === "pod" ? "Pending" : "Paid",
      paymentMethod:
        paymentMethod === "bank_transfer"
          ? "Bank Transfer (Simulated)"
          : paymentMethod === "card"
            ? "Card (Simulated)"
            : "Pay on Delivery",
      shippingZone: `${values.city}, ${values.state}`,
      subtotal,
      shippingFee,
      discount: coupon.discount || 0,
      total,
      items: items.map((item) => ({
        productId: item.productId,
        sku: item.sku,
        name: item.name,
        variant: `${item.color} / ${item.size}`,
        qty: item.quantity,
        unitPrice: getUnitPriceForRole(item, role),
      })),
    });

    clearCart();
    toast.success("Simulated order placed successfully!");
    router.push(`/checkout/confirmation?order=${orderId}&total=${total}`);
  }

  return (
    <div className="site-container py-10 md:py-14">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/home" },
          { label: "Bag", href: "/cart" },
          { label: "Checkout" },
        ]}
      />
      <h1 className="display-heading mt-5 text-[clamp(2.2rem,4.4vw,3.6rem)] text-primary-500">
        CHECK<span className="display-italic text-accent-800">OUT.</span>
      </h1>
      <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-accent-500/20 px-3.5 py-1 text-[11px] font-semibold text-accent-800">
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>Stage 1 Simulated Checkout (No real payment provider connected)</span>
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-10 grid gap-10 lg:grid-cols-[1.25fr_0.75fr]">
        <div className="space-y-8">
          <section className="border border-gray-300 bg-white p-6 sm:p-8">
            <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
              1. Delivery Details
            </h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" className="mt-2" {...register("fullName")} />
                {errors.fullName && <p className="mt-1 text-xs text-secondary-500">{errors.fullName.message}</p>}
              </div>
              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input id="email" type="email" className="mt-2" {...register("email")} />
                {errors.email && <p className="mt-1 text-xs text-secondary-500">{errors.email.message}</p>}
              </div>
              <div>
                <Label htmlFor="phone">Phone / WhatsApp</Label>
                <Input id="phone" type="tel" className="mt-2" {...register("phone")} />
                {errors.phone && <p className="mt-1 text-xs text-secondary-500">{errors.phone.message}</p>}
              </div>
              <div className="sm:col-span-2">
                <Label htmlFor="street">Street Address</Label>
                <Input id="street" className="mt-2" placeholder="House number, street & landmark" {...register("street")} />
                {errors.street && <p className="mt-1 text-xs text-secondary-500">{errors.street.message}</p>}
              </div>
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" className="mt-2" {...register("city")} />
                {errors.city && <p className="mt-1 text-xs text-secondary-500">{errors.city.message}</p>}
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <select
                  id="state"
                  {...register("state")}
                  className="mt-2 h-11 w-full border border-gray-300 bg-white px-3 text-sm focus:border-primary-500 focus:outline-none"
                >
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <section className="border border-gray-300 bg-white p-6 sm:p-8">
            <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
              2. Delivery Method
            </h2>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                { id: "standard", label: "Standard Delivery", desc: "2 to 5 business days", price: subtotal >= 75000 ? "Free" : formatNaira(3500) },
                { id: "express", label: "Express Dispatch", desc: "Next-day Lagos / priority interstate", price: formatNaira(6000) },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDeliveryMethod(opt.id)}
                  className={`flex items-start justify-between border p-4 text-left transition-colors cursor-pointer ${
                    deliveryMethod === opt.id ? "border-primary-500 bg-gray-100" : "border-gray-300 hover:border-primary-500/40"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Truck className="mt-0.5 h-4 w-4 text-primary-500" />
                    <div>
                      <p className="text-sm font-bold text-gray-900">{opt.label}</p>
                      <p className="text-xs text-gray-600">{opt.desc}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-primary-500 tabular-nums">{opt.price}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="border border-gray-300 bg-white p-6 sm:p-8">
            <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
              3. Payment Method (Simulated)
            </h2>
            <div className="mt-5 grid gap-3">
              {[
                { id: "bank_transfer", icon: Landmark, label: "Bank Transfer (Simulated)", desc: "Transfer to placeholder business account details." },
                { id: "card", icon: CreditCard, label: "Debit Card (Simulated)", desc: "Future Paystack integration placeholder." },
                { id: "pod", icon: Truck, label: "Pay on Delivery", desc: "Available within Lagos for selected orders." },
              ].map(({ id, icon: Icon, label, desc }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPaymentMethod(id)}
                  className={`flex items-center gap-4 border p-4 text-left transition-colors cursor-pointer ${
                    paymentMethod === id ? "border-primary-500 bg-gray-100" : "border-gray-300 hover:border-primary-500/40"
                  }`}
                >
                  <Icon className="h-5 w-5 text-primary-500" />
                  <div>
                    <p className="text-sm font-bold text-gray-900">{label}</p>
                    <p className="text-xs text-gray-600">{desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>

        <aside className="h-fit border border-gray-300 bg-gray-100 p-7 lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
            Order Review
          </h2>
          <ul className="mt-5 divide-y divide-gray-300 text-sm">
            {items.map((item) => (
              <li key={item.key} className="flex justify-between gap-3 py-3">
                <span className="text-gray-900">
                  {item.quantity} × {item.name}
                  <span className="block text-xs text-gray-600">{item.color} · {item.size}</span>
                </span>
                <span className="font-semibold text-primary-500 tabular-nums">
                  {formatNaira(getUnitPriceForRole(item, role) * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2.5 border-t border-gray-300 pt-4 text-sm tabular-nums">
            <div className="flex justify-between"><dt className="text-gray-600">Subtotal</dt><dd>{formatNaira(subtotal)}</dd></div>
            {coupon.discount > 0 && (
              <div className="flex justify-between text-success-700"><dt>Discount</dt><dd>-{formatNaira(coupon.discount)}</dd></div>
            )}
            <div className="flex justify-between"><dt className="text-gray-600">Delivery</dt><dd>{shippingFee === 0 ? "Free" : formatNaira(shippingFee)}</dd></div>
            <div className="flex justify-between border-t border-gray-300 pt-3 text-base font-bold text-primary-500">
              <dt>Total</dt>
              <dd className="font-display text-xl font-extrabold">{formatNaira(total)}</dd>
            </div>
          </dl>

          <Button type="submit" size="lg" disabled={isSubmitting} className="mt-7 w-full">
            Place Simulated Order
          </Button>
          <p className="mt-3 text-center text-[11px] text-gray-600">
            Demo order appears immediately inside <Link href="/admin/orders" className="underline">Admin Orders</Link>.
          </p>
        </aside>
      </form>
    </div>
  );
}
