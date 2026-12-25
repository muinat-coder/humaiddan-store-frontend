"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Clock,
  Mail,
  MapPin,
  ShieldCheck,
  Truck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { NIGERIAN_STATES } from "@/lib/constants";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { FormSuccessState } from "@/components/ui/form-success-state";
import { Input, Textarea } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";

const schema = z.object({
  applicantName: z.string().min(2, "Enter your full name."),
  businessName: z.string().min(2, "Enter your store or business name."),
  email: z.string().email("Enter a valid email address."),
  phone: z.string().min(7, "Enter a valid phone or WhatsApp number."),
  city: z.string().min(2, "Enter your city."),
  state: z.string().min(2, "Select your state."),
  businessType: z.string().min(2, "Select a distribution channel."),
  monthlyVolume: z.string().min(2, "Select expected monthly volume."),
  notes: z.string().optional(),
});

const DISTRIBUTOR_PERKS = [
  {
    icon: BadgeCheck,
    title: "Extra Distributor Discounts",
    desc: "Unlock volume pricing below our standard wholesale rates.",
  },
  {
    icon: ShieldCheck,
    title: "Priority Stock Allocation",
    desc: "First access to high-demand arrivals before public restocks.",
  },
  {
    icon: Truck,
    title: "Dedicated Lagos Dispatch",
    desc: "Fast Tue & Fri park waybills across all 36 states and FCT.",
  },
];

