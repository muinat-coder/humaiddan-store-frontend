"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  ArrowRight,
  BadgeCheck,
  Building2,
  Clock,
  Eye,
  EyeOff,
  Lock,
  LogIn,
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

function createFormSchema(requirePassword) {
  const base = z.object({
    businessName: z.string().min(2, "Enter your distributor or business name."),
    applicantName: z.string().min(2, "Enter the contact person's full name."),
    email: z.string().email("Enter a valid email address."),
    password: requirePassword
      ? z.string().min(6, "Password must be at least 6 characters.")
      : z.string().optional(),
    confirmPassword: requirePassword
      ? z.string().min(1, "Confirm your password.")
      : z.string().optional(),
    phone: z.string().min(7, "Enter a valid call number."),
    whatsapp: z.string().optional(),
    city: z.string().min(2, "Enter your city or area."),
    state: z.string().min(2, "Select your state."),
    businessAddress: z.string().min(5, "Enter your full business address."),
    description: z
      .string()
      .min(10, "Write a short description of your business.")
      .max(400, "Keep the description under 400 characters."),
    businessType: z.string().min(2, "Select a distribution channel."),
    monthlyVolume: z.string().min(2, "Select expected monthly volume."),
    notes: z.string().optional(),
  });

  if (!requirePassword) return base;

  return base.refine((vals) => vals.password === vals.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });
}

const DISTRIBUTOR_PERKS = [
  {
    icon: BadgeCheck,
    title: "Extra Distributor Discounts",
    desc: "Unlocked once accepted as a Distributor or Premium Distributor.",
  },
  {
    icon: ShieldCheck,
    title: "Listed on Our Directory",
    desc: "Buyers in your state find your store and reach you on WhatsApp or call.",
  },
  {
    icon: Truck,
    title: "Dedicated Lagos Dispatch",
    desc: "Fast Tuesday & Friday park waybills across all 36 states and FCT.",
  },
];

const UPGRADE_STEPS = [
  { num: "1", title: "Register or upgrade", desc: "Starts as Distributor Applicant (unverified)" },
  { num: "2", title: "Verify email", desc: "Confirm your 4-digit email code" },
  { num: "3", title: "Admin accepts", desc: "Unlocks discounts & public directory listing" },
];

