"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  BadgeCheck,
  Check,
  Landmark,
  Lock,
  Mail,
  MapPin,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useCartStore } from "@/store/useCartStore";
import { useSessionStore } from "@/store/useSessionStore";
import { useAdminStore } from "@/store/useAdminStore";
import { getUnitPriceForRole } from "@/services";
import { getBagTotals } from "@/lib/bag-pricing";
import { formatNaira } from "@/lib/format";
import { NIGERIAN_STATES, STORE_INFO } from "@/lib/constants";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { CopyButton } from "@/components/shared/CopyButton";
import { EmptyState } from "@/components/shared/EmptyState";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { PurchaseSummary } from "@/components/storefront/PurchaseSummary";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/date-picker";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";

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

  const [deliveryDate, setDeliveryDate] = useState(null);

  const {
    register,
    control,
    watch,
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

  const watched = watch();

  if (items.length === 0) {
    return (
      <div className="bg-gray-50">
        <div className="site-container py-14">
          <div className="rounded-xl border border-gray-300 bg-white">
            <EmptyState
              title="No items in checkout"
              description="Add products to your shopping bag before checking out."
              actionLabel="Go to Shop"
              actionHref="/shop"
            />
          </div>
        </div>
      </div>
    );
  }

  const { itemCount, subtotal, discount } = getBagTotals(
    items,
    role,
    discountCode,
    "standard",
  );
  const goodsTotal = Math.max(0, subtotal - discount);

  const itemLines = items
    .map(
      (item, index) =>
        `${index + 1}. ${item.name} (${item.color} / ${item.size}) x${item.quantity} - ${formatNaira(
          getUnitPriceForRole(item, role) * item.quantity,
        )}`,
    )
    .join("\n");

  const customerSummary = [
    watched.fullName ? `Name: ${watched.fullName}` : null,
    watched.phone ? `Phone: ${watched.phone}` : null,
    watched.street || watched.city || watched.state
      ? `Address: ${[watched.street, watched.city, watched.state]
          .filter(Boolean)
          .join(", ")}`
      : null,
  ]
    .filter(Boolean)
    .join("\n");

  const whatsappMessage = [
    "Hello Humaiddan Stores, I'd like to confirm my order and share my payment receipt:",
    "",
    "ITEMS:",
    itemLines,
    "",
    discount > 0 ? `Subtotal: ${formatNaira(subtotal)}` : null,
    discount > 0 ? `Discount: -${formatNaira(discount)}` : null,
    `Total (excl. delivery): ${formatNaira(goodsTotal)}`,
    customerSummary ? `\n${customerSummary}` : null,
    "",
    `Paid to: ${STORE_INFO.bankAccount.bankName} / ${STORE_INFO.bankAccount.accountNumber} (${STORE_INFO.bankAccount.accountName})`,
    "Please confirm receipt and share the delivery fee. Thank you!",
  ]
    .filter((line) => line !== null)
    .join("\n");

  const whatsappHref = `${STORE_INFO.whatsapp}?text=${encodeURIComponent(
    whatsappMessage,
  )}`;

  function onSubmit(values) {
    const orderId = `HMD-2026-${Math.floor(1050 + Math.random() * 8900)}`;
    addOrder({
      id: orderId,
      customerId: "demo-checkout",
      customerName: values.fullName,
      customerType:
        role === "wholesale" || role === "premium_wholesale"
          ? "Wholesale"
          : "Retail",
      date: new Date().toISOString().slice(0, 10),
      status: "Pending",
      paymentStatus: "Pending",
      paymentMethod: "Bank Transfer (MoniePoint)",
      shippingZone: `${values.city}, ${values.state}`,
      subtotal,
      shippingFee: 0,
      discount,
      total: goodsTotal,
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
    toast.success("Simulated order saved! You can share receipt on WhatsApp.");
    router.push(`/checkout/confirmation?order=${orderId}&total=${goodsTotal}`);
  }

  return (
    <div className="bg-gray-50 pb-24 lg:pb-0">
      <div className="site-container py-8 md:py-14">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/home" },
            { label: "Bag", href: "/cart" },
            { label: "Checkout" },
          ]}
        />

        <div className="mt-4 flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h1 className="display-heading text-[clamp(2.1rem,4.4vw,3.6rem)] text-primary-500">
              CHECK<span className="display-italic text-accent-800">OUT.</span>
            </h1>
            <p className="mt-2 inline-flex items-center gap-2 rounded-full border border-accent-300 bg-accent-50 px-3.5 py-1 text-[11px] font-semibold text-accent-800">
              <ShieldCheck className="size-3.5 shrink-0" />
              <span>
                Transfer to our official MoniePoint account, then share receipt on WhatsApp.
              </span>
            </p>
          </div>

          <ol className="flex items-center gap-2 text-xs font-semibold text-gray-600">
            <li className="inline-flex items-center gap-1.5 text-primary-500">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary-500 text-[10px] font-bold text-white">
                <Check className="size-3" strokeWidth={2.5} />
              </span>
              <span>Bag</span>
            </li>
            <li aria-hidden="true" className="h-px w-4 bg-gray-300" />
            <li className="inline-flex items-center gap-1.5 text-primary-500">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary-500 text-[10px] font-bold text-white">
                2
              </span>
              <span>Pay &amp; Share</span>
            </li>
            <li aria-hidden="true" className="h-px w-4 bg-gray-300" />
            <li className="inline-flex items-center gap-1.5">
              <span className="flex size-5 items-center justify-center rounded-full border border-gray-300 bg-white text-[10px] font-bold text-gray-500">
                3
              </span>
              <span>Confirmed</span>
            </li>
          </ol>
        </div>

        <form
          id="checkout-form"
          onSubmit={handleSubmit(onSubmit)}
          className="mt-8 grid gap-8 lg:grid-cols-[1.28fr_0.72fr]"
        >
          <div className="space-y-6">
            {/* 1. Contact & Delivery Details */}
            <section className="rounded-xl border border-gray-300 bg-white p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-500 text-xs font-bold text-white">
                  1
                </span>
                <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
                  Contact &amp; Delivery Details
                </h2>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <FormField
                    id="fullName"
                    label="Full Name"
                    required
                    error={errors.fullName?.message}
                  >
                    <Input
                      id="fullName"
                      leftIcon={User}
                      placeholder="e.g. Amina Bello"
                      error={Boolean(errors.fullName)}
                      {...register("fullName")}
                    />
                  </FormField>
                </div>

                <FormField
                  id="phone"
                  label="Phone / WhatsApp"
                  required
                  error={errors.phone?.message}
                >
                  <PhoneInput
                    id="phone"
                    placeholder="906 465 7602"
                    error={Boolean(errors.phone)}
                    {...register("phone")}
                  />
                </FormField>

                <FormField
                  id="email"
                  label="Email Address"
                  required
                  error={errors.email?.message}
                >
                  <Input
                    id="email"
                    type="email"
                    leftIcon={Mail}
                    placeholder="you@example.com"
                    error={Boolean(errors.email)}
                    {...register("email")}
                  />
                </FormField>

                <div className="sm:col-span-2">
                  <FormField
                    id="street"
                    label="Street Address"
                    hint="Include landmark"
                    required
                    error={errors.street?.message}
                  >
                    <Input
                      id="street"
                      leftIcon={MapPin}
                      placeholder="House number, street name, and nearest landmark"
                      error={Boolean(errors.street)}
                      {...register("street")}
                    />
                  </FormField>
                </div>

                <FormField
                  id="city"
                  label="City / Area"
                  required
                  error={errors.city?.message}
                >
                  <Input
                    id="city"
                    placeholder="e.g. Abulegba"
                    error={Boolean(errors.city)}
                    {...register("city")}
                  />
                </FormField>

                <FormField
                  id="state"
                  label="State"
                  required
                  error={errors.state?.message}
                >
                  <Controller
                    name="state"
                    control={control}
                    render={({ field }) => (
                      <Select
                        id="state"
                        value={field.value}
                        onValueChange={field.onChange}
                        options={NIGERIAN_STATES}
                        error={Boolean(errors.state)}
                      />
                    )}
                  />
                </FormField>

                <div className="sm:col-span-2">
                  <FormField
                    id="deliveryDate"
                    label="Preferred Delivery Date"
                    hint="Optional"
                  >
                    <DatePicker
                      id="deliveryDate"
                      value={deliveryDate}
                      onChange={setDeliveryDate}
                      minDate={new Date()}
                      placeholder="Choose a preferred delivery date"
                    />
                  </FormField>
                </div>
              </div>
            </section>

            {/* 2. Payment Method: Official Humaiddan Stores Bank Account */}
            <section className="rounded-xl border border-gray-300 bg-white p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-500 text-xs font-bold text-white">
                    2
                  </span>
                  <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
                    Payment Method
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2.5 py-1 text-[11px] font-bold text-success-700">
                  <BadgeCheck className="size-3.5" strokeWidth={2} />
                  <span>Official Bank Account</span>
                </span>
              </div>

              <p className="mt-3 text-sm text-gray-600">
                Make a bank transfer for your order total using the official
                Humaiddan Stores account below. Delivery fee will be confirmed
                with our team on WhatsApp.
              </p>

              <div className="mt-5 overflow-hidden rounded-2xl border border-primary-800 border-t-2 border-t-accent-500 bg-primary-900 p-5 text-white sm:p-6">
                <div className="flex items-center justify-between gap-3 border-b border-white/12 pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-lg bg-accent-500/15 text-accent-200">
                      <Landmark className="size-[18px]" strokeWidth={1.75} />
                    </span>
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-accent-300">
                        Bank Transfer
                      </p>
                      <p className="font-display text-base font-bold text-white">
                        {STORE_INFO.bankAccount.bankName}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full border border-success-400/35 bg-success-500/15 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-success-200">
                    Verified
                  </span>
                </div>

                <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium text-white/70">
                      Account name
                    </dt>
                    <dd className="mt-1 font-display text-lg font-bold text-white">
                      {STORE_INFO.bankAccount.accountName}
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs font-medium text-white/70">
                      Account number
                    </dt>
                    <dd className="mt-1 flex items-center justify-between gap-3">
                      <span className="font-display text-2xl font-extrabold tracking-[0.02em] text-white tabular-nums">
                        {STORE_INFO.bankAccount.accountNumber}
                      </span>
                      <CopyButton
                        value={STORE_INFO.bankAccount.accountNumber}
                        label="Copy"
                        className="min-h-9 shrink-0"
                      />
                    </dd>
                  </div>
                </dl>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/12 bg-primary-950/45 px-4 py-3">
                  <div>
                    <p className="text-[11px] font-medium text-white/70">
                      Amount to transfer (excl. delivery)
                    </p>
                    <p className="font-display text-xl font-extrabold text-accent-200 tabular-nums">
                      {formatNaira(goodsTotal)}
                    </p>
                  </div>
                  <CopyButton
                    value={String(goodsTotal)}
                    label="Copy Amount"
                    className="min-h-9 shrink-0"
                  />
                </div>

                <p className="mt-4 text-xs leading-relaxed text-white/72">
                  Please verify the account name displays{" "}
                  <strong className="font-semibold text-white">
                    {STORE_INFO.bankAccount.accountName}
                  </strong>{" "}
                  before completing your transfer.
                </p>
              </div>
            </section>

            {/* 3. Share on WhatsApp with the Team */}
            <section className="rounded-xl border border-gray-300 bg-white p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-whatsapp text-xs font-bold text-white">
                  3
                </span>
                <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
                  Share on WhatsApp with Our Team
                </h2>
              </div>

              <p className="mt-3 text-sm text-gray-600">
                After making your transfer, send your order summary and payment
                receipt to our team on WhatsApp so we can confirm payment and
                arrange delivery.
              </p>

              <div className="mt-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.12em] text-gray-500">
                  Pre-filled Message Preview
                </p>
                <pre className="mt-2 whitespace-pre-wrap break-words font-sans text-xs leading-relaxed text-gray-800">
                  {whatsappMessage}
                </pre>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noreferrer"
                  className="press-scale inline-flex min-h-12 flex-1 items-center justify-center gap-2.5 rounded-lg bg-whatsapp px-6 text-xs font-bold uppercase tracking-[0.12em] text-white shadow-sm transition-opacity hover:opacity-95 sm:flex-initial"
                >
                  <WhatsAppIcon className="size-[18px]" />
                  <span>Share Order on WhatsApp</span>
                </a>
                <CopyButton
                  value={whatsappMessage}
                  label="Copy Summary"
                  variant="light"
                  className="min-h-12"
                />
              </div>

              <p className="mt-3 text-xs text-gray-600">
                WhatsApp desk:{" "}
                <strong className="font-semibold text-primary-500 tabular-nums">
                  {STORE_INFO.phone}
                </strong>{" "}
                · {STORE_INFO.hours}
              </p>
            </section>
          </div>

          {/* Sticky Order Review */}
          <aside className="h-fit rounded-xl border border-gray-300 bg-white p-5 sm:p-7 lg:sticky lg:top-24">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold uppercase text-primary-500">
                Order Review
              </h2>
              <Link
                href="/cart"
                className="text-xs font-semibold text-primary-500 underline underline-offset-4 hover:text-accent-800"
              >
                Edit ({itemCount})
              </Link>
            </div>

            <ul className="mt-5 divide-y divide-gray-200 text-sm">
              {items.map((item) => (
                <li key={item.key} className="flex items-center gap-3 py-3">
                  <div className="relative aspect-[4/5] w-14 shrink-0 overflow-hidden rounded-md bg-gray-200">
                    <Image
                      src={item.image}
                      alt={item.name}
                      fill
                      sizes="56px"
                      className="object-cover object-[50%_18%]"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-1 font-semibold text-gray-900">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-gray-600">
                      Qty {item.quantity} · {item.color} · {item.size}
                    </p>
                  </div>
                  <span className="shrink-0 font-semibold text-primary-500 tabular-nums">
                    {formatNaira(getUnitPriceForRole(item, role) * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <PurchaseSummary
              subtotal={subtotal}
              discount={discount}
              total={goodsTotal}
              showShipping={false}
              className="mt-4 border-t border-gray-200 pt-4"
            />
            <p className="mt-2.5 text-[11px] text-gray-600">
              Delivery fee is confirmed on WhatsApp after you share your order.
            </p>

            <Button
              type="submit"
              size="lg"
              shape="rounded"
              disabled={isSubmitting}
              className="mt-6 w-full"
            >
              <Lock className="size-3.5" />
              <span>Place Order · {formatNaira(goodsTotal)}</span>
            </Button>
            <p className="mt-3 text-center text-[11px] text-gray-600">
              Demo order appears in{" "}
              <Link href="/admin/orders" className="font-semibold underline">
                Admin Orders
              </Link>
              .
            </p>
          </aside>
        </form>
      </div>

      {/* Mobile Sticky Place Order Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-gray-300 bg-white/95 px-5 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md lg:hidden">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-gray-600">
              Total (excl. delivery)
            </p>
            <p className="font-display text-lg font-extrabold text-primary-500 tabular-nums">
              {formatNaira(goodsTotal)}
            </p>
          </div>
          <Button
            type="submit"
            form="checkout-form"
            size="lg"
            shape="rounded"
            disabled={isSubmitting}
            className="h-11 px-6"
          >
            Place Order
          </Button>
        </div>
      </div>
    </div>
  );
}
