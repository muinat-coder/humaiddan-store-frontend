"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import {
  BadgeCheck,
  Building2,
  Clock3,
  Crown,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Plus,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { adminApi, isApiConfigured } from "@/lib/api-client";
import { useSessionStore } from "@/store/useSessionStore";
import { NIGERIAN_STATES } from "@/lib/constants";
import { toProperCase } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input, Textarea } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select } from "@/components/ui/select";

const TIERS = [
  {
    value: "wholesale",
    label: "Standard",
    desc: "Live in directory",
    icon: BadgeCheck,
    activeClass: "border-emerald-600 bg-emerald-50/70 text-emerald-900",
    iconClass: "bg-emerald-600 text-white",
  },
  {
    value: "premium_wholesale",
    label: "Premium",
    desc: "Priority wholesale",
    icon: Crown,
    activeClass: "border-[#0D1A3D] bg-[#0D1A3D] text-white",
    iconClass: "bg-[#EAD08B] text-[#0D1A3D]",
  },
  {
    value: "wholesale_applicant",
    label: "Unapproved",
    desc: "Hidden applicant",
    icon: Clock3,
    activeClass: "border-amber-500 bg-amber-50/70 text-amber-950",
    iconClass: "bg-amber-500 text-white",
  },
];

const INITIAL_FORM = {
  role: "wholesale",
  businessName: "",
  name: "",
  phone: "",
  whatsapp: "",
  email: "",
  businessState: "Lagos",
  businessCity: "",
  businessAddress: "",
  instagramHandle: "",
  bio: "",
  password: "",
};