export default function DistributorApplyPage() {
  const addWholesaleApplication = useAdminStore(
    (state) => state.addWholesaleApplication
  );
  const role = useSessionStore((state) => state.role);
  const user = useSessionStore((state) => state.user);
  const setRole = useSessionStore((state) => state.setRole);
  const registerDistributor = useSessionStore(
    (state) => state.registerDistributor
  );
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
  const [sameAsCall, setSameAsCall] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(true);

  const schema = useMemo(() => createFormSchema(!isSignedIn), [isSignedIn]);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      applicantName: "",
      businessName: "",
      email: "",
      password: "",
      confirmPassword: "",
      phone: "",
      whatsapp: "",
      city: "",
      state: "Lagos",
      businessAddress: "",
      description: "",
      businessType: "Regional Distributor",
      monthlyVolume: "₦500,000 - ₦1,500,000",
      notes: "",
    },
  });

  const callValue = watch("phone");

  useEffect(() => {
    if (sameAsCall) {
      setValue("whatsapp", callValue || "");
    }
  }, [sameAsCall, callValue, setValue]);

  // Pre-fill signed-in user details automatically
  useEffect(() => {
    if (!isSignedIn || !user) return;
    const bp = user.businessProfile || {};
    if (user.name && user.name !== "Guest Visitor") {
      setValue("applicantName", user.name);
    }
    if (user.email) setValue("email", user.email);
    if (bp.businessPhone || user.phone) {
      setValue("phone", bp.businessPhone || user.phone);
    }
    if (bp.whatsapp) {
      setValue("whatsapp", bp.whatsapp);
      if (bp.whatsapp !== (bp.businessPhone || user.phone)) {
        setSameAsCall(false);
      }
    }
    if (user.businessName) setValue("businessName", user.businessName);
    if (bp.businessAddress) setValue("businessAddress", bp.businessAddress);
    if (bp.businessCity) setValue("city", bp.businessCity);
    if (bp.businessState) setValue("state", bp.businessState);
    if (bp.bio) setValue("description", bp.bio);
  }, [isSignedIn, user, setValue]);

  async function onSubmit(values) {
    setErrorMessage("");
    if (!agreed) {
      setErrorMessage(
        "Please confirm your distributor details before submitting."
      );
      return;
    }

    const finalWhatsapp = sameAsCall
      ? values.phone
      : (values.whatsapp || values.phone).trim();

    if (!isApiConfigured()) {
      addWholesaleApplication({
        ...values,
        whatsapp: finalWhatsapp,
        requestedCategories: ["Kids' Wear", "Women's Wear", "Men's Wear"],
      });
      setSubmitted(true);
      toast.success(
        isSignedIn
          ? "Distributor upgrade request submitted"
          : "Distributor applicant account created"
      );
      return;
    }

    setSubmitting(true);
    try {
      if (!isSignedIn) {
        // Direct registration as unverified Distributor Applicant
        await registerDistributor({
          businessName: values.businessName.trim(),
          name: values.applicantName.trim(),
          email: values.email.trim(),
          password: values.password,
          phone: values.phone.trim(),
          whatsapp: finalWhatsapp,
          businessAddress: values.businessAddress.trim(),
          city: values.city.trim(),
          state: values.state,
          description: values.description.trim(),
          channel: values.businessType,
          monthlyBudget: values.monthlyVolume,
          notes: (values.notes || "").trim(),
        });
        setSubmitted(true);
        toast.success(
          "Account created as Distributor Applicant! Verify your email while our team reviews it."
        );
      } else {
        // Signed-in normal user upgrading to Distributor Applicant
        const token = await getValidAccessToken().catch(() => null);
        await commerceApi.submitWholesaleApplication(
          {
            businessName: values.businessName.trim(),
            contactName: values.applicantName.trim(),
            email: values.email.trim(),
            phone: values.phone.trim(),
            whatsapp: finalWhatsapp,
            businessAddress: values.businessAddress.trim(),
            state: values.state,
            city: values.city.trim(),
            description: values.description.trim(),
            channel: values.businessType,
            categories: ["Kids' Wear", "Women's Wear", "Men's Wear"],
            monthlyBudget: values.monthlyVolume,
            notes: (values.notes || "").trim(),
          },
          token || undefined
        );
        if (isRetailUser) {
          setRole("wholesale_applicant");
        }
        setSubmitted(true);
        toast.success("Upgrade request submitted! Our team will review it shortly.");
      }
    } catch (err) {
      setErrorMessage(
        err.message ||
          (isSignedIn
            ? "Could not submit upgrade request right now."
            : "Could not register distributor account right now.")
      );
    } finally {
      setSubmitting(false);
    }
  }

  const heroEyebrow = isDistributor
    ? "Distributor Account Active"
    : isApplicant
      ? "Distributor Applicant"
      : isRetailUser
        ? "Account Upgrade"
        : "Become a Distributor";

  const heroTitle = isDistributor
    ? "DISTRIBUTOR ACCESS."
    : isApplicant
      ? "APPLICATION STATUS."
      : isRetailUser
        ? "UPGRADE TO DISTRIBUTOR."
        : "BECOME A DISTRIBUTOR.";

  const heroDescription = isDistributor
    ? "Your account is approved for distributor pricing. Manage your directory profile, bulk orders, and receipts from your dashboard."
    : isApplicant
      ? "Your account is currently a Distributor Applicant (unverified). You will unlock distributor discounts and directory listing once an admin accepts your request."
      : isRetailUser
        ? "Submit your business details below to upgrade your user account. Once accepted by an admin, your store goes live on our distributors directory."
        : "Register directly as a distributor applicant, or sign in with your existing user account to upgrade. Approval by an admin unlocks distributor discounts and your directory listing.";

  const breadcrumbs = isSignedIn
    ? [
        { label: "Home", href: "/home" },
        { label: "Dashboard", href: "/dashboard" },
        { label: "Become a Distributor" },
      ]
    : [
        { label: "Home", href: "/home" },
        { label: "Distributors", href: "/distributors" },
        { label: "Become a Distributor" },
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
          {/* 3-Step Journey Strip */}
          <div className="mb-8 grid gap-3 sm:grid-cols-3">
            {UPGRADE_STEPS.map((step, idx) => {
              const active =
                (!isSignedIn && idx === 0) ||
                (isRetailUser && idx === 0) ||
                (isApplicant && idx === 2) ||
                (isDistributor && idx === 2);
              const done =
                (isApplicant && idx < 2) || isDistributor;
              return (
                <div
                  key={step.num}
                  className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${
                    active && !isDistributor
                      ? "border-[#0D1A3D] bg-[#0D1A3D] text-white"
                      : done
                        ? "border-emerald-200 bg-emerald-50/75 text-[#0D1A3D]"
                        : "border-[#E5E7EB] bg-white text-gray-700"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full font-display text-[11px] font-bold ${
                      active && !isDistributor
                        ? "bg-[#EAD08B] text-[#0D1A3D]"
                        : done
                          ? "bg-emerald-600 text-white"
                          : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {step.num}
                  </span>
                  <div>
                    <p className="text-xs font-bold leading-snug">{step.title}</p>
                    <p
                      className={`mt-0.5 text-[11px] leading-snug ${
                        active && !isDistributor ? "text-white/70" : "text-gray-500"
                      }`}
                    >
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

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
                      ? "Your distributor account is already active"
                      : "Distributor Applicant (Pending Admin Approval)"}
                  </p>
                  <p className="mt-0.5 text-xs text-gray-600">
                    {isDistributor
                      ? "Visit your dashboard to update your public store details, logo, and contacts."
                      : "Distributor Applicants do not have access to distributor pricing, directory listings, or trade perks until accepted by an admin."}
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

          {/* Slim Sign-In Bar for Guests Who Already Have a User Account */}
          {!isSignedIn && !submitted && (
            <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-5 py-4 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:flex-row sm:items-center">
              <p className="text-xs leading-relaxed text-gray-600 sm:text-[13px]">
                Already have a Humaiddan Stores user account?{" "}
                <span className="font-semibold text-[#0D1A3D]">
                  Sign in to upgrade your existing account instead.
                </span>
              </p>
              <Link
                href="/login"
                className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-[#0D1A3D]/20 bg-[#FAF9F7] px-4 text-xs font-semibold text-[#0D1A3D] transition-colors hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white"
              >
                <LogIn className="size-3.5" aria-hidden="true" />
                <span>Sign In to Upgrade</span>
              </Link>
            </div>
          )}

          {/* Unified Registration / Upgrade Form Card */}
          <div className="rounded-2xl border border-[#E5E7EB] bg-white p-6 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:p-9">
            <div className="mb-6 border-b border-gray-100 pb-5">
              <h2 className="font-display text-lg font-semibold text-[#0D1A3D]">
                {isSignedIn
                  ? "Upgrade your account to Distributor"
                  : "Register as a Distributor Applicant"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-gray-500">
                {isSignedIn
                  ? "These details power your public listing on our "
                  : "New accounts start unverified as a Distributor Applicant (no distributor pricing or directory listing yet). Once accepted by an admin, these details appear on our "}
                <Link
                  href="/distributors"
                  className="font-semibold text-[#0D1A3D] underline underline-offset-2 hover:text-secondary-500"
                >
                  Distributors Directory
                </Link>
                .
              </p>
            </div>

            {submitted ? (
              <FormSuccessState
                eyebrow="Distributor Applicant Created"
                title={
                  isSignedIn
                    ? "Distributor Upgrade Received"
                    : "Account Created - Pending Approval"
                }
                message="You are currently listed as a Distributor Applicant (unverified) without access to distributor discounts or the public directory yet. Verify your email and track your approval inside your dashboard - our team reviews requests within 1 to 2 business days."
                actionLabel="Open Dashboard"
                onAction={() => {
                  window.location.href = "/dashboard?tab=application";
                }}
                secondaryAction={
                  <Button asChild variant="outline" shape="rounded" size="sm">
                    <Link href="/distributors">View Distributors</Link>
                  </Button>
                }
              />
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                {errorMessage && (
                  <FormAlert
                    variant="error"
                    title="Could not complete request"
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
                    id="businessName"
                    label="Distributor / Business Name"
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
                    id="applicantName"
                    label="Contact Person Name"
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
                    id="email"
                    label="Email Address"
                    required
                    error={errors.email?.message}
                    className="sm:col-span-2"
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

                  {!isSignedIn && (
                    <>
                      <FormField
                        id="password"
                        label="Create Password"
                        required
                        hint="At least 6 characters"
                        error={errors.password?.message}
                      >
                        <div className="relative">
                          <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            leftIcon={Lock}
                            autoComplete="new-password"
                            placeholder="Enter a password"
                            className="pr-10"
                            error={Boolean(errors.password)}
                            {...register("password")}
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-gray-400 hover:text-[#0D1A3D]"
                          >
                            {showPassword ? (
                              <EyeOff className="size-4" aria-hidden="true" />
                            ) : (
                              <Eye className="size-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </FormField>

                      <FormField
                        id="confirmPassword"
                        label="Confirm Password"
                        required
                        error={errors.confirmPassword?.message}
                      >
                        <Input
                          id="confirmPassword"
                          type={showPassword ? "text" : "password"}
                          leftIcon={Lock}
                          autoComplete="new-password"
                          placeholder="Repeat your password"
                          error={Boolean(errors.confirmPassword)}
                          {...register("confirmPassword")}
                        />
                      </FormField>
                    </>
                  )}

                  <FormField
                    id="phone"
                    label="Call Number"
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

                  <div className="space-y-2">
                    <FormField
                      id="whatsapp"
                      label="WhatsApp Number"
                      hint={sameAsCall ? "Using call number" : undefined}
                      error={errors.whatsapp?.message}
                    >
                      <PhoneInput
                        id="whatsapp"
                        placeholder="803 000 0000"
                        disabled={sameAsCall}
                        error={Boolean(errors.whatsapp)}
                        {...register("whatsapp")}
                      />
                    </FormField>
                    <Checkbox
                      id="same-as-call"
                      checked={sameAsCall}
                      onChange={setSameAsCall}
                      label="WhatsApp number is the same as my call number"
                    />
                  </div>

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
                    id="businessAddress"
                    label="Business Address"
                    required
                    error={errors.businessAddress?.message}
                    className="sm:col-span-2"
                  >
                    <Input
                      id="businessAddress"
                      leftIcon={MapPin}
                      placeholder="Street, plaza, suite number, and nearest landmark"
                      error={Boolean(errors.businessAddress)}
                      {...register("businessAddress")}
                    />
                  </FormField>

                  <FormField
                    id="description"
                    label="Business Description"
                    required
                    hint="Shown on the public Distributors page once approved (max 400 chars)"
                    error={errors.description?.message}
                    className="sm:col-span-2"
                  >
                    <Textarea
                      id="description"
                      rows={3}
                      maxLength={400}
                      placeholder="Describe what you stock (e.g. Pat Pat, children mix wears, adult jeans), pickup hours, and how buyers can reach you."
                      error={Boolean(errors.description)}
                      {...register("description")}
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
                  label="Extra Notes for Admin"
                  hint="Optional"
                >
                  <Textarea
                    id="notes"
                    rows={3}
                    placeholder="Any extra details about your store or preferred delivery parks."
                    {...register("notes")}
                  />
                </FormField>

                <Checkbox
                  id="dist-confirm"
                  checked={agreed}
                  onChange={setAgreed}
                  label="I understand my account starts as a Distributor Applicant until approved."
                  description="Distributor pricing, directory listing, and trade perks are unlocked only after admin approval."
                />

                <Button
                  type="submit"
                  size="lg"
                  shape="rounded"
                  disabled={submitting}
                  className="press-scale w-full bg-[#0D1A3D] text-white hover:bg-primary-900"
                >
                  {submitting
                    ? isSignedIn
                      ? "Submitting..."
                      : "Creating Account..."
                    : isSignedIn
                      ? "Submit Distributor Upgrade"
                      : "Register as Distributor Applicant"}
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
