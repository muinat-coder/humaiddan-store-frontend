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
  Check,
  ChevronDown,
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
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { useSessionStore } from "@/store/useSessionStore";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { NIGERIAN_STATES } from "@/lib/constants";
import { sanitizeRichTextHtml, stripHtmlToText } from "@/lib/rich-text";
import { RichTextEditor } from "@/components/admin/RichTextEditor";
import { PageHeroBanner } from "@/components/storefront/PageHeroBanner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { FormSuccessState } from "@/components/ui/form-success-state";
import { Input, Textarea } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";

const MONTHLY_VOLUME_OPTIONS = [
  "₦1,000,000 - ₦2,500,000",
  "₦2,500,000 - ₦5,000,000",
  "₦5,000,000+",
];

function createFormSchema(requirePassword) {
  const base = z.object({
    businessName: z.string().min(2, "Enter your business or store name."),
    applicantName: z.string().min(2, "Enter the contact person's full name."),
    email: z.string().email("Enter a valid email address."),
    password: requirePassword
      ? z.string().min(6, "Password must be at least 6 characters.")
      : z.string().optional(),
    confirmPassword: requirePassword
      ? z.string().min(1, "Confirm your password.")
      : z.string().optional(),
    phone: z.string().min(7, "Enter a valid phone number."),
    whatsapp: z.string().optional(),
    city: z.string().min(2, "Enter your city or area."),
    state: z.string().min(2, "Select your state."),
    businessAddress: z.string().min(5, "Enter your business address."),
    description: z
      .string()
      .refine(
        (val) => stripHtmlToText(val).length >= 10,
        "Write a short description of your business."
      )
      .refine(
        (val) => stripHtmlToText(val).length <= 400,
        "Keep the description under 400 characters."
      ),
    monthlyVolume: z.string().min(2, "Select expected monthly order."),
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
    title: "Distributor Pricing",
    desc: "Unlock wholesale and premium distributor discounts after approval.",
  },
  {
    icon: ShieldCheck,
    title: "Directory Listing",
    desc: "Buyers in your state find your store and message you directly.",
  },
  {
    icon: Truck,
    title: "Dedicated Lagos Dispatch",
    desc: "Daily Lagos delivery, plus fast Tuesday & Friday park waybills nationwide.",
  },
];

const UPGRADE_STEPS = [
  { num: "1", title: "Apply or upgrade", desc: "Takes under 2 minutes" },
  { num: "2", title: "Verify email", desc: "Confirm your 4-digit code" },
  { num: "3", title: "Admin review", desc: "1 to 2 business days" },
];

function SavedBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-[#E5E3DC] bg-[#F4F3EF] px-2 py-0.5 text-[10px] font-semibold text-[#57534E]">
      <Lock className="size-2.5" aria-hidden="true" />
      <span>Saved</span>
    </span>
  );
}