export default function DistributorApplyPage() {
  const addWholesaleApplication = useAdminStore(
    (state) => state.addWholesaleApplication
  );
  const role = useSessionStore((state) => state.role);
  const user = useSessionStore((state) => state.user);
  const setRole = useSessionStore((state) => state.setRole);
  const getValidAccessToken = useSessionStore(
    (state) => state.getValidAccessToken
  );

  const isSignedIn = role !== "guest";
  const isRetailUser = role === "retail";
  const isApplicant = role === "wholesale_applicant";
  const isDistributor = role === "wholesale" || role === "premium_wholesale";

  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [agreed, setAgreed] = useState(true);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      applicantName: "",
      businessName: "",
      email: "",
      phone: "",
      city: "",
      state: "Lagos",
      businessType: "Regional Distributor",
      monthlyVolume: "₦500,000 - ₦1,500,000",
    },
  });

  // Pre-fill signed-in user details automatically
  useEffect(() => {
    if (!isSignedIn || !user) return;
    if (user.name && user.name !== "Guest Visitor") {
      setValue("applicantName", user.name);
    }
    if (user.email) {
      setValue("email", user.email);
    }
    if (user.phone) {
      setValue("phone", user.phone);
    }
    if (user.businessName) {
      setValue("businessName", user.businessName);
    }
  }, [isSignedIn, user, setValue]);

  async function onSubmit(values) {
    setErrorMessage("");
    if (!agreed) {
      setErrorMessage(
        "Please confirm your distributor details before submitting."
      );
      return;
    }

    if (!isApiConfigured()) {
      addWholesaleApplication({
        ...values,
        requestedCategories: ["Kids' Wear", "Women's Wear", "Men's Wear"],
      });
      setSubmitted(true);
      toast.success(
        isRetailUser
          ? "Distributor upgrade request submitted"
          : "Distributor application submitted"
      );
      return;
    }

    setSubmitting(true);
    try {
      const token = isSignedIn
        ? await getValidAccessToken().catch(() => null)
        : null;
      await commerceApi.submitWholesaleApplication(
        {
          businessName: values.businessName,
          contactName: values.applicantName || "",
          email: values.email,
          phone: values.phone,
          state: values.state,
          city: values.city || "",
          channel: values.businessType || "",
          categories: ["Kids' Wear", "Women's Wear", "Men's Wear"],
          monthlyBudget: values.monthlyVolume || "",
          notes: values.notes || "",
        },
        token || undefined
      );
      if (isRetailUser) {
        setRole("wholesale_applicant");
      }
      setSubmitted(true);
      toast.success(
        isRetailUser
          ? "Upgrade request submitted! We'll review it shortly."
          : "Application submitted! We'll review it shortly."
      );
    } catch (err) {
      setErrorMessage(err.message || "Could not submit application right now.");
    } finally {
      setSubmitting(false);
    }
  }

  const heroEyebrow = isDistributor
    ? "Distributor Account Active"
    : isApplicant
      ? "Application In Review"
      : isRetailUser
        ? "Account Upgrade"
        : "Trade & Distribution";

  const heroTitle = isDistributor
    ? "DISTRIBUTOR ACCESS."
    : isApplicant
      ? "APPLICATION STATUS."
      : isRetailUser
        ? "UPGRADE TO DISTRIBUTOR."
        : "REGISTER AS A DISTRIBUTOR.";

  const heroDescription = isDistributor
    ? "Your account is already approved for distributor pricing. Manage bulk orders, receipts, and priority stock from your dashboard."
    : isApplicant
      ? "We received your distributor upgrade request and our team is reviewing it. Track progress anytime from your dashboard."
      : isRetailUser
        ? "You already buy at wholesale rates on Humaiddan Stores. Submit your business and distribution details below to upgrade for extra volume discounts."
        : "All Humaiddan Stores products already ship at wholesale rates. Register as a distributor to unlock extra volume discounts and priority supply.";

  const breadcrumbs = isSignedIn
    ? [
        { label: "Home", href: "/home" },
        { label: "Dashboard", href: "/dashboard" },
        { label: isRetailUser ? "Upgrade to Distributor" : "Distributor Access" },
      ]
    : [
        { label: "Home", href: "/home" },
        { label: "Register as a Distributor" },
      ];

  return (
    <div className="bg-[#FAF9F7]">
      <PageHeroBanner
        eyebrow={heroEyebrow}
        title={heroTitle}
        description={heroDescription}
        breadcrumbs={breadcrumbs}
      />

      <div className="site-container py-10 md:py-16">
        <div className="mx-auto max-w-3xl">
          {/* Distributor Benefits Strip */}
          <div className="mb-8 grid gap-4 sm:grid-cols-3">
            {DISTRIBUTOR_PERKS.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)]"
              >
                <span className="inline-flex size-9 items-center justify-center rounded-xl bg-[#EEF1F7] text-[#0D1A3D]">
                  <Icon className="size-4.5" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <h2 className="mt-3 font-display text-sm font-semibold text-[#0D1A3D]">
                  {title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-gray-500">
                  {desc}
                </p>
              </div>
            ))}
          </div>

          {/* Already Approved or Pending Banner */}
          {(isDistributor || isApplicant) && !submitted && (
            <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-[#C9A24B]/40 bg-[#FBF6E8] p-5 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-[#EAD08B]">
                  {isDistributor ? (
                    <BadgeCheck className="size-4.5" aria-hidden="true" />
                  ) : (
                    <Clock className="size-4.5" aria-hidden="true" />
                  )}
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-[#0D1A3D]">
                    {isDistributor
                      ? "Your distributor tier is already active"
                      : "Your distributor upgrade is under review"}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-600">
                    {isDistributor
                      ? "Visit your distributor dashboard to view pricing, quick order sheets, and invoices."
                      : "Our team typically responds within 1 to 2 business days."}
                  </p>
                </div>
              </div>
              <Button
                asChild
                size="sm"
                shape="rounded"
                className="shrink-0 bg-[#0D1A3D] text-white hover:bg-primary-900"
              >
                <Link href="/dashboard?tab=application">
                  <span>Open Dashboard</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </Button>
            </div>
          )}

          {/* Application / Upgrade Form Card */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-9">
            <div className="mb-6 border-b border-gray-100 pb-5">
              <h2 className="font-display text-lg font-semibold text-[#0D1A3D]">
                {isRetailUser
                  ? "Upgrade your account to Distributor"
                  : "Distributor registration details"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                {isRetailUser
                  ? "We've pre-filled your contact info. Complete your business and expected order volume below."
                  : "Tell us about your boutique, online store, or distribution network so our team can assign your tier."}
              </p>
            </div>

            {submitted ? (
              <FormSuccessState
                eyebrow={
                  isRetailUser ? "Upgrade Requested" : "Application Submitted"
                }
                title={
                  isRetailUser
                    ? "Distributor Upgrade Received"
                    : "Application Received"
                }
                message="Our team reviews distributor requests within 1 to 2 business days and will reach out on email or WhatsApp."
                actionLabel="Submit Another"
                onAction={() => setSubmitted(false)}
                secondaryAction={
                  <Button asChild shape="rounded" size="sm">
                    <Link
                      href={isSignedIn ? "/dashboard?tab=application" : "/shop"}
                    >
                      {isSignedIn ? "Track in Dashboard" : "Continue Shopping"}
                    </Link>
                  </Button>
                }
              />
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {errorMessage && (
                  <FormAlert
                    variant="error"
                    title="Application not submitted"
                    message={errorMessage}
                    onClose={() => setErrorMessage("")}
                  />
                )}
                {!isApiConfigured() && (
                  <FormAlert variant="info" title="Preview Form">
                    Connect NEXT_PUBLIC_API_URL to save submissions to the live database.
                  </FormAlert>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField
                    id="applicantName"
                    label="Full Name"
                    required
                    error={errors.applicantName?.message}
                  >
                    <Input
                      id="applicantName"
                      leftIcon={User}
                      placeholder="e.g. Chinedu Okafor"
                      error={Boolean(errors.applicantName)}
                      {...register("applicantName")}
                    />
                  </FormField>

                  <FormField
                    id="businessName"
                    label="Business / Store Name"
                    required
                    error={errors.businessName?.message}
                  >
                    <Input
                      id="businessName"
                      leftIcon={Building2}
                      placeholder="e.g. Okafor Fashion Distribution"
                      error={Boolean(errors.businessName)}
                      {...register("businessName")}
                    />
                  </FormField>

                  <FormField
                    id="email"
                    label="Business Email"
                    required
                    error={errors.email?.message}
                  >
                    <Input
                      id="email"
                      type="email"
                      leftIcon={Mail}
                      placeholder="orders@yourstore.com"
                      error={Boolean(errors.email)}
                      {...register("email")}
                    />
                  </FormField>

                  <FormField
                    id="phone"
                    label="Phone / WhatsApp"
                    required
                    error={errors.phone?.message}
                  >
                    <PhoneInput
                      id="phone"
                      placeholder="803 000 0000"
                      error={Boolean(errors.phone)}
                      {...register("phone")}
                    />
                  </FormField>

                  <FormField
                    id="city"
                    label="City / Area"
                    required
                    error={errors.city?.message}
                  >
                    <Input
                      id="city"
                      leftIcon={MapPin}
                      placeholder="e.g. Onitsha"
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

                  <FormField
                    id="businessType"
                    label="Distribution Channel"
                    required
                    error={errors.businessType?.message}
                  >
                    <Controller
                      name="businessType"
                      control={control}
                      render={({ field }) => (
                        <Select
                          id="businessType"
                          value={field.value}
                          onValueChange={field.onChange}
                          options={[
                            "Regional Distributor",
                            "Fashion Storefront",
                            "Kids' Boutique",
                            "Online Reseller",
                            "Export / Cross-Border Buyer",
                          ]}
                          error={Boolean(errors.businessType)}
                        />
                      )}
                    />
                  </FormField>

                  <FormField
                    id="monthlyVolume"
                    label="Expected Monthly Order"
                    required
                    error={errors.monthlyVolume?.message}
                  >
                    <Controller
                      name="monthlyVolume"
                      control={control}
                      render={({ field }) => (
                        <Select
                          id="monthlyVolume"
                          value={field.value}
                          onValueChange={field.onChange}
                          options={[
                            "₦250,000 - ₦500,000",
                            "₦500,000 - ₦1,500,000",
                            "₦1,500,000+",
                          ]}
                          error={Boolean(errors.monthlyVolume)}
                        />
                      )}
                    />
                  </FormField>
                </div>

                <FormField
                  id="notes"
                  label="Categories & Distribution Notes"
                  hint="Optional"
                >
                  <Textarea
                    id="notes"
                    rows={4}
                    placeholder="Share which categories you plan to distribute, your target states, or your preferred delivery parks."
                    {...register("notes")}
                  />
                </FormField>

                <Checkbox
                  id="dist-confirm"
                  checked={agreed}
                  onChange={setAgreed}
                  label={
                    isRetailUser
                      ? "I confirm these details are for upgrading my account to Distributor status."
                      : "I confirm this application is for distributor supply."
                  }
                  description="Approved distributors unlock extra volume discounts below standard wholesale pricing."
                />

                <Button
                  type="submit"
                  size="lg"
                  shape="rounded"
                  disabled={submitting}
                  className="press-scale w-full bg-[#0D1A3D] text-white hover:bg-primary-900"
                >
                  {submitting
                    ? "Submitting..."
                    : isRetailUser
                      ? "Submit Upgrade Request"
                      : "Submit Distributor Application"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
