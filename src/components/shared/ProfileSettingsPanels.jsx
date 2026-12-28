"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Handshake,
  KeyRound,
  LogOut,
  Mail,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { commerceApi, isApiConfigured } from "@/lib/api-client";
import { getCloudinaryUrl } from "@/lib/cloudinary";
import { STORE_INFO } from "@/lib/constants";
import {
  UPLOAD_LIMITS_MB,
  isAbortError,
  uploadAvatarToCloudinary,
} from "@/lib/upload-client";
import { useSessionStore } from "@/store/useSessionStore";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { UploadProgress } from "@/components/ui/upload-progress";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { cn } from "@/lib/utils";

export const ROLE_VISUALS = {
  admin: {
    label: "Administrator",
    shortLabel: "Admin",
    icon: ShieldCheck,
    badgeClass: "bg-[#0D1A3D] text-[#EAD08B] ring-1 ring-inset ring-[#C9A24B]/50",
    avatarFallbackClass: "bg-[#0D1A3D] text-[#EAD08B]",
    avatarRingClass: "ring-[#C9A24B]/60",
    cardToneClass: "border-[#0D1A3D]/15 bg-gradient-to-br from-[#0D1A3D] via-[#132452] to-[#0B1533] text-white",
    subtextClass: "text-white/75",
    description: "Full access to orders, payments, catalog, media library, team accounts, and live system health.",
    perks: [
      "Manage orders, dispatch slips & payment records",
      "Full control over catalog, pricing & media assets",
      "Monitor Heroku, MongoDB, Cloudinary & email health",
    ],
  },
  staff: {
    label: "Staff Member",
    shortLabel: "Staff",
    icon: Shield,
    badgeClass: "bg-sky-50 text-sky-800 ring-1 ring-inset ring-sky-200",
    avatarFallbackClass: "bg-sky-900 text-sky-100",
    avatarRingClass: "ring-sky-300",
    cardToneClass: "border-sky-200 bg-gradient-to-br from-[#F0F7FF] via-white to-[#F6FAFF] text-[#0D1A3D]",
    subtextClass: "text-slate-600",
    description: "Workspace access to manage products, categories, collections, reviews, and stock views.",
    perks: [
      "Create and update products, categories & collections",
      "Moderate customer product reviews",
      "View inventory & pricing sheets in read-only mode",
    ],
  },
  premium_wholesale: {
    label: "Premium Distributor",
    shortLabel: "Premium",
    icon: Crown,
    badgeClass: "bg-[#FEF8EA] text-[#8E6514] ring-1 ring-inset ring-[#E6CFA0]",
    avatarFallbackClass: "bg-[#0D1A3D] text-[#EAD08B]",
    avatarRingClass: "ring-[#C9A24B]",
    cardToneClass: "border-[#E6CFA0] bg-gradient-to-br from-[#0D1A3D] via-[#15285A] to-[#0D1A3D] text-white",
    subtextClass: "text-white/78",
    description: "Our highest wholesale tier with exclusive pricing, priority packing, and dedicated Lagos dispatch.",
    perks: [
      "Lowest Premium Distributor bundle & bale pricing",
      "Priority stock allocation & Quick Order sheet",
      "Dedicated daily Lagos dispatch & Tue/Fri park waybills",
    ],
  },
  wholesale: {
    label: "Distributor",
    shortLabel: "Distributor",
    icon: Handshake,
    badgeClass: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
    avatarFallbackClass: "bg-emerald-900 text-emerald-50",
    avatarRingClass: "ring-emerald-300",
    cardToneClass: "border-emerald-200 bg-gradient-to-br from-[#F3FCF6] via-white to-[#F8FDF9] text-[#0D1A3D]",
    subtextClass: "text-slate-600",
    description: "Approved wholesale distributor account with bulk pricing and directory listing.",
    perks: [
      "Approved Distributor wholesale pricing across catalog",
      "Access to the fast Quick Order bulk sheet",
      "Eligible to upgrade to Premium Distributor pricing",
    ],
  },
  wholesale_applicant: {
    label: "Distributor Applicant",
    shortLabel: "Applicant",
    icon: Building2,
    badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
    avatarFallbackClass: "bg-amber-900 text-amber-50",
    avatarRingClass: "ring-amber-300",
    cardToneClass: "border-amber-200 bg-gradient-to-br from-[#FFFBEB] via-white to-[#FEFCE8] text-[#0D1A3D]",
    subtextClass: "text-slate-600",
    description: "Your distributor application is currently being reviewed by our team.",
    perks: [
      "Track approval updates right in your dashboard",
      "Shop retail/wholesale items while review completes",
      "Automatic email alert once approved",
    ],
  },
  retail: {
    label: "Retail Buyer",
    shortLabel: "Retail",
    icon: ShoppingBag,
    badgeClass: "bg-[#EEF2FA] text-[#0D1A3D] ring-1 ring-inset ring-[#DCE3EE]",
    avatarFallbackClass: "bg-[#0D1A3D] text-white",
    avatarRingClass: "ring-[#CBD5E1]",
    cardToneClass: "border-[#E3EAF4] bg-gradient-to-br from-[#F8FAFC] via-white to-[#F3F6FA] text-[#0D1A3D]",
    subtextClass: "text-slate-600",
    description: "Standard buyer account. Apply for Distributor access to unlock bulk reseller pricing.",
    perks: [
      "Fast checkout with saved addresses & order tracking",
      "Saved wishlists & back-in-stock alerts",
      "Upgrade to Distributor on orders from ₦1,000,000",
    ],
  },
};