function SectionHeading({ num, title, subtitle }) {
  return (
    <div className="flex items-start gap-3 pb-1">
      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF2F7] font-mono text-[11px] font-bold text-[#0D1A3D]">
        {num}
      </span>
      <div>
        <h3 className="font-display text-sm font-bold text-[#0D1A3D]">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-[11.5px] text-gray-500">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

/**
 * Read-only styling wrapper for fields already saved on a signed-in user's account.
 * Keeps the saved value clearly readable and intact for submission while preventing edits.
 */
function SavedFieldStyle({ locked, children }) {
  if (!locked) return children;
  return (
    <div className="cursor-not-allowed rounded-xl [&_input:not([type='tel'])]:cursor-not-allowed [&_input:not([type='tel'])]:border-[#E5E3DC] [&_input:not([type='tel'])]:bg-[#F4F3EF] [&_input:not([type='tel'])]:text-[#4B5563] [&_input[type='tel']]:cursor-not-allowed [&_input[type='tel']]:bg-transparent [&_input[type='tel']]:text-[#4B5563] [&_textarea]:cursor-not-allowed [&_textarea]:border-[#E5E3DC] [&_textarea]:bg-[#F4F3EF] [&_textarea]:text-[#4B5563] [&_button]:cursor-not-allowed [&_button]:border-[#E5E3DC] [&_button]:bg-[#F4F3EF] [&_button]:text-[#4B5563] [&_button]:opacity-100">
      {children}
    </div>
  );
}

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
  const [showNotes, setShowNotes] = useState(false);
  const [agreed, setAgreed] = useState(false);

  const schema = useMemo(() => createFormSchema(!isSignedIn), [isSignedIn]);

  // Only the account email is locked when signed in; all other pre-filled fields stay editable.
  const isEmailLocked = Boolean(isSignedIn && user?.email);

  const savedFlags = useMemo(
    () => ({
      applicantName: false,
      email: isEmailLocked,
      phone: false,
      whatsapp: false,
      businessName: false,
      businessAddress: false,
      city: false,
      state: false,
      description: false,
    }),
    [isEmailLocked]
  );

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
      monthlyVolume: MONTHLY_VOLUME_OPTIONS[0],
      notes: "",
    },
  });

  const callValue = watch("phone");
  const descriptionValue = watch("description") || "";
  const descriptionLength = stripHtmlToText(descriptionValue).length;

  useEffect(() => {
    if (sameAsCall && !savedFlags.whatsapp) {
      setValue("whatsapp", callValue || "");
    }
  }, [sameAsCall, callValue, savedFlags.whatsapp, setValue]);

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
        "Please confirm you understand the ₦1,000,000 minimum goods requirement before submitting."
      );
      return;
    }

    const finalWhatsapp = sameAsCall && !savedFlags.whatsapp
      ? values.phone
      : (values.whatsapp || values.phone).trim();
    const cleanedDescription = sanitizeRichTextHtml(values.description).trim();

    if (!isApiConfigured()) {
      addWholesaleApplication({
        ...values,
        description: cleanedDescription,
        businessType: "",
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
          description: cleanedDescription,
          channel: "",
          monthlyBudget: values.monthlyVolume,
          notes: (values.notes || "").trim(),
        });
        setSubmitted(true);
        toast.success(
          "Account created as Distributor Applicant! Verify your email while our team reviews it."
        );
      } else {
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
            description: cleanedDescription,
            channel: "",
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
      ? "Your request is under review. You will unlock distributor discounts and directory listing once an admin approves your account."
      : isRetailUser
        ? "To become a distributor, buy a minimum of ₦1,000,000 worth of goods. Details already saved on your account are pre-filled and protected below."
        : "Buy a minimum of ₦1,000,000 worth of goods to qualify for distributor pricing and a public listing on our Distributors Directory.";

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

      <div className="site-container py-6 pb-[calc(3.5rem+env(safe-area-inset-bottom))] sm:py-12 md:py-20">
        <div className="mx-auto grid max-w-6xl items-start gap-5 sm:gap-8 lg:grid-cols-[360px_1fr] lg:gap-12">
          {/* Left Sticky Editorial Sidebar (compact on mobile so the form starts right away) */}
          <aside className="space-y-4 lg:sticky lg:top-28 lg:space-y-5">
            {/* Minimum Goods Requirement Feature Card */}
            <div className="relative overflow-hidden rounded-2xl bg-[#0D1A3D] p-5 text-white shadow-[0_20px_48px_-22px_rgba(13,26,61,0.58)] sm:rounded-3xl sm:p-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-[#EAD08B]/14 blur-2xl"
              />
              <div className="relative flex flex-col gap-3 sm:block">
                <div className="flex items-center justify-between gap-3 sm:block">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAD08B]/15 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#EAD08B] sm:px-3 sm:text-[10.5px]">
                    <Wallet className="size-3" aria-hidden="true" />
                    <span>Min. Order</span>
                  </span>
                  <p className="font-display text-2xl font-bold leading-none tracking-tight text-white tabular-nums sm:mt-5 sm:text-[38px]">
                    ₦1,000,000
                  </p>
                </div>
                <div>
                  <p className="hidden text-xs font-semibold text-[#EAD08B] sm:mt-2 sm:block">
                    Minimum goods purchase
                  </p>
                  <p className="text-xs leading-relaxed text-white/75 sm:mt-3 sm:text-[13px]">
                    To become an approved Humaiddan Stores distributor, you need to buy a minimum of{" "}
                    <strong className="font-semibold text-white">₦1,000,000</strong> worth of goods.
                  </p>
                </div>
              </div>
            </div>

            {/* Compact 3-Step Strip (Mobile Only) */}
            <ol className="grid grid-cols-3 gap-2 lg:hidden">
              {UPGRADE_STEPS.map((step, idx) => {
                const done = (isApplicant && idx < 2) || isDistributor;
                const active =
                  (!isSignedIn && idx === 0) ||
                  (isRetailUser && idx === 0) ||
                  (isApplicant && idx === 2);
                return (
                  <li
                    key={step.num}
                    className={`rounded-2xl border px-3 py-2.5 text-center ${
                      active
                        ? "border-[#0D1A3D] bg-white shadow-[0_2px_8px_rgba(13,26,61,0.06)]"
                        : done
                          ? "border-emerald-200 bg-emerald-50/75"
                          : "border-[#E5E7EB] bg-white"
                    }`}
                  >
                    <span
                      className={`mx-auto flex size-6 items-center justify-center rounded-full text-[11px] font-bold ${
                        done
                          ? "bg-emerald-600 text-white"
                          : active
                            ? "bg-[#0D1A3D] text-[#EAD08B]"
                            : "bg-[#F1F5F9] text-[#64748B]"
                      }`}
                    >
                      {done ? <Check className="size-3.5" strokeWidth={2.5} /> : step.num}
                    </span>
                    <p className="mt-1.5 text-[11px] font-bold leading-tight text-[#0D1A3D]">
                      {step.title}
                    </p>
                  </li>
                );
              })}
            </ol>

            {/* Full 3-Step Journey (Desktop Sidebar) */}
            <div className="hidden rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-[0_2px_10px_rgba(13,26,61,0.03)] lg:block">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                How it works
              </p>
              <ol className="mt-5 space-y-4">
                {UPGRADE_STEPS.map((step, idx) => {
                  const done = (isApplicant && idx < 2) || isDistributor;
                  const active =
                    (!isSignedIn && idx === 0) ||
                    (isRetailUser && idx === 0) ||
                    (isApplicant && idx === 2);
                  return (
                    <li key={step.num} className="flex items-start gap-3.5">
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                          done
                            ? "bg-emerald-600 text-white"
                            : active
                              ? "bg-[#0D1A3D] text-[#EAD08B]"
                              : "bg-[#F1F5F9] text-[#64748B]"
                        }`}
                      >
                        {done ? <Check className="size-3.5" strokeWidth={2.5} /> : step.num}
                      </span>
                      <div className="pt-0.5">
                        <p className="text-[13px] font-bold leading-snug text-[#0D1A3D]">
                          {step.title}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {step.desc}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Benefits (Desktop Sidebar) */}
            <div className="hidden rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-[0_2px_10px_rgba(13,26,61,0.03)] lg:block">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                Distributor benefits
              </p>
              <div className="mt-5 space-y-4">
                {DISTRIBUTOR_PERKS.map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="flex items-start gap-3.5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#EEF1F7] text-[#0D1A3D]">
                      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[13px] font-bold text-[#0D1A3D]">{title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">
                        {desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          {/* Right Column: Status / Sign-In Prompt / Unified Form */}
          <div className="min-w-0 space-y-5">
            {/* Already Approved or Pending Banner */}
            {(isDistributor || isApplicant) && !submitted && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#C9A24B]/40 bg-[#FBF6E8] p-5 sm:flex-row sm:items-center">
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
                        : "Distributor pricing and directory listings unlock once accepted by an admin."}
                    </p>
                  </div>
                </div>
                <Button
                  asChild
                  size="sm"
                  shape="pill"
                  className="h-11 w-full shrink-0 touch-manipulation bg-[#0D1A3D] px-4 text-xs font-semibold normal-case tracking-normal text-white active:scale-[0.98] hover:bg-primary-900 sm:h-9 sm:w-auto"
                >
                  <Link href="/dashboard/application">
                    <span>Open Dashboard</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </Button>
              </div>
            )}

            {/* Sign-In Strip for Guests With an Existing Account */}
            {!isSignedIn && !submitted && (
              <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-white px-5 py-3.5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:flex-row sm:items-center">
                <p className="text-xs leading-relaxed text-gray-600">
                  Already have a user account?{" "}
                  <span className="font-semibold text-[#0D1A3D]">
                    Sign in to upgrade without retyping your details.
                  </span>
                </p>
                <Link
                  href="/login"
                  className="inline-flex h-11 w-full shrink-0 touch-manipulation items-center justify-center gap-1.5 rounded-full border border-[#0D1A3D]/20 bg-[#FAF9F7] px-4 text-xs font-semibold text-[#0D1A3D] transition-colors active:scale-[0.98] hover:border-[#0D1A3D] hover:bg-[#0D1A3D] hover:text-white sm:h-9 sm:w-auto"
                >
                  <LogIn className="size-3.5" aria-hidden="true" />
                  <span>Sign In to Upgrade</span>
                </Link>
              </div>
            )}

            {/* Main Form Card */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_12px_36px_-20px_rgba(13,26,61,0.16)] sm:rounded-3xl sm:p-10 lg:p-12">
              <div className="mb-6 border-b border-gray-100 pb-5 sm:mb-8 sm:pb-6">
                <h2 className="font-display text-lg font-bold tracking-tight text-[#0D1A3D] sm:text-2xl">
                  {isSignedIn
                    ? "Upgrade your account to Distributor"
                    : "Register as a Distributor Applicant"}
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-gray-500 sm:text-[13px]">
                  {isSignedIn
                    ? "Once approved, your store details appear on our "
                    : "Starts as an unverified Distributor Applicant. Once approved, your store appears on our "}
                  <Link
                    href="/distributors"
                    className="font-semibold text-[#0D1A3D] underline underline-offset-2 hover:text-secondary-500"
                  >
                    Distributors Directory
                  </Link>
                  .
                </p>

                {isEmailLocked && !submitted && (
                  <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-[#E5E3DC] bg-[#F4F3EF] px-3.5 py-2.5 text-[11.5px] leading-snug text-[#4B5563]">
                    <Lock className="mt-0.5 size-3.5 shrink-0 text-[#57534E]" aria-hidden="true" />
                    <p>
                      <strong className="font-semibold text-[#0D1A3D]">
                        Details from your account are pre-filled.
                      </strong>{" "}
                      Your email address is locked to your account; everything else can be edited below.
                    </p>
                  </div>
                )}
              </div>

              {submitted ? (
                <FormSuccessState
                  eyebrow="Distributor Applicant Created"
                  title={
                    isSignedIn
                      ? "Distributor Upgrade Received"
                      : "Account Created - Pending Approval"
                  }
                  message="Your request is saved as a Distributor Applicant (unverified). Our team reviews applications within 1 to 2 business days. Distributor pricing (with the ₦1,000,000 minimum goods requirement) and your public directory listing unlock once approved."
                  actionLabel="Open Dashboard"
                  onAction={() => {
                    window.location.href = "/dashboard/application";
                  }}
                  secondaryAction={
                    <Button asChild variant="outline" shape="rounded" size="sm">
                      <Link href="/distributors">View Distributors</Link>
                    </Button>
                  }
                />
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-8 sm:space-y-10">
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

                  {/* Section 1: Account & Contact */}
                  <div className="space-y-5">
                    <SectionHeading
                      num="01"
                      title="Account & Contact"
                      subtitle={
                        isSignedIn
                          ? "Pre-filled from your account where available"
                          : "How we reach you and set up your account"
                      }
                    />

                    <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
                      <FormField
                        id="applicantName"
                        label="Contact Person Name"
                        required={!savedFlags.applicantName}
                        hint={savedFlags.applicantName ? <SavedBadge /> : undefined}
                        error={errors.applicantName?.message}
                      >
                        <SavedFieldStyle locked={savedFlags.applicantName}>
                          <Input
                            id="applicantName"
                            leftIcon={User}
                            enterKeyHint="next"
                            readOnly={savedFlags.applicantName}
                            tabIndex={savedFlags.applicantName ? -1 : undefined}
                            placeholder="e.g. Chinedu Okafor"
                            error={Boolean(errors.applicantName)}
                            {...register("applicantName")}
                          />
                        </SavedFieldStyle>
                      </FormField>

                      <FormField
                        id="email"
                        label="Email Address"
                        required={!savedFlags.email}
                        hint={savedFlags.email ? <SavedBadge /> : undefined}
                        error={errors.email?.message}
                      >
                        <SavedFieldStyle locked={savedFlags.email}>
                          <Input
                            id="email"
                            type="email"
                            leftIcon={Mail}
                            enterKeyHint="next"
                            autoComplete="email"
                            readOnly={savedFlags.email}
                            tabIndex={savedFlags.email ? -1 : undefined}
                            placeholder="orders@yourstore.com"
                            error={Boolean(errors.email)}
                            {...register("email")}
                          />
                        </SavedFieldStyle>
                      </FormField>

                      {!isSignedIn && (
                        <>
                          <FormField
                            id="password"
                            label="Create Password"
                            required
                            hint="Min. 6 chars"
                            error={errors.password?.message}
                          >
                            <div className="relative">
                              <Input
                                id="password"
                                type={showPassword ? "text" : "password"}
                                leftIcon={Lock}
                                autoComplete="new-password"
                                enterKeyHint="next"
                                placeholder="Enter a password"
                                className="pr-10"
                                error={Boolean(errors.password)}
                                {...register("password")}
                              />
                              <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                className="absolute right-0.5 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer touch-manipulation items-center justify-center rounded-lg text-gray-400 active:scale-[0.94] hover:text-[#0D1A3D]"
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
                              enterKeyHint="next"
                              placeholder="Repeat your password"
                              error={Boolean(errors.confirmPassword)}
                              {...register("confirmPassword")}
                            />
                          </FormField>
                        </>
                      )}

                      <FormField
                        id="phone"
                        label="Phone Number"
                        required={!savedFlags.phone}
                        hint={savedFlags.phone ? <SavedBadge /> : undefined}
                        error={errors.phone?.message}
                      >
                        <SavedFieldStyle locked={savedFlags.phone}>
                          <PhoneInput
                            id="phone"
                            readOnly={savedFlags.phone}
                            tabIndex={savedFlags.phone ? -1 : undefined}
                            placeholder="803 000 0000"
                            className={
                              savedFlags.phone
                                ? "border-[#E5E3DC] bg-[#F4F3EF] shadow-none"
                                : undefined
                            }
                            error={Boolean(errors.phone)}
                            {...register("phone")}
                          />
                        </SavedFieldStyle>
                      </FormField>

                      <div className="space-y-2">
                        <FormField
                          id="whatsapp"
                          label="WhatsApp Number"
                          hint={
                            savedFlags.whatsapp ? (
                              <SavedBadge />
                            ) : sameAsCall ? (
                              "Same as phone"
                            ) : undefined
                          }
                          error={errors.whatsapp?.message}
                        >
                          <SavedFieldStyle locked={savedFlags.whatsapp}>
                            <PhoneInput
                              id="whatsapp"
                              placeholder="803 000 0000"
                              readOnly={savedFlags.whatsapp}
                              disabled={!savedFlags.whatsapp && sameAsCall}
                              tabIndex={savedFlags.whatsapp ? -1 : undefined}
                              className={
                                savedFlags.whatsapp
                                  ? "border-[#E5E3DC] bg-[#F4F3EF] shadow-none"
                                  : undefined
                              }
                              error={Boolean(errors.whatsapp)}
                              {...register("whatsapp")}
                            />
                          </SavedFieldStyle>
                        </FormField>
                        {!savedFlags.whatsapp && (
                          <Checkbox
                            id="same-as-call"
                            checked={sameAsCall}
                            onChange={setSameAsCall}
                            label="Same as my phone number"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="h-px bg-gray-100" />

                  {/* Section 2: Store / Business Details */}
                  <div className="space-y-5">
                    <SectionHeading
                      num="02"
                      title="Your Store / Business"
                      subtitle="Displayed on our public Distributors Directory once approved"
                    />

                    <div className="grid gap-5 sm:grid-cols-2 sm:gap-6">
                      <FormField
                        id="businessName"
                        label="Business / Store Name"
                        required={!savedFlags.businessName}
                        hint={savedFlags.businessName ? <SavedBadge /> : undefined}
                        error={errors.businessName?.message}
                        className="sm:col-span-2"
                      >
                        <SavedFieldStyle locked={savedFlags.businessName}>
                          <Input
                            id="businessName"
                            leftIcon={Building2}
                            enterKeyHint="next"
                            readOnly={savedFlags.businessName}
                            tabIndex={savedFlags.businessName ? -1 : undefined}
                            placeholder="e.g. Okafor Fashion Distribution"
                            error={Boolean(errors.businessName)}
                            {...register("businessName")}
                          />
                        </SavedFieldStyle>
                      </FormField>

                      <FormField
                        id="state"
                        label="State"
                        required={!savedFlags.state}
                        hint={savedFlags.state ? <SavedBadge /> : undefined}
                        error={errors.state?.message}
                      >
                        <SavedFieldStyle locked={savedFlags.state}>
                          <Controller
                            name="state"
                            control={control}
                            render={({ field }) => (
                              <Select
                                id="state"
                                searchable
                                searchPlaceholder="Search state..."
                                value={field.value}
                                onValueChange={field.onChange}
                                options={NIGERIAN_STATES}
                                disabled={savedFlags.state}
                                error={Boolean(errors.state)}
                              />
                            )}
                          />
                        </SavedFieldStyle>
                      </FormField>

                      <FormField
                        id="city"
                        label="City / Area"
                        required={!savedFlags.city}
                        hint={savedFlags.city ? <SavedBadge /> : undefined}
                        error={errors.city?.message}
                      >
                        <SavedFieldStyle locked={savedFlags.city}>
                          <Input
                            id="city"
                            leftIcon={MapPin}
                            enterKeyHint="next"
                            readOnly={savedFlags.city}
                            tabIndex={savedFlags.city ? -1 : undefined}
                            placeholder="e.g. Onitsha"
                            error={Boolean(errors.city)}
                            {...register("city")}
                          />
                        </SavedFieldStyle>
                      </FormField>

                      <FormField
                        id="businessAddress"
                        label="Business Address"
                        required={!savedFlags.businessAddress}
                        hint={savedFlags.businessAddress ? <SavedBadge /> : undefined}
                        error={errors.businessAddress?.message}
                        className="sm:col-span-2"
                      >
                        <SavedFieldStyle locked={savedFlags.businessAddress}>
                          <Input
                            id="businessAddress"
                            leftIcon={MapPin}
                            enterKeyHint="next"
                            readOnly={savedFlags.businessAddress}
                            tabIndex={savedFlags.businessAddress ? -1 : undefined}
                            placeholder="Street, plaza, suite number, and nearest landmark"
                            error={Boolean(errors.businessAddress)}
                            {...register("businessAddress")}
                          />
                        </SavedFieldStyle>
                      </FormField>
                    </div>
                  </div>

                  <div className="h-px bg-gray-100" />

                  {/* Section 3: Order Plan & Description */}
                  <div className="space-y-5">
                    <SectionHeading
                      num="03"
                      title="Order Plan & Short Bio"
                      subtitle="Minimum qualifying order is ₦1,000,000 worth of goods"
                    />

                    <div className="grid gap-6">
                      <FormField
                        id="monthlyVolume"
                        label="Expected Order Size"
                        required
                        hint="Min. ₦1,000,000"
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
                              options={MONTHLY_VOLUME_OPTIONS}
                              error={Boolean(errors.monthlyVolume)}
                            />
                          )}
                        />
                      </FormField>

                      <FormField
                        id="description"
                        label="Short Business Description"
                        required={!savedFlags.description}
                        hint={
                          savedFlags.description ? (
                            <SavedBadge />
                          ) : (
                            <span className="tabular-nums">
                              {descriptionLength}/400
                            </span>
                          )
                        }
                        error={errors.description?.message}
                      >
                        <Controller
                          name="description"
                          control={control}
                          render={({ field }) => (
                            <RichTextEditor
                              id="description"
                              value={field.value || ""}
                              onChange={field.onChange}
                              readOnly={savedFlags.description}
                              error={Boolean(errors.description)}
                              ariaLabel="Short business description"
                              placeholder="What do you stock (e.g. kids wear, jeans, bales) and how can buyers reach you?"
                            />
                          )}
                        />
                      </FormField>

                      <div>
                        <button
                          type="button"
                          onClick={() => setShowNotes((prev) => !prev)}
                          className="inline-flex min-h-10 cursor-pointer touch-manipulation items-center gap-1.5 text-xs font-semibold text-[#475569] transition-colors active:scale-[0.98] hover:text-[#0D1A3D]"
                        >
                          <ChevronDown
                            className={`size-3.5 transition-transform ${
                              showNotes ? "rotate-180" : ""
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {showNotes
                              ? "Hide extra note for admin"
                              : "Add optional note for admin (delivery park, etc.)"}
                          </span>
                        </button>
                        {showNotes && (
                          <div className="mt-2.5">
                            <Textarea
                              id="notes"
                              rows={2}
                              placeholder="Preferred delivery park or any extra details for our team."
                              {...register("notes")}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Confirmation + Submit */}
                  <div className="space-y-5 rounded-2xl border border-[#E5E7EB] bg-[#FAF9F7] p-5 sm:p-7">
                    <Checkbox
                      id="dist-confirm"
                      checked={agreed}
                      onChange={setAgreed}
                      label="I understand becoming a distributor requires a minimum goods purchase of ₦1,000,000 and admin approval."
                      description="Your account starts as a Distributor Applicant until approved."
                    />

                    <Button
                      type="submit"
                      size="lg"
                      shape="rounded"
                      disabled={submitting}
                      className="press-scale h-12 w-full touch-manipulation bg-[#0D1A3D] text-sm font-semibold text-white active:scale-[0.98] hover:bg-primary-900"
                    >
                      {submitting
                        ? isSignedIn
                          ? "Submitting upgrade..."
                          : "Creating account..."
                        : isSignedIn
                          ? "Submit Distributor Upgrade"
                          : "Submit Distributor Application"}
                    </Button>
                  </div>
                </form>
              )}
            </div>

            {/* Benefits below form on Mobile so the form stays near the top */}
            <div className="rounded-2xl border border-[#E5E7EB] bg-white p-5 shadow-[0_2px_10px_rgba(13,26,61,0.03)] lg:hidden">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#64748B]">
                Distributor benefits
              </p>
              <div className="mt-4 space-y-3.5">
                {DISTRIBUTOR_PERKS.map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="flex items-start gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[#EEF1F7] text-[#0D1A3D]">
                      <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-[13px] font-bold text-[#0D1A3D]">{title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-gray-500">
                        {desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
