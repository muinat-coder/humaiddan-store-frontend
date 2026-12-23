"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useAdminStore } from "@/store/useAdminStore";
import { NIGERIAN_STATES } from "@/lib/constants";
import { Breadcrumbs } from "@/components/shared/Breadcrumbs";
import { Button } from "@/components/ui/button";
import { Input, Label, Textarea } from "@/components/ui/input";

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
  const addWholesaleApplication = useAdminStore((state) => state.addWholesaleApplication);
  const [submitted, setSubmitted] = useState(false);

  const {
    register,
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

  function onSubmit(values) {
    addWholesaleApplication({
      ...values,
      requestedCategories: ["Kids' Wear", "Women's Wear", "Men's Wear"],
    });
    setSubmitted(true);
    toast.success("Application submitted (simulated)");
  }

  return (
    <div className="site-container py-10 md:py-14">
      <Breadcrumbs
        items={[
          { label: "Home", href: "/home" },
          { label: "Wholesale", href: "/wholesale" },
          { label: "Apply" },
        ]}
      />
      <div className="mx-auto mt-8 max-w-2xl">
        <h1 className="display-heading text-[clamp(2.2rem,4.4vw,3.6rem)] text-primary-500">
          WHOLESALE{" "}
          <span className="display-italic text-accent-800">APPLICATION.</span>
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-gray-600">
          Tell us about your boutique, online store, or distribution network. Simulated submission appears immediately in Admin Wholesale Applications.
        </p>

        {submitted ? (
          <div className="mt-10 border border-gray-300 bg-gray-100 p-10 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary-500 text-accent-300">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <h2 className="mt-5 font-display text-2xl font-extrabold text-primary-500">
              Application Received
            </h2>
            <p className="mt-2 text-sm text-gray-600">
              Our trade team reviews applications within 1 to 2 business days.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link href="/admin/wholesale">Review in Admin</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/home">Return Home</Link>
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-5 border border-gray-300 bg-gray-100 p-7 sm:p-9">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="applicantName">Full Name</Label>
                <Input id="applicantName" className="mt-2" {...register("applicantName")} />
                {errors.applicantName && <p className="mt-1 text-xs text-secondary-500">{errors.applicantName.message}</p>}
              </div>
              <div>
                <Label htmlFor="businessName">Business Name</Label>
                <Input id="businessName" className="mt-2" {...register("businessName")} />
                {errors.businessName && <p className="mt-1 text-xs text-secondary-500">{errors.businessName.message}</p>}
              </div>
              <div>
                <Label htmlFor="email">Business Email</Label>
                <Input id="email" type="email" className="mt-2" {...register("email")} />
                {errors.email && <p className="mt-1 text-xs text-secondary-500">{errors.email.message}</p>}
              </div>
              <div>
                <Label htmlFor="phone">Phone / WhatsApp</Label>
                <Input id="phone" type="tel" className="mt-2" {...register("phone")} />
                {errors.phone && <p className="mt-1 text-xs text-secondary-500">{errors.phone.message}</p>}
              </div>
              <div>
                <Label htmlFor="city">City</Label>
                <Input id="city" className="mt-2" {...register("city")} />
                {errors.city && <p className="mt-1 text-xs text-secondary-500">{errors.city.message}</p>}
              </div>
              <div>
                <Label htmlFor="state">State</Label>
                <select id="state" {...register("state")} className="mt-2 h-11 w-full border border-gray-300 bg-white px-3 text-sm">
                  {NIGERIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="businessType">Business Type</Label>
                <select id="businessType" {...register("businessType")} className="mt-2 h-11 w-full border border-gray-300 bg-white px-3 text-sm">
                  <option>Kids&apos; Boutique</option>
                  <option>Fashion Storefront</option>
                  <option>Regional Distributor</option>
                  <option>Online Reseller</option>
                </select>
              </div>
              <div>
                <Label htmlFor="monthlyVolume">Expected Monthly Order</Label>
                <select id="monthlyVolume" {...register("monthlyVolume")} className="mt-2 h-11 w-full border border-gray-300 bg-white px-3 text-sm">
                  <option>₦250,000 - ₦500,000</option>
                  <option>₦500,000 - ₦1,500,000</option>
                  <option>₦1,500,000+</option>
                </select>
              </div>
            </div>
            <div>
              <Label htmlFor="notes">Tell us what you stock (optional)</Label>
              <Textarea id="notes" className="mt-2" {...register("notes")} />
            </div>
            <Button type="submit" size="lg" className="w-full">
              Submit Application (Simulated)
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