export function getRoleVisual(role) {
  return ROLE_VISUALS[role] || ROLE_VISUALS.retail;
}

export function getAvatarInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

const AVATAR_SIZE = {
  xs: "size-8 text-[10.5px]",
  sm: "size-9 text-[11px]",
  md: "size-11 text-xs",
  lg: "size-20 text-xl sm:size-22",
};

export function AccountAvatar({
  user,
  role,
  size = "sm",
  ring = false,
  className = "",
}) {
  const meta = getRoleVisual(role || user?.role);
  const src = user?.avatarUrl
    ? getCloudinaryUrl(user.avatarUrl, size === "lg" ? "card" : "thumb")
    : "";

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-display font-bold",
        AVATAR_SIZE[size] || AVATAR_SIZE.sm,
        meta.avatarFallbackClass,
        ring && `ring-2 ring-offset-2 ${meta.avatarRingClass}`,
        className
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={user?.name || meta.label}
          fill
          sizes={size === "lg" ? "88px" : "44px"}
          className="object-cover"
        />
      ) : (
        <span>{getAvatarInitials(user?.name || meta.shortLabel)}</span>
      )}
    </span>
  );
}

export function ProfileSettingsPanel({
  user,
  role,
  onUserUpdated,
  className = "",
}) {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const setUser = useSessionStore((state) => state.setUser);
  const liveApi = isApiConfigured();
  const meta = getRoleVisual(role || user?.role);

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    businessName: user?.businessName || "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarProgress, setAvatarProgress] = useState(0);
  const abortRef = useRef(null);

  useEffect(() => {
    setForm({
      name: user?.name || "",
      phone: user?.phone || "",
      businessName: user?.businessName || "",
    });
  }, [user?.name, user?.phone, user?.businessName]);

  function applyUpdatedUser(nextUser) {
    if (!nextUser) return;
    if (typeof setUser === "function") setUser(nextUser);
    else useSessionStore.setState({ user: nextUser });
    onUserUpdated?.(nextUser);
  }

  async function handleAvatarSelect(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!liveApi) {
      toast.error("API is not configured.");
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setUploadingAvatar(true);
    setAvatarProgress(5);
    setError("");

    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again.");
      const uploaded = await uploadAvatarToCloudinary(file, token, {
        onProgress: setAvatarProgress,
        signal: controller.signal,
      });
      const res = await commerceApi.updateMyProfile(
        { avatarUrl: uploaded.secureUrl },
        token
      );
      applyUpdatedUser(res.user);
      toast.success("Profile photo updated.");
    } catch (err) {
      if (isAbortError(err)) {
        toast.info("Upload cancelled.");
      } else {
        const msg = err?.message || "Could not upload profile photo.";
        setError(msg);
        toast.error(msg);
      }
    } finally {
      abortRef.current = null;
      setUploadingAvatar(false);
      setAvatarProgress(0);
    }
  }

  async function handleRemoveAvatar() {
    if (!liveApi) return;
    setUploadingAvatar(true);
    setError("");
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await commerceApi.updateMyProfile({ avatarUrl: "" }, token);
      applyUpdatedUser(res.user);
      toast.success("Profile photo removed.");
    } catch (err) {
      toast.error(err?.message || "Could not remove profile photo.");
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();
    setError("");
    setSavedNotice(false);
    if (!form.name.trim() || form.name.trim().length < 2) {
      setError("Enter your full name (at least 2 characters).");
      return;
    }
    if (!liveApi) {
      toast.error("API is not configured.");
      return;
    }
    setSaving(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await commerceApi.updateMyProfile(
        {
          name: form.name.trim(),
          phone: form.phone.trim(),
          businessName: form.businessName.trim(),
        },
        token
      );
      applyUpdatedUser(res.user);
      setSavedNotice(true);
      toast.success("Profile updated.");
      window.setTimeout(() => setSavedNotice(false), 2600);
    } catch (err) {
      const msg = err?.message || "Could not save profile changes.";
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  const showBusinessField = ["admin", "wholesale", "premium_wholesale", "wholesale_applicant"].includes(
    role || user?.role
  );

  return (
    <form
      onSubmit={handleSave}
      className={cn(
        "overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_2px_12px_-6px_rgba(13,26,61,0.06)]",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8EEF5] bg-[#F8FAFC] px-5 py-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <UserRound className="size-4 text-[#0D1A3D]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
              Personal Profile
            </h2>
            <p className="text-[11.5px] text-[#64748B]">
              Update your photo, contact details, and display name.
            </p>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-semibold",
            meta.badgeClass
          )}
        >
          {meta.shortLabel}
        </span>
      </div>

      <div className="space-y-6 p-5 sm:p-6">
        {/* Role-styled Avatar Uploader */}
        <div className="flex flex-col items-start gap-4 rounded-2xl border border-[#E8EDF5] bg-[#FAFBFD] p-4 sm:flex-row sm:items-center">
          <div className="relative shrink-0">
            <AccountAvatar user={user} role={role} size="lg" ring />
            <label
              title="Change profile photo"
              className="absolute -bottom-0.5 -right-0.5 flex size-8 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-[#0D1A3D] text-[#EAD08B] shadow-sm transition-transform hover:scale-105"
            >
              <Camera className="size-3.5" aria-hidden="true" />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                disabled={uploadingAvatar}
                onChange={handleAvatarSelect}
                className="sr-only"
              />
            </label>
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <div>
              <p className="text-sm font-semibold text-[#0D1A3D]">
                Profile photo
              </p>
              <p className="mt-0.5 text-xs text-[#64748B]">
                JPG, PNG, or WebP up to {UPLOAD_LIMITS_MB.avatar} MB. Resized automatically for fast loading.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857]">
                <Camera className="size-3.5" aria-hidden="true" />
                <span>
                  {uploadingAvatar
                    ? "Uploading..."
                    : user?.avatarUrl
                      ? "Replace photo"
                      : "Upload photo"}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingAvatar}
                  onChange={handleAvatarSelect}
                  className="sr-only"
                />
              </label>
              {user?.avatarUrl && (
                <button
                  type="button"
                  disabled={uploadingAvatar}
                  onClick={() => void handleRemoveAvatar()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE3EE] bg-white px-3.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-50"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                  <span>Remove</span>
                </button>
              )}
            </div>
            {uploadingAvatar && (
              <UploadProgress
                label="Profile photo"
                value={avatarProgress}
                onCancel={() => abortRef.current?.abort()}
                cancelLabel="Stop"
              />
            )}
          </div>
        </div>

        {error && (
          <FormAlert
            variant="error"
            message={error}
            onClose={() => setError("")}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="settings-name" label="Full name" required>
            <Input
              id="settings-name"
              required
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="Your full name"
            />
          </FormField>

          <FormField id="settings-phone" label="Phone number">
            <PhoneInput
              id="settings-phone"
              value={form.phone}
              onChange={(val) =>
                setForm((f) => ({
                  ...f,
                  phone: typeof val === "string" ? val : val?.target?.value || "",
                }))
              }
              placeholder="906 465 7602"
            />
          </FormField>

          <FormField id="settings-email" label="Email address" className="sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E3EAF4] bg-[#F4F3EF] px-3.5 py-2.5 text-sm text-[#475569]">
              <span className="flex min-w-0 items-center gap-2 truncate">
                <Mail className="size-4 shrink-0 text-[#64748B]" aria-hidden="true" />
                <span className="truncate">{user?.email || "No email set"}</span>
              </span>
              {user?.email && (
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold",
                    user?.emailVerified
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200"
                      : "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200"
                  )}
                >
                  {user?.emailVerified ? (
                    <>
                      <BadgeCheck className="size-3" aria-hidden="true" />
                      Verified
                    </>
                  ) : (
                    "Unverified"
                  )}
                </span>
              )}
            </div>
          </FormField>

          {showBusinessField && (
            <FormField id="settings-biz" label="Business / brand name" className="sm:col-span-2">
              <Input
                id="settings-biz"
                value={form.businessName}
                onChange={(e) => setForm((f) => ({ ...f, businessName: e.target.value }))}
                placeholder="e.g. Humaiddan Stores"
              />
            </FormField>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F7] pt-4">
          <p className="text-xs text-[#64748B]">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                Changes saved
              </span>
            ) : (
              "Your email address cannot be changed here."
            )}
          </p>
          <Button
            type="submit"
            disabled={saving || uploadingAvatar}
            shape="pill"
            className="h-10 px-6 text-xs font-semibold normal-case tracking-normal"
          >
            {saving ? "Saving..." : "Save profile"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function getPasswordStrength(value = "") {
  if (!value) return { score: 0, label: "", barClass: "bg-gray-200" };
  let score = 0;
  if (value.length >= 6) score += 1;
  if (value.length >= 10) score += 1;
  if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
  if (/\d/.test(value) || /[^A-Za-z0-9]/.test(value)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", barClass: "bg-rose-500" };
  if (score === 2) return { score: 2, label: "Fair", barClass: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", barClass: "bg-sky-500" };
  return { score: 4, label: "Strong", barClass: "bg-emerald-500" };
}

export function PasswordSecurityPanel({
  hasPassword = true,
  onPasswordChanged,
  className = "",
}) {
  const router = useRouter();
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const logout = useSessionStore((state) => state.logout);
  const liveApi = isApiConfigured();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [signingOutAll, setSigningOutAll] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const strength = getPasswordStrength(newPassword);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (hasPassword && !currentPassword) {
      setError("Enter your current password.");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    if (!liveApi) {
      toast.error("API is not configured.");
      return;
    }

    setSubmitting(true);
    try {
      const token = await getValidAccessToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await commerceApi.changePassword(
        {
          ...(hasPassword ? { currentPassword } : {}),
          newPassword,
        },
        token
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      const msg = res?.message || "Password updated successfully.";
      setSuccess(msg);
      toast.success(msg);
      if (res?.user) onPasswordChanged?.(res.user);
    } catch (err) {
      setError(err?.message || "Could not update password.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOutAll() {
    if (!liveApi) return;
    setSigningOutAll(true);
    try {
      const token = await getValidAccessToken();
      if (token) {
        await commerceApi.logoutAllSessions(token);
      }
      await logout();
      toast.success("Signed out on all devices.");
      router.replace("/login");
    } catch (err) {
      toast.error(err?.message || "Could not sign out all devices.");
      setSigningOutAll(false);
    }
  }

  return (
    <div className={cn("space-y-5", className)}>
      <form
        onSubmit={handleSubmit}
        className="overflow-hidden rounded-2xl border border-[#E3EAF4] bg-white shadow-[0_2px_12px_-6px_rgba(13,26,61,0.06)]"
      >
        <div className="flex items-center gap-2.5 border-b border-[#E8EEF5] bg-[#F8FAFC] px-5 py-4 sm:px-6">
          <KeyRound className="size-4 text-[#0D1A3D]" aria-hidden="true" />
          <div>
            <h2 className="font-display text-sm font-semibold text-[#0D1A3D]">
              {hasPassword ? "Change Password" : "Set Account Password"}
            </h2>
            <p className="text-[11.5px] text-[#64748B]">
              {hasPassword
                ? "Use at least 6 characters. Mix letters and numbers for stronger security."
                : "Your account currently signs in with Google. Add a password to sign in with email too."}
            </p>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {error && (
            <FormAlert variant="error" message={error} onClose={() => setError("")} />
          )}
          {success && (
            <FormAlert variant="success" message={success} onClose={() => setSuccess("")} />
          )}

          {hasPassword && (
            <FormField id="pw-current" label="Current password" required>
              <div className="relative">
                <Input
                  id="pw-current"
                  type={showCurrent ? "text" : "password"}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((s) => !s)}
                  aria-label={showCurrent ? "Hide current password" : "Show current password"}
                  className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-[#0D1A3D]"
                >
                  {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </FormField>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="pw-new" label="New password" required>
              <div className="relative">
                <Input
                  id="pw-new"
                  type={showNew ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew((s) => !s)}
                  aria-label={showNew ? "Hide new password" : "Show new password"}
                  className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-[#0D1A3D]"
                >
                  {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </FormField>

            <FormField id="pw-confirm" label="Confirm new password" required>
              <Input
                id="pw-confirm"
                type={showNew ? "text" : "password"}
                autoComplete="new-password"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
              />
            </FormField>
          </div>

          {newPassword && (
            <div className="space-y-1.5">
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <span
                    key={step}
                    className={cn(
                      "h-1.5 rounded-full transition-colors",
                      strength.score >= step ? strength.barClass : "bg-gray-200"
                    )}
                  />
                ))}
              </div>
              <p className="text-[11px] font-medium text-[#64748B]">
                Password strength:{" "}
                <span className="font-semibold text-[#0D1A3D]">{strength.label}</span>
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F7] pt-4">
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[#64748B] underline-offset-4 hover:text-[#0D1A3D] hover:underline"
            >
              Forgot your password?
            </Link>
            <Button
              type="submit"
              disabled={submitting}
              shape="pill"
              className="h-10 px-6 text-xs font-semibold normal-case tracking-normal"
            >
              {submitting
                ? "Updating..."
                : hasPassword
                  ? "Update password"
                  : "Set password"}
            </Button>
          </div>
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E3EAF4] bg-white p-5 shadow-[0_1px_3px_rgba(13,26,61,0.03)] sm:px-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <LogOut className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="font-display text-sm font-semibold text-[#0D1A3D]">
              Active Sessions
            </h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Signed in on a shared phone or laptop? Sign out of every device at once.
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={signingOutAll}
          onClick={() => void handleSignOutAll()}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:opacity-50"
        >
          <LogOut className="size-3.5" aria-hidden="true" />
          <span>{signingOutAll ? "Signing out..." : "Sign out all devices"}</span>
        </button>
      </div>
    </div>
  );
}

export function RoleTierCard({ role, user, className = "" }) {
  const effectiveRole = role || user?.role || "retail";
  const meta = getRoleVisual(effectiveRole);
  const Icon = meta.icon;
  const isDarkCard = effectiveRole === "admin" || effectiveRole === "premium_wholesale";

  const premiumWhatsappHref = `${STORE_INFO.whatsapp}?text=${encodeURIComponent(
    `Hello Humaiddan Stores, I'm interested in upgrading my account (${user?.email || user?.name || "Distributor"}) to Premium Distributor tier.`
  )}`;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-5 shadow-[0_6px_24px_-14px_rgba(13,26,61,0.22)] sm:p-6",
        meta.cardToneClass,
        className
      )}
    >
      {isDarkCard && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 size-40 rounded-full bg-[#EAD08B]/12 blur-2xl"
        />
      )}

      <div className="relative flex items-start justify-between gap-3">
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl",
            isDarkCard
              ? "bg-white/10 text-[#EAD08B] ring-1 ring-inset ring-[#C9A24B]/35"
              : "bg-white text-[#0D1A3D] shadow-xs ring-1 ring-black/5"
          )}
        >
          <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
        </span>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.08em]",
            isDarkCard
              ? "bg-[#C9A24B]/20 text-[#EAD08B] ring-1 ring-inset ring-[#C9A24B]/40"
              : meta.badgeClass
          )}
        >
          {meta.shortLabel}
        </span>
      </div>

      <h3 className="relative mt-4 font-display text-lg font-semibold leading-tight">
        {meta.label}
      </h3>
      <p className={cn("relative mt-1.5 text-xs leading-relaxed", meta.subtextClass)}>
        {meta.description}
      </p>

      <ul className="relative mt-4 space-y-2 border-t pt-4 text-xs border-current/10">
        {meta.perks.map((perk) => (
          <li key={perk} className="flex items-start gap-2">
            <Check
              className={cn(
                "mt-0.5 size-3.5 shrink-0",
                isDarkCard ? "text-[#EAD08B]" : "text-emerald-600"
              )}
              strokeWidth={2.4}
              aria-hidden="true"
            />
            <span className={isDarkCard ? "text-white/90" : "text-[#334155]"}>
              {perk}
            </span>
          </li>
        ))}
      </ul>

      {effectiveRole === "retail" && (
        <Link
          href="/distributor/apply"
          className="relative mt-5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-[#0D1A3D] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#162857]"
        >
          <span>Upgrade to Distributor</span>
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      )}

      {effectiveRole === "wholesale" && (
        <a
          href={premiumWhatsappHref}
          target="_blank"
          rel="noreferrer"
          className="relative mt-5 inline-flex h-10 w-full items-center justify-center gap-2 rounded-full border border-[#BBF7D0] bg-[#F3FCF6] px-4 text-xs font-semibold text-[#166534] transition-colors hover:bg-[#E7F9EE]"
        >
          <WhatsAppIcon className="size-4" />
          <span>Ask about Premium Tier</span>
        </a>
      )}

      {effectiveRole === "premium_wholesale" && (
        <div className="relative mt-5 flex items-center gap-2 rounded-xl bg-white/8 px-3 py-2 text-[11.5px] font-medium text-[#EAD08B] ring-1 ring-inset ring-[#C9A24B]/30">
          <Crown className="size-3.5 shrink-0" aria-hidden="true" />
          <span>Active Premium Partner pricing</span>
        </div>
      )}
    </div>
  );
}