export function AddDistributorModal({ open, onOpenChange, onCreated }) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const liveApi = isApiConfigured();

  const [form, setForm] = useState(INITIAL_FORM);
  const [sameAsPhone, setSameAsPhone] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setForm(INITIAL_FORM);
    setSameAsPhone(true);
    setShowPassword(false);
    setError("");
  }, [open]);

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const businessName = form.businessName.trim();
    const name = form.name.trim();
    const phone = form.phone.trim();
    const email = form.email.trim().toLowerCase();
    const whatsapp = sameAsPhone ? phone : (form.whatsapp.trim() || phone);
    const businessState = form.businessState.trim();
    const password = form.password;

    if (businessName.length < 2) {
      setError("Enter a business or store name.");
      return;
    }
    if (name.length < 2) {
      setError("Enter the contact person's full name.");
      return;
    }
    if (phone.replace(/\D/g, "").length < 7) {
      setError("Enter a valid phone number.");
      return;
    }
    if (!businessState) {
      setError("Select a state.");
      return;
    }
    if (password && password.length < 6) {
      setError("Password must be at least 6 characters (or leave blank).");
      return;
    }

    const payload = {
      businessName: toProperCase(businessName),
      name: toProperCase(name),
      phone,
      whatsapp,
      email,
      role: form.role,
      businessState: toProperCase(businessState),
      businessCity: toProperCase(form.businessCity),
      businessAddress: toProperCase(form.businessAddress),
      instagramHandle: form.instagramHandle.trim().replace(/^@+/, ""),
      bio: form.bio.trim(),
      password,
    };

    if (!liveApi) {
      const mockCreated = {
        id: `dist-${Date.now()}`,
        ...payload,
        isActive: true,
        logoUrl: "",
        businessPhone: phone,
        ordersCount: 0,
        totalSpend: 0,
        createdAt: new Date().toISOString(),
      };
      onCreated?.(mockCreated);
      toast.success(`${businessName} added (preview mode).`);
      onOpenChange(false);
      return;
    }

    setSaving(true);
    try {
      const token = await getValidAccessToken();
      const res = await adminApi.createDistributor(payload, token);
      const created = res?.data || res;
      onCreated?.(created);
      toast.success(`${businessName} added as a distributor.`);
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || "Could not add distributor. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(v) => !saving && onOpenChange(v)}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#0D1A3D]/55" />
        <DialogPrimitive.Content className="fixed inset-x-0 bottom-0 top-auto z-50 flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#DCE3EE] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-20px_50px_-15px_rgba(13,26,61,0.35)] focus:outline-none sm:inset-auto sm:left-1/2 sm:top-1/2 sm:w-[min(94vw,600px)] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-2xl sm:border sm:pb-0">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 border-b border-[#EEF2F7] px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#0D1A3D] text-white">
                <Plus className="size-4.5" />
              </span>
              <div>
                <DialogPrimitive.Title className="font-display text-base font-bold text-[#0D1A3D]">
                  Add Distributor
                </DialogPrimitive.Title>
                <DialogPrimitive.Description className="text-xs text-[#64748B]">
                  Create a distributor account directly and publish them to the directory.
                </DialogPrimitive.Description>
              </div>
            </div>
            <DialogPrimitive.Close
              disabled={saving}
              aria-label="Close add distributor modal"
              className="flex size-8 cursor-pointer items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0D1A3D]"
            >
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>

          {/* Scrollable Body */}
          <form
            id="add-distributor-form"
            onSubmit={handleSubmit}
            className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6"
          >
            {error && (
              <FormAlert variant="error" message={error} onClose={() => setError("")} />
            )}

            {/* Tier Picker */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0D1A3D]">Distributor Tier</p>
              <div className="grid grid-cols-3 gap-2">
                {TIERS.map((tier) => {
                  const Icon = tier.icon;
                  const active = form.role === tier.value;
                  return (
                    <button
                      key={tier.value}
                      type="button"
                      onClick={() => updateField("role", tier.value)}
                      className={`flex cursor-pointer touch-manipulation flex-col items-start gap-1.5 rounded-xl border p-3 text-left transition-[color,background-color,border-color,opacity,transform] active:scale-[0.98] ${
                        active
                          ? tier.activeClass
                          : "border-[#E3EAF4] bg-[#F8FAFC] text-[#0D1A3D] hover:border-[#CBD5E1]"
                      }`}
                    >
                      <span
                        className={`flex size-7 items-center justify-center rounded-lg ${
                          active ? tier.iconClass : "bg-white text-[#64748B]"
                        }`}
                      >
                        <Icon className="size-3.5" />
                      </span>
                      <div>
                        <p className="text-xs font-bold leading-tight">{tier.label}</p>
                        <p
                          className={`mt-0.5 text-[10.5px] leading-tight ${
                            active && tier.value === "premium_wholesale"
                              ? "text-white/75"
                              : "opacity-75"
                          }`}
                        >
                          {tier.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="ad-biz" label="Business / Store Name" required>
                <Input
                  id="ad-biz"
                  leftIcon={Building2}
                  value={form.businessName}
                  onChange={(e) => updateField("businessName", e.target.value)}
                  placeholder="e.g. Okafor Fashion Store"
                  required
                />
              </FormField>

              <FormField id="ad-name" label="Contact Person Name" required>
                <Input
                  id="ad-name"
                  leftIcon={User}
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  placeholder="e.g. Chinedu Okafor"
                  required
                />
              </FormField>

              <FormField id="ad-phone" label="Phone Number" required>
                <PhoneInput
                  id="ad-phone"
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  placeholder="803 000 0000"
                  required
                />
              </FormField>

              <div className="space-y-2">
                <FormField
                  id="ad-wa"
                  label="WhatsApp Number"
                  hint={sameAsPhone ? "Same as phone" : undefined}
                >
                  <PhoneInput
                    id="ad-wa"
                    disabled={sameAsPhone}
                    value={sameAsPhone ? form.phone : form.whatsapp}
                    onChange={(e) => updateField("whatsapp", e.target.value)}
                    placeholder="803 000 0000"
                  />
                </FormField>
                <Checkbox
                  id="ad-same-wa"
                  checked={sameAsPhone}
                  onChange={setSameAsPhone}
                  label="Same as phone number"
                />
              </div>

              <FormField
                id="ad-email"
                label="Email Address"
                hint="Optional"
                className="sm:col-span-2"
              >
                <Input
                  id="ad-email"
                  type="email"
                  leftIcon={Mail}
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="orders@theirbusiness.com"
                />
              </FormField>

              <FormField id="ad-state" label="State" required>
                <Select
                  id="ad-state"
                  searchable
                  searchPlaceholder="Search state..."
                  value={form.businessState}
                  onValueChange={(val) => updateField("businessState", val)}
                  options={NIGERIAN_STATES}
                />
              </FormField>

              <FormField id="ad-city" label="City / Area" hint="Optional">
                <Input
                  id="ad-city"
                  leftIcon={MapPin}
                  value={form.businessCity}
                  onChange={(e) => updateField("businessCity", e.target.value)}
                  placeholder="e.g. Onitsha"
                />
              </FormField>

              <FormField
                id="ad-addr"
                label="Business Address"
                hint="Optional"
                className="sm:col-span-2"
              >
                <Input
                  id="ad-addr"
                  leftIcon={MapPin}
                  value={form.businessAddress}
                  onChange={(e) => updateField("businessAddress", e.target.value)}
                  placeholder="Street, plaza, suite number, nearest landmark"
                />
              </FormField>

              <FormField id="ad-ig" label="Instagram Handle" hint="Optional">
                <Input
                  id="ad-ig"
                  value={form.instagramHandle}
                  onChange={(e) => updateField("instagramHandle", e.target.value)}
                  placeholder="@okaforfashion"
                />
              </FormField>

              <FormField
                id="ad-pass"
                label="Account Password"
                hint="Optional"
              >
                <div className="relative">
                  <Input
                    id="ad-pass"
                    type={showPassword ? "text" : "password"}
                    leftIcon={Lock}
                    autoComplete="new-password"
                    value={form.password}
                    onChange={(e) => updateField("password", e.target.value)}
                    placeholder="Leave blank if not needed"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-0.5 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-gray-400 hover:text-[#0D1A3D]"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </FormField>

              <FormField
                id="ad-bio"
                label="Short Business Bio"
                hint={
                  <span className="tabular-nums">{form.bio.length}/400</span>
                }
                className="sm:col-span-2"
              >
                <Textarea
                  id="ad-bio"
                  rows={2}
                  maxLength={400}
                  value={form.bio}
                  onChange={(e) => updateField("bio", e.target.value)}
                  placeholder="What they stock and pickup hours (shown on the public directory)."
                />
              </FormField>
            </div>
          </form>

          {/* Footer */}
          <div className="flex items-center justify-end gap-2 border-t border-[#EEF2F7] bg-[#F8FAFC] px-5 py-3.5 sm:px-6">
            <Button
              type="button"
              variant="outline"
              size="sm"
              shape="pill"
              disabled={saving}
              onClick={() => onOpenChange(false)}
              className="h-9 px-4 text-xs font-semibold normal-case tracking-normal"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form="add-distributor-form"
              size="sm"
              shape="pill"
              disabled={saving}
              className="h-9 touch-manipulation bg-[#0D1A3D] px-5 text-xs font-semibold normal-case tracking-normal text-white hover:bg-[#16285A]"
            >
              {saving ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>Adding...</span>
                </>
              ) : (
                <>
                  <Plus className="size-3.5" />
                  <span>Add Distributor</span>
                </>
              )}
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
