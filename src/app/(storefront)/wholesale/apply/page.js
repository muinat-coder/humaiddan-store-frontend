"use client";

import { useState } from "react";
import Link from "next/link";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Mail, MapPin, Phone, User } from "lucide-react";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { NIGERIAN_STATES } from "@/lib/constants";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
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
  businessType: z.string().min(2, "Select a business type."),
  monthlyVolume: z.string().min(2, "Select expected monthly volume."),
  notes: z.string().optional(),
});

export default function WholesaleApplyPage() {
  const addWholesaleApplication = useAdminStore(
    (state) => state.addWholesaleApplication,
  );
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [agreed, setAgreed] = useState(true);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      state: "Lagos",
      businessType: "Kids' Boutique",
      monthlyVolume: "₦250,000 - ₦500,000",
    },
  });

  async function onSubmit(values) {
    setErrorMessage("");
    if (!agreed) {
      setErrorMessage("Please confirm your business details before submitting.");
      return;
    }

    if (!isApiConfigured()) {
      addWholesaleApplication({
        ...values,
        requestedCategories: ["Kids' Wear", "Women's Wear", "Men's Wear"],
      });
      setSubmitted(true);
      toast.success("Application submitted");
      return;
    }

    setSubmitting(true);
    try {
      await commerceApi.submitWholesaleApplication({
        businessName: values.businessName,
        contactName: values.applicantName || values.contactName || "",
        email: values.email,
        phone: values.phone,
        state: values.state,
        city: values.city || "",
        channel: values.businessType || "",
        categories: ["Kids' Wear", "Women's Wear", "Men's Wear"],
        monthlyBudget: values.monthlyVolume || "",
        notes: values.notes || "",
      });
      setSubmitted(true);
      toast.success("Application submitted! We'll review it shortly.");
    } catch (err) {
      setErrorMessage(err.message || "Could not submit application right now.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-gray-50 py-10 md:py-16">
      <div className="site-container">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/home" },
            { label: "Register as a Distributor" },
          ]}
        />

        <div className="mx-auto mt-8 max-w-2xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent-800">
            Trade &amp; Distribution
          </p>
          <h1 className="display-heading mt-2 text-[clamp(2.1rem,4.4vw,3.5rem)] text-primary-500">
            REGISTER AS A{" "}
            <span className="display-italic text-accent-800">DISTRIBUTOR.</span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-gray-600">
            Tell us about your boutique, online store, or distribution network.
            Simulated submissions appear inside Admin Wholesale Applications.
          </p>

          <div className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-9">
            {submitted ? (
              <FormSuccessState
                eyebrow="Application Submitted"
                title="Application Received"
                message="Our trade team reviews distributor applications within 1 to 2 business days."
                reference="HMD-DIST-DEMO"
                actionLabel="Submit Another"
                onAction={() => setSubmitted(false)}
                secondaryAction={
                  <Button asChild shape="rounded" size="sm">
                    <Link href="/admin/wholesale">Review in Admin</Link>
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
                    label="Business Name"
                    required
                    error={errors.businessName?.message}
                  >
                    <Input
                      id="businessName"
                      leftIcon={Building2}
                      placeholder="e.g. Okafor Kids Boutique"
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
                      placeholder="orders@yourstore.ng"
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
                    label="Business Type"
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
                            "Kids' Boutique",
                            "Fashion Storefront",
                            "Regional Distributor",
                            "Online Reseller",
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
                  label="Categories & Notes"
                  hint="Optional"
                >
                  <Textarea
                    id="notes"
                    rows={4}
                    placeholder="Share which categories (kids, women, men, bags, shoes) you want to buy."
                    {...register("notes")}
                  />
                </FormField>

                <Checkbox
                  id="dist-confirm"
                  checked={agreed}
                  onChange={setAgreed}
                  label="I confirm this enquiry is for wholesale or distributor supply."
                  description="Approved partners unlock MOQ pricing tiers and priority restock alerts."
                />

                <Button
                  type="submit"
                  size="lg"
                  shape="rounded"
                  disabled={submitting}
                  className="press-scale w-full"
                >
                  Submit Application
                </Button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
