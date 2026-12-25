"use client";

import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  BellRing,
  Check,
  Copy,
  Info,
  Landmark,
  Layers,
  Loader2,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { colorTokens } from "@/styles/colors";
import { STORE_INFO } from "@/lib/constants";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { CopyButton } from "@/components/shared/CopyButton";
import { DesignSystemTableShowcase } from "@/components/shared/DesignSystemTableShowcase";
import { EmptyState } from "@/components/shared/EmptyState";
import { UploadForm } from "@/components/shared/UploadForm";
import { WhatsAppIcon } from "@/components/shared/WhatsAppIcon";
import { BagQuantity } from "@/components/storefront/BagQuantity";
import { isApiConfigured } from "@/lib/api-client";
import { formatNaira } from "@/lib/format";
import { MAX_UPLOAD_BYTES, uploadCatalogImageToCloudinary } from "@/lib/upload-client";
import { useSessionStore } from "@/store/useSessionStore";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FileUploader, formatFileSize } from "@/components/ui/file-uploader";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { FormSuccessState } from "@/components/ui/form-success-state";
import { ImageUploader } from "@/components/ui/image-uploader";
import { Input, Textarea } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { PhoneInput } from "@/components/ui/phone-input";
import { RadioGroup } from "@/components/ui/radio-group";
import { RangeSlider } from "@/components/ui/range-slider";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { UploadProgress } from "@/components/ui/upload-progress";
import { KpiCard, StatusBadge } from "@/components/admin/AdminWidgets";

function SheetHeader({ title, sectionId }) {
  return (
    <div
      id={sectionId}
      className="relative flex scroll-mt-24 items-center bg-primary-900 px-6 py-7 text-white sm:px-10 sm:py-9"
    >
      {/* Signature Burgundy Corner Mark (inspired by reference guide) */}
      <div
        aria-hidden="true"
        className="absolute left-6 top-0 flex h-8 w-8 items-center justify-center bg-secondary-500 text-[10px] font-extrabold tracking-tight text-white sm:left-10"
      >
        HM
      </div>
      <h2 className="display-heading pt-4 text-[clamp(1.8rem,3.6vw,2.9rem)] tracking-[0.02em] text-white">
        {title}
      </h2>
    </div>
  );
}

function hexToRgb(hex) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
}

function SwatchButton({ name, hex, lightText = false }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(true);
      toast.success(`Copied ${name}: ${hex}`);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      toast.error("Could not copy color");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="group flex flex-col overflow-hidden border border-gray-300 bg-white text-left transition-transform hover:-translate-y-0.5 cursor-pointer"
    >
      <div
        className="relative flex h-16 w-full items-start justify-end p-2"
        style={{ backgroundColor: hex }}
      >
        <span
          className={`inline-flex h-6 w-6 items-center justify-center rounded-full opacity-0 transition-opacity group-hover:opacity-100 ${
            lightText ? "bg-white/20 text-white" : "bg-black/10 text-gray-900"
          }`}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
        </span>
      </div>
      <div className="px-2.5 py-2">
        <p className="text-[11px] font-bold text-gray-900">{name}</p>
        <p className="text-[10px] font-medium uppercase text-gray-600 tabular-nums">
          {hex}
        </p>
      </div>
    </button>
  );
}

const HEADING_SPECS = [
  { role: "Display Hero", font: "Plus Jakarta Sans", size: "5.4rem / 86px", lineHeight: "1.03", weight: "800", tracking: "-0.025em" },
  { role: "H1", font: "Plus Jakarta Sans", size: "4.0rem / 64px", lineHeight: "1.04", weight: "800", tracking: "-0.025em" },
  { role: "H2", font: "Plus Jakarta Sans", size: "3.0rem / 48px", lineHeight: "1.04", weight: "800", tracking: "-0.025em" },
  { role: "H3", font: "Plus Jakarta Sans", size: "1.75rem / 28px", lineHeight: "1.06", weight: "700", tracking: "-0.02em" },
  { role: "H4", font: "Plus Jakarta Sans", size: "1.25rem / 20px", lineHeight: "1.2", weight: "700", tracking: "-0.015em" },
  { role: "H5 / Label", font: "Inter", size: "0.68rem / 11px", lineHeight: "1.3", weight: "700", tracking: "0.14em" },
];

const BODY_SPECS = [
  { role: "Large", font: "Inter", size: "1.0625rem / 17px", lineHeight: "1.7", weight: "400", tracking: "0" },
  { role: "Standard", font: "Inter", size: "0.9375rem / 15px", lineHeight: "1.65", weight: "400", tracking: "0" },
  { role: "Small", font: "Inter", size: "0.875rem / 14px", lineHeight: "1.55", weight: "400", tracking: "0" },
  { role: "Caption", font: "Inter", size: "0.75rem / 12px", lineHeight: "1.45", weight: "500", tracking: "0.02em" },
];

const SPACING_SCALE = [
  { token: "space-2", px: "8px", className: "w-2" },
  { token: "space-4", px: "16px", className: "w-4" },
  { token: "space-6", px: "24px", className: "w-6" },
  { token: "space-8", px: "32px", className: "w-8" },
  { token: "space-12", px: "48px", className: "w-12" },
  { token: "space-16", px: "64px", className: "w-16" },
  { token: "space-24", px: "96px", className: "w-24" },
];

function CloudinaryUploadExample() {
  const getValidAccessToken = useSessionStore((state) => state.getValidAccessToken);
  const [image, setImage] = useState(null);
  const [progress, setProgress] = useState(null);
  const [uploaded, setUploaded] = useState(null);
  const [error, setError] = useState("");
  const apiConfigured = isApiConfigured();

  async function handleSubmit(event) {
    event.preventDefault();
    if (!image || progress !== null || !apiConfigured) return;
    setError("");
    setUploaded(null);
    setProgress(0);
    try {
      const accessToken = await getValidAccessToken();
      if (!accessToken) throw new Error("Sign in as an admin or staff member to upload.");
      const result = await uploadCatalogImageToCloudinary(image.file, {
        accessToken,
        onProgress: setProgress,
      });
      if (!result.publicId || !result.secureUrl || result.format !== "webp") {
        throw new Error("The API did not return a confirmed Cloudinary WebP asset.");
      }
      setUploaded(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setProgress(null);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <fieldset disabled={progress !== null} className="space-y-3">
        <ImageUploader
          id="ds-img-up"
          label="Live Cloudinary upload"
          hint="Compressed to WebP by the API"
          maxSizeMB={MAX_UPLOAD_BYTES / 1024 ** 2}
          compress={false}
          value={image}
          onChange={(next) => {
            setImage(next);
            setUploaded(null);
            setError("");
          }}
        />
        <p className="text-xs leading-relaxed text-gray-600">
          Requires an admin or staff session. Use a test image: this creates a public
          Cloudinary asset, but does not add it to a product.
        </p>
        <Button type="submit" size="sm" disabled={!image || !apiConfigured || progress !== null || !!uploaded}>
          Upload to Cloudinary
        </Button>
      </fieldset>
      {progress !== null && <UploadProgress label="Cloudinary image upload" value={progress} />}
      {!apiConfigured && (
        <FormAlert variant="info" title="API not configured" message="Set NEXT_PUBLIC_API_URL to use the live upload." />
      )}
      {error && <FormAlert title="Upload not confirmed" message={error} />}
      {uploaded && (
        <FormAlert variant="success" title="Cloudinary upload confirmed">
          <p>WebP · {formatFileSize(uploaded.originalBytes)} original → {formatFileSize(uploaded.bytes)} uploaded</p>
          <a href={uploaded.secureUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            Open the uploaded asset
          </a>
        </FormAlert>
      )}
    </form>
  );
}

export function DesignSystemView() {
  const [dsChecked, setDsChecked] = useState(true);
  const [dsState, setDsState] = useState("Lagos");
  const [dsDate, setDsDate] = useState(null);
  const [dsSwitch, setDsSwitch] = useState(true);
  const [dsRadioCard, setDsRadioCard] = useState("standard");
  const [dsRadioPill, setDsRadioPill] = useState("retail");
  const [dsBudget, setDsBudget] = useState(250000);
  const [dsFile, setDsFile] = useState(null);
  const [dsQtyDefault, setDsQtyDefault] = useState(2);
  const [dsQtyEditorial, setDsQtyEditorial] = useState(1);
  const [dsSearch, setDsSearch] = useState("");
  const [dsPromo, setDsPromo] = useState("");
  const scaleGroups = [
    { label: "Primary · Deep Royal Navy", prefix: "primary", ramp: colorTokens.primary, darkFrom: 400 },
    { label: "Secondary · Burgundy Red", prefix: "secondary", ramp: colorTokens.secondary, darkFrom: 400 },
    { label: "Accent · Champagne Gold", prefix: "accent", ramp: colorTokens.accent, darkFrom: 600 },
    { label: "Neutral · Warm Gray", prefix: "gray", ramp: colorTokens.gray, darkFrom: 500 },
  ];

  const semanticGroups = [
    { label: "Success", prefix: "success", ramp: colorTokens.success },
    { label: "Warning", prefix: "warning", ramp: colorTokens.warning },
    { label: "Error", prefix: "error", ramp: colorTokens.error },
    { label: "Info", prefix: "info", ramp: colorTokens.info },
  ];

  return (
    <div className="min-h-screen bg-gray-200 text-gray-900">
      {/* Slim Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-gray-300 bg-white">
        <div className="site-container flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo href="/" imgClassName="h-9 w-auto" />
            <span className="hidden h-5 w-px bg-gray-300 sm:inline-block" />
            <span className="hidden text-[11px] font-bold uppercase tracking-[0.16em] text-primary-500 sm:inline">
              Design System · v1.0
            </span>
          </div>
          <nav className="hidden items-center gap-5 text-[11px] font-bold uppercase tracking-[0.12em] text-gray-600 lg:flex">
            <a href="#colors" className="hover:text-primary-500">Colors</a>
            <a href="#typography" className="hover:text-primary-500">Typography</a>
            <a href="#elements" className="hover:text-primary-500">Content</a>
            <a href="#buttons" className="hover:text-primary-500">Forms</a>
            <a href="#toasts" className="hover:text-primary-500">Toasts</a>
            <a href="#components" className="hover:text-primary-500">Components</a>
            <a href="#tables" className="hover:text-primary-500">Tables</a>
            <a href="#cards" className="hover:text-primary-500">Cards</a>
            <a href="#layout" className="hover:text-primary-500">Layout</a>
          </nav>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-primary-500 hover:text-secondary-500"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </Link>
        </div>
      </header>

      <main className="site-container space-y-12 py-12 md:space-16 md:py-16">
        {/* SHEET 01: BRAND GUIDE COVER */}
        <section className="relative overflow-hidden bg-primary-950 p-8 text-white shadow-2xl shadow-primary-950/20 sm:p-14 lg:p-20">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-0 h-2 w-40 bg-secondary-500"
          />
          <div className="grid gap-12 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div>
              <div className="inline-flex rounded-lg bg-white px-6 py-4">
                <BrandLogo href={null} imgClassName="h-12 w-auto sm:h-14" />
              </div>
              <h1 className="display-heading mt-10 text-[clamp(2.8rem,6vw,5.2rem)] leading-[0.98] text-white">
                BRAND
                <br />
                <span className="display-italic text-error-500">GUIDE.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-white/80">
                Official visual identity, colour token system (v1.0), typography
                scales, and interface standards for {STORE_INFO.name}.
              </p>
            </div>

            <div className="border-t border-white/15 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-accent-200">
                Contents
              </p>
              <ol className="mt-4 space-y-2.5 text-sm text-white/82">
                <li><a href="#colors" className="hover:text-white">01 · Color System &amp; Usage</a></li>
                <li><a href="#typography" className="hover:text-white">02 · Typography &amp; Scale</a></li>
                <li><a href="#elements" className="hover:text-white">03 · Content Elements &amp; Imagery</a></li>
                <li><a href="#buttons" className="hover:text-white">04 · Buttons &amp; Form Controls</a></li>
                <li><a href="#cards" className="hover:text-white">05 · Cards, Badges &amp; Status</a></li>
                <li><a href="#layout" className="hover:text-white">06 · Spacing, Radii &amp; Icons</a></li>
              </ol>
            </div>
          </div>
        </section>

        {/* SHEET 02: COLORS (Inspired directly by the centerpiece poster!) */}
        <section className="overflow-hidden bg-white shadow-xl shadow-primary-950/10">
          <SheetHeader sectionId="colors" title="COLORS" />

          {/* Monumental Vertical Color Blocks */}
          <div className="grid min-h-[340px] grid-cols-1 md:grid-cols-3">
            <div className="flex flex-col justify-between bg-primary-500 p-8 text-white">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-white/80">
                01 Primary · Navy
              </span>
              <div className="mt-16 space-y-1 text-xs tabular-nums">
                <p className="font-display text-2xl font-extrabold">Deep Royal Navy</p>
                <p className="text-white/85">HEX: {colorTokens.primary[500]}</p>
                <p className="text-white/75">RGB: {hexToRgb(colorTokens.primary[500])}</p>
              </div>
            </div>

            <div className="flex flex-col justify-between bg-secondary-500 p-8 text-white">
              <span className="text-xs font-bold uppercase tracking-[0.16em] text-white/85">
                02 Secondary · Burgundy
              </span>
              <div className="mt-16 space-y-1 text-xs tabular-nums">
                <p className="font-display text-2xl font-extrabold">Burgundy Red</p>
                <p className="text-white/90">HEX: {colorTokens.secondary[500]}</p>
                <p className="text-white/80">RGB: {hexToRgb(colorTokens.secondary[500])}</p>
              </div>
            </div>

            <div className="grid grid-rows-3">
              <div className="flex items-center justify-between bg-gray-900 px-8 py-5 text-white">
                <span className="text-xs font-bold uppercase tracking-[0.14em]">03 Gray Dark</span>
                <span className="text-xs tabular-nums text-white/80">{colorTokens.gray[900]}</span>
              </div>
              <div className="flex items-center justify-between bg-gray-300 px-8 py-5 text-gray-900">
                <span className="text-xs font-bold uppercase tracking-[0.14em]">04 Gray Medium</span>
                <span className="text-xs tabular-nums text-gray-700">{colorTokens.gray[300]}</span>
              </div>
              <div className="flex items-center justify-between bg-accent-500 px-8 py-5 text-primary-950">
                <span className="text-xs font-bold uppercase tracking-[0.14em]">05 Champagne Gold</span>
                <span className="text-xs tabular-nums font-semibold">{colorTokens.accent[500]}</span>
              </div>
            </div>
          </div>

          {/* Color Usage Guidance */}
          <div className="grid gap-8 border-t border-gray-300 p-8 sm:p-10 md:grid-cols-2 lg:grid-cols-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-primary-500">
                01 Primary
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Dominant brand color used for headers, primary buttons, footer, and high-trust anchor sections.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-secondary-500">
                02 Secondary
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Reserved for focal italic words, sale badges, hover underlines, and subtle brand accents.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-accent-800">
                03 Accent Gold
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Used sparingly for thin architectural hairlines, micro dots, and elevated highlights.
              </p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-gray-900">
                04 Warm Neutrals
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                Form the canvas (
                <span className="font-semibold text-gray-900">white</span>,{" "}
                <span className="font-semibold text-gray-900">gray-100</span>,{" "}
                <span className="font-semibold text-gray-900">gray-200</span>) so
                photography carries the mood.
              </p>
            </div>
          </div>

          {/* Full Click-to-Copy Shade Ramps */}
          <div className="space-y-8 border-t border-gray-300 bg-gray-100 p-8 sm:p-10">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <h3 className="font-display text-lg font-extrabold uppercase text-primary-500">
                Official v1.0 Token Scales
              </h3>
              <p className="text-xs text-gray-600">Click any swatch to copy hex</p>
            </div>

            {scaleGroups.map((group) => (
              <div key={group.prefix}>
                <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-gray-700">
                  {group.label}
                </p>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11">
                  {Object.entries(group.ramp).map(([step, hex]) => (
                    <SwatchButton
                      key={step}
                      name={`${group.prefix}-${step}`}
                      hex={hex}
                      lightText={Number(step) >= group.darkFrom}
                    />
                  ))}
                </div>
              </div>
            ))}

            <div className="grid gap-6 pt-4 md:grid-cols-2">
              {semanticGroups.map((group) => (
                <div key={group.prefix}>
                  <p className="mb-3 text-xs font-bold uppercase tracking-[0.12em] text-gray-700">
                    {group.label}
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {["50", "100", "300", "500", "700"].map((step) => (
                      <SwatchButton
                        key={step}
                        name={`${group.prefix}-${step}`}
                        hex={group.ramp[step]}
                        lightText={Number(step) >= 500}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* SHEET 03: TYPOGRAPHY (Exact clean table + live sample rhythm!) */}
        <section className="overflow-hidden bg-white shadow-xl shadow-primary-950/10">
          <SheetHeader sectionId="typography" title="TYPOGRAPHY" />
          <div className="space-y-12 p-8 sm:p-10">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-primary-500">
                Headings
              </h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs tabular-nums">
                  <thead className="border-b border-gray-900 uppercase tracking-[0.1em] text-gray-600">
                    <tr>
                      <th className="py-3">Type</th>
                      <th className="py-3">Font</th>
                      <th className="py-3">Size</th>
                      <th className="py-3">Line Height</th>
                      <th className="py-3">Weight</th>
                      <th className="py-3">Tracking</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 text-gray-900">
                    {HEADING_SPECS.map((row) => (
                      <tr key={row.role}>
                        <td className="py-3 font-bold">{row.role}</td>
                        <td className="py-3 text-gray-600">{row.font}</td>
                        <td className="py-3">{row.size}</td>
                        <td className="py-3">{row.lineHeight}</td>
                        <td className="py-3">{row.weight}</td>
                        <td className="py-3">{row.tracking}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-[0.16em] text-primary-500">
                Paragraphs
              </h3>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs tabular-nums">
                  <thead className="border-b border-gray-900 uppercase tracking-[0.1em] text-gray-600">
                    <tr>
                      <th className="py-3">Type</th>
                      <th className="py-3">Font</th>
                      <th className="py-3">Size</th>
                      <th className="py-3">Line Height</th>
                      <th className="py-3">Weight</th>
                      <th className="py-3">Tracking</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 text-gray-900">
                    {BODY_SPECS.map((row) => (
                      <tr key={row.role}>
                        <td className="py-3 font-bold">{row.role}</td>
                        <td className="py-3 text-gray-600">{row.font}</td>
                        <td className="py-3">{row.size}</td>
                        <td className="py-3">{row.lineHeight}</td>
                        <td className="py-3">{row.weight}</td>
                        <td className="py-3">{row.tracking}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="border-t border-gray-300 pt-10">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gray-600">
                Samples
              </p>
              <div className="mt-5 space-y-3 text-primary-500">
                <p className="display-heading text-[clamp(2.4rem,5.2vw,4.5rem)]">
                  GREAT QUALITY.{" "}
                  <span className="display-italic text-secondary-500">
                    BEST PRICES.
                  </span>
                </p>
                <p className="display-heading text-3xl sm:text-4xl">H1 HEADING</p>
                <p className="display-heading text-2xl sm:text-3xl">H2 HEADING</p>
                <p className="font-display text-xl font-bold">H3 Heading Title</p>
                <p className="font-display text-base font-bold">H4 Subheading</p>
                <p className="max-w-2xl text-sm leading-relaxed text-gray-600">
                  Body copy uses Inter with clean line spacing and tabular numerals
                  for Nigerian Naira prices (₦18,500 · ₦424,000), SKUs, and order IDs.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SHEET 04: CONTENT ELEMENTS & PHOTOGRAPHY */}
        <section className="overflow-hidden bg-white shadow-xl shadow-primary-950/10">
          <SheetHeader sectionId="elements" title="CONTENT ELEMENTS" />
          <div className="grid gap-12 p-8 sm:p-10 lg:grid-cols-2">
            {/* Image with Burgundy Outline (directly echoing reference sheet) */}
            <div>
              <h3 className="display-heading text-lg text-primary-500">
                Image with Burgundy Outline
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Editorial feature imagery can carry a crisp offset border in{" "}
                <code className="bg-gray-200 px-1.5 py-0.5 text-xs text-secondary-500">
                  secondary-500
                </code>{" "}
                or subtle{" "}
                <code className="bg-gray-200 px-1.5 py-0.5 text-xs text-accent-800">
                  accent-500
                </code>{" "}
                for quiet depth.
              </p>
              <div className="relative mt-6 max-w-sm">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-4 -right-4 h-full w-full border-2 border-secondary-500"
                />
                <div className="relative aspect-[4/5] overflow-hidden bg-gray-200">
                  <Image
                    src="/images/split-editorial.jpg"
                    alt="Tailored navy blazer and burgundy handbag"
                    fill
                    className="object-cover"
                  />
                </div>
              </div>
            </div>

            {/* Scrim & Photography Rules */}
            <div>
              <h3 className="display-heading text-lg text-primary-500">
                Photography Direction
              </h3>
              <p className="mt-2 text-sm text-gray-600">
                Cohesive headless dress forms and studio still lifes with zero
                human faces. Deep navy directional scrims guarantee legible white
                typography on cards and banners.
              </p>
              <div className="relative mt-6 aspect-[4/5] max-w-sm overflow-hidden bg-gray-200">
                <Image
                  src="/images/cat-kids-wear.jpg"
                  alt="Headless kids dress forms"
                  fill
                  className="object-cover object-top"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-primary-950/88 via-primary-900/20 to-transparent"
                />
                <div className="absolute left-5 top-5">
                  <span className="inline-flex rounded-full bg-white px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-primary-500">
                    Top Focus
                  </span>
                </div>
                <div className="absolute bottom-6 left-6 text-white">
                  <p className="display-heading text-2xl">
                    KIDS&apos; <span className="display-italic">WEAR.</span>
                  </p>
                  <p className="mt-1 text-xs text-white/85">
                    Overlay gradient: primary-950/88 to transparent.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SHEET 05: BUTTONS & FORM CONTROLS */}
        <section className="overflow-hidden bg-white shadow-xl shadow-primary-950/10">
          <SheetHeader sectionId="buttons" title="BUTTONS & FORMS" />
          <div className="space-y-14 p-6 sm:p-10">
            {/* 01 Buttons & Core Inputs */}
            <div className="grid gap-10 lg:grid-cols-2">
              <div className="space-y-6">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                    01 · Buttons
                  </p>
                  <h3 className="mt-1 font-display text-lg font-extrabold text-primary-500">
                    Button Variants
                  </h3>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Button shape="rounded">Primary Navy</Button>
                  <Button variant="secondary" shape="rounded">Secondary Burgundy</Button>
                  <Button variant="outline" shape="rounded">Outline Navy</Button>
                  <Button variant="subtle" shape="rounded">Subtle Neutral</Button>
                  <Button variant="ghost" shape="rounded">Ghost</Button>
                </div>
                <div className="flex flex-wrap gap-3 rounded-xl bg-primary-950 p-6">
                  <Button shape="rounded" className="bg-white text-primary-500 hover:bg-primary-50">
                    Hero Primary
                  </Button>
                  <Button variant="outlineLight" shape="rounded">Hero Outline</Button>
                  <Button shape="pill" className="bg-white text-primary-500 hover:bg-primary-50">
                    Pill Action
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="sm" shape="rounded">Small</Button>
                  <Button size="default" shape="rounded">Default</Button>
                  <Button size="lg" shape="rounded">Large</Button>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                    02 · Core Inputs &amp; Custom Select
                  </p>
                  <h3 className="mt-1 font-display text-lg font-extrabold text-primary-500">
                    Standard Form Fields
                  </h3>
                </div>
                <FormField id="ds-name" label="Full Name" required hint="As on delivery note">
                  <Input id="ds-name" leftIcon={User} placeholder="e.g. Amina Bello" />
                </FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="ds-phone" label="Phone number" required>
                    <PhoneInput id="ds-phone" placeholder="e.g. +234 906 465 7602" />
                  </FormField>
                  <FormField id="ds-alt-phone" label="Alternative phone number" hint="Optional">
                    <PhoneInput id="ds-alt-phone" placeholder="e.g. +234 802 123 4567" />
                  </FormField>
                </div>
                <FormField id="ds-state" label="State (Radix Select)" required>
                  <Select
                    id="ds-state"
                    value={dsState}
                    onValueChange={setDsState}
                    leftIcon={MapPin}
                    options={[
                      { value: "Lagos", label: "Lagos", description: "Next-day dispatch available" },
                      { value: "Abuja (FCT)", label: "Abuja (FCT)", description: "2 to 3 business days" },
                      { value: "Rivers", label: "Rivers", description: "Port Harcourt hub" },
                      { value: "Kano", label: "Kano", description: "Northern hub" },
                      { value: "Oyo", label: "Oyo", description: "Ibadan hub" },
                    ]}
                  />
                </FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="ds-search" label="Search Input">
                    <Input
                      id="ds-search"
                      leftIcon={Search}
                      value={dsSearch}
                      onChange={(e) => setDsSearch(e.target.value)}
                      placeholder="Search products or SKU..."
                    />
                  </FormField>
                  <FormField id="ds-promo" label="Promo Code Input">
                    <div className="flex gap-2">
                      <Input
                        id="ds-promo"
                        leftIcon={Tag}
                        value={dsPromo}
                        onChange={(e) => setDsPromo(e.target.value)}
                        placeholder="WELCOME10"
                        className="uppercase"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        shape="rounded"
                        className="h-11 shrink-0"
                        onClick={() =>
                          dsPromo.trim()
                            ? toast.success(`Applied code ${dsPromo.trim().toUpperCase()}`)
                            : toast.error("Enter a promo code.")
                        }
                      >
                        Apply
                      </Button>
                    </div>
                  </FormField>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="ds-pass" label="Password" required>
                    <PasswordInput id="ds-pass" defaultValue="humaiddan2026" />
                  </FormField>
                  <FormField id="ds-date" label="Preferred Delivery Date" hint="Popover calendar">
                    <DatePicker
                      id="ds-date"
                      value={dsDate}
                      onChange={setDsDate}
                      minDate={new Date()}
                      placeholder="Pick a date"
                    />
                  </FormField>
                </div>
                <FormField
                  id="ds-err"
                  label="Email Address"
                  required
                  error="Enter a valid email address."
                >
                  <Input
                    id="ds-err"
                    type="email"
                    leftIcon={Mail}
                    defaultValue="invalid-email"
                    error
                  />
                </FormField>
                <FormField id="ds-disabled" label="Reference Code" hint="Read-only">
                  <Input id="ds-disabled" value="HMD-2026-8651" readOnly disabled />
                </FormField>
              </div>
            </div>

            {/* 03 Choices, Toggles, Range & Dark Surface */}
            <div className="grid gap-10 border-t border-gray-200 pt-10 lg:grid-cols-2">
              <div className="space-y-6">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                    03 · Choices &amp; Controls
                  </p>
                  <h3 className="mt-1 font-display text-lg font-extrabold text-primary-500">
                    Radio, Switch, Checkbox &amp; Range
                  </h3>
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-700">Customer Type (Pills)</p>
                  <RadioGroup
                    variant="pills"
                    label="Customer type"
                    value={dsRadioPill}
                    onChange={setDsRadioPill}
                    options={[
                      { value: "retail", label: "Bundle (10 pcs)" },
                      { value: "wholesale", label: "Wholesale (MOQ)" },
                      { value: "distributor", label: "Distributor" },
                    ]}
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-gray-700">Delivery Option (Cards)</p>
                  <RadioGroup
                    label="Delivery option"
                    value={dsRadioCard}
                    onChange={setDsRadioCard}
                    options={[
                      {
                        value: "standard",
                        label: "Standard Delivery",
                        description: "2 to 5 business days across Nigeria",
                        meta: "Free",
                        icon: Truck,
                      },
                      {
                        value: "express",
                        label: "Express Dispatch",
                        description: "Next-day Lagos and priority interstate",
                        meta: "₦6,000",
                        icon: ShieldCheck,
                      },
                    ]}
                  />
                </div>
                <RangeSlider
                  id="ds-budget"
                  label="Monthly Order Budget"
                  min={50000}
                  max={1500000}
                  step={25000}
                  value={dsBudget}
                  onChange={setDsBudget}
                  formatValue={(v) => formatNaira(v)}
                />
              </div>

              <div className="space-y-6">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                    04 · Textarea, Switch &amp; Alerts
                  </p>
                  <h3 className="mt-1 font-display text-lg font-extrabold text-primary-500">
                    Notes, Toggles &amp; Feedback
                  </h3>
                </div>
                <FormField id="ds-area" label="Delivery Instructions" hint="Optional">
                  <Textarea id="ds-area" rows={3} placeholder="Add landmark or packaging notes." />
                </FormField>
                <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-4">
                  <Switch
                    id="ds-switch"
                    checked={dsSwitch}
                    onCheckedChange={setDsSwitch}
                    label="Wholesale restock alerts"
                    description="Receive notifications when bulk stock lands."
                  />
                  <div className="border-t border-gray-200 pt-4">
                    <Checkbox
                      id="ds-check"
                      checked={dsChecked}
                      onChange={setDsChecked}
                      label="Register as a wholesale distributor"
                      description="Applies MOQ tier pricing after approval."
                    />
                  </div>
                </div>
                <div className="rounded-xl bg-primary-950 p-5">
                  <FormField id="ds-dark" label="Dark Tone Input" tone="dark" hint="For navy bands">
                    <Input
                      id="ds-dark"
                      tone="dark"
                      leftIcon={Mail}
                      placeholder="you@example.com"
                    />
                  </FormField>
                </div>
                <div className="grid gap-3">
                  <FormAlert variant="info" title="Lagos Dispatch Delivery">
                    Rider fee is set by the delivery app and paid directly to the rider.
                  </FormAlert>
                  <FormAlert variant="success" title="Saved Successfully">
                    Your delivery details were updated.
                  </FormAlert>
                  <FormAlert variant="warning" title="Park Delivery Schedule">
                    Park deliveries leave Lagos on Tuesdays and Fridays only.
                  </FormAlert>
                  <FormAlert variant="error" title="Submission Error">
                    Check the highlighted fields and try again.
                  </FormAlert>
                </div>
              </div>
            </div>

            {/* 05 Upload Primitives & Complete Live Upload Form */}
            <div className="space-y-8 border-t border-gray-200 pt-10">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                  05 · Uploaders &amp; Upload Form
                </p>
                <h3 className="mt-1 font-display text-lg font-extrabold text-primary-500">
                  Drag-and-Drop Image, File &amp; Complete Document Upload Form
                </h3>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <CloudinaryUploadExample />
                <div className="space-y-5">
                  <FileUploader
                    id="ds-file-up"
                    label="Attachment Dropzone"
                    hint="Drag & drop or click"
                    value={dsFile}
                    onChange={setDsFile}
                  />
                  <div className="rounded-xl border border-gray-200 bg-gray-50">
                    <FormSuccessState
                      eyebrow="Confirmed"
                      title="Order Received"
                      message="Classic reusable success state for contact, wholesale, upload, and checkout forms."
                      reference="HMD-2026-DEMO"
                      className="py-6 sm:py-7"
                    />
                  </div>
                </div>
              </div>

              <UploadForm defaultReference="HMD-2026-8651" />
            </div>
          </div>
        </section>

        {/* SHEET 06: TOASTS & NOTIFICATIONS */}
        <section className="overflow-hidden bg-white shadow-xl shadow-primary-950/10">
          <SheetHeader sectionId="toasts" title="TOASTS & ALERTS" />
          <div className="space-y-10 p-8 sm:p-10">
            <div>
              <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                01 · Centered Contextual Toasts (Top-Center)
              </p>
              <h3 className="mt-1 font-display text-lg font-extrabold text-primary-500">
                Interactive Triggers
              </h3>
              <p className="mt-1 max-w-2xl text-sm text-gray-600">
                Click any button below to fire the live centered toast at the top of the viewport. Hover a toast to pause its 4s countdown bar.
              </p>
              <div className="mt-5 flex flex-wrap gap-2.5">
                <Button
                  size="sm"
                  shape="rounded"
                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                  onClick={() =>
                    toast.success("Order placed!", {
                      description: "Reference HMD-2026-4812 has been received.",
                    })
                  }
                >
                  <Check className="size-3.5" />
                  <span>Success Toast</span>
                </Button>
                <Button
                  size="sm"
                  shape="rounded"
                  className="bg-rose-600 text-white hover:bg-rose-700"
                  onClick={() =>
                    toast.error("Promo code expired", {
                      description: "This code is no longer active for your cart.",
                    })
                  }
                >
                  <X className="size-3.5" />
                  <span>Error Toast</span>
                </Button>
                <Button
                  size="sm"
                  shape="rounded"
                  className="bg-amber-500 text-white hover:bg-amber-600"
                  onClick={() =>
                    toast.warning("Tuesdays & Fridays only", {
                      description: "Interstate park deliveries leave twice a week.",
                    })
                  }
                >
                  <AlertTriangle className="size-3.5" />
                  <span>Warning Toast</span>
                </Button>
                <Button
                  size="sm"
                  shape="rounded"
                  className="bg-sky-600 text-white hover:bg-sky-700"
                  onClick={() =>
                    toast.info("Delivery fee separate", {
                      description: "Rider fee is confirmed before dispatch.",
                    })
                  }
                >
                  <Info className="size-3.5" />
                  <span>Info Toast</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  shape="rounded"
                  onClick={() => {
                    const id = toast.loading("Uploading receipt…", {
                      description: "Please keep this tab open.",
                    });
                    window.setTimeout(() => {
                      toast.success("Receipt uploaded", {
                        id,
                        description: "Your payment proof is ready for review.",
                      });
                    }, 1800);
                  }}
                >
                  <Loader2 className="size-3.5" />
                  <span>Loading → Success</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  shape="rounded"
                  onClick={() =>
                    toast.success("Removed Ladies Silk Scarf", {
                      description: "1 item removed from your cart.",
                      action: {
                        label: "Undo",
                        onClick: () => toast.info("Restored to your cart"),
                      },
                    })
                  }
                >
                  <BellRing className="size-3.5" />
                  <span>Action / Undo</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  shape="rounded"
                  onClick={() =>
                    toast.promise(
                      new Promise((resolve) => window.setTimeout(resolve, 1400)),
                      {
                        loading: "Checking promo code…",
                        success: "WELCOME10 applied (10% off)",
                        error: "Could not validate code",
                      },
                    )
                  }
                >
                  <span>Promise Flow</span>
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  shape="rounded"
                  onClick={() => toast.dismiss()}
                >
                  Dismiss All
                </Button>
              </div>
            </div>

            <div>
              <p className="mb-4 text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                02 · Static Visual Specimens
              </p>
              <div className="grid gap-4 rounded-2xl border border-gray-200 bg-[#F7F6F3] p-5 sm:p-7 md:grid-cols-2">
                {[
                  {
                    variant: "success",
                    title: "Order placed!",
                    desc: "Reference HMD-2026-4812 has been received.",
                    card: "border-[#a7f3d0] bg-[#ecfdf5] text-[#064e3b]",
                    descColor: "text-[#047857]",
                    bar: "bg-[#10b981]",
                    iconWrap: "bg-emerald-600 text-white",
                    closeWrap: "bg-emerald-600/10 text-emerald-700",
                    Icon: Check,
                  },
                  {
                    variant: "error",
                    title: "Promo code expired",
                    desc: "This code is no longer active for your cart.",
                    card: "border-[#fecaca] bg-[#fef2f2] text-[#7f1d1d]",
                    descColor: "text-[#b91c1c]",
                    bar: "bg-[#ef4444]",
                    iconWrap: "bg-rose-600 text-white",
                    closeWrap: "bg-rose-600/10 text-rose-700",
                    Icon: X,
                  },
                  {
                    variant: "warning",
                    title: "Tuesdays & Fridays only",
                    desc: "Interstate park deliveries leave twice a week.",
                    card: "border-[#fde68a] bg-[#fffbeb] text-[#78350f]",
                    descColor: "text-[#b45309]",
                    bar: "bg-[#f59e0b]",
                    iconWrap: "bg-amber-500 text-white",
                    closeWrap: "bg-amber-600/10 text-amber-700",
                    Icon: AlertTriangle,
                  },
                  {
                    variant: "info",
                    title: "Delivery fee separate",
                    desc: "Rider fee is confirmed before dispatch.",
                    card: "border-[#bae6fd] bg-[#f0f9ff] text-[#0c4a6e]",
                    descColor: "text-[#0369a1]",
                    bar: "bg-[#0ea5e9]",
                    iconWrap: "bg-sky-600 text-white",
                    closeWrap: "bg-sky-600/10 text-sky-700",
                    Icon: Info,
                  },
                  {
                    variant: "loading",
                    title: "Uploading receipt…",
                    desc: "Please keep this tab open while we save proof.",
                    card: "border-slate-200 bg-white text-slate-900",
                    descColor: "text-slate-600",
                    bar: "bg-transparent",
                    iconWrap: "bg-primary-500/12 text-primary-600 ring-1 ring-primary-500/20",
                    closeWrap: "bg-slate-900/5 text-slate-500",
                    Icon: Loader2,
                    spin: true,
                  },
                  {
                    variant: "action",
                    title: "Removed Ladies Silk Scarf",
                    desc: "1 item removed from your cart.",
                    card: "border-[#a7f3d0] bg-[#ecfdf5] text-[#064e3b]",
                    descColor: "text-[#047857]",
                    bar: "bg-[#10b981]",
                    iconWrap: "bg-emerald-600 text-white",
                    closeWrap: "bg-emerald-600/10 text-emerald-700",
                    Icon: Check,
                    actionLabel: "Undo",
                  },
                ].map((spec) => (
                  <div
                    key={spec.variant}
                    className={`relative flex items-center gap-3 overflow-hidden rounded-2xl border px-3.5 py-3 shadow-sm ${spec.card}`}
                  >
                    <span className={`flex size-7 shrink-0 items-center justify-center rounded-full ${spec.iconWrap}`}>
                      <spec.Icon className={`size-3.5 ${spec.spin ? "animate-spin" : ""}`} strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0 flex-1 pr-7">
                      <p className="font-display text-[13.5px] font-semibold leading-snug">
                        {spec.title}
                      </p>
                      <p className={`mt-0.5 text-xs leading-snug ${spec.descColor}`}>
                        {spec.desc}
                      </p>
                      {spec.actionLabel && (
                        <span className="mt-2 inline-flex rounded-full bg-emerald-600 px-3 py-0.5 text-[11px] font-semibold text-white">
                          {spec.actionLabel}
                        </span>
                      )}
                    </div>
                    <span className={`absolute right-2.5 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full ${spec.closeWrap}`}>
                      <X className="size-3" />
                    </span>
                    <span className={`absolute inset-x-0 bottom-0 h-[3px] w-3/4 ${spec.bar}`} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SHEET 07: INTERACTIVE & STOREFRONT COMPONENTS */}
        <section className="overflow-hidden bg-white shadow-xl shadow-primary-950/10">
          <SheetHeader sectionId="components" title="COMPONENTS" />
          <div className="space-y-10 p-8 sm:p-10">
            <div className="grid gap-8 lg:grid-cols-2">
              {/* Accordion */}
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                  01 · Radix Accordion
                </p>
                <h3 className="mt-1 font-display text-lg font-extrabold text-primary-500">
                  Expandable FAQ / Shipping Rows
                </h3>
                <Accordion type="single" collapsible className="mt-4">
                  <AccordionItem value="pickup">
                    <AccordionTrigger>How does warehouse pickup work?</AccordionTrigger>
                    <AccordionContent>
                      Collect your order for free at our Abulegba warehouse, Monday to Friday from 9 AM to 6 PM.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="park">
                    <AccordionTrigger>When do park deliveries leave Lagos?</AccordionTrigger>
                    <AccordionContent>
                      Interstate park deliveries are dispatched on Tuesdays and Fridays only. Waybill fee is agreed directly with the driver.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </div>

              {/* Dialog, CopyButton, Quantity Stepper & WhatsApp Action */}
              <div className="space-y-6">
                <div>
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                    02 · Dialog, Steppers &amp; Actions
                  </p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button size="sm" shape="rounded">Open Dialog Modal</Button>
                      </DialogTrigger>
                      <DialogContent className="rounded-2xl">
                        <DialogTitle>Confirm Order Action</DialogTitle>
                        <DialogDescription>
                          Radix Dialog modal with accessible keyboard navigation, backdrop blur, and clean close button.
                        </DialogDescription>
                        <div className="mt-6 flex justify-end gap-2">
                          <DialogClose asChild>
                            <Button variant="outline" size="sm" shape="rounded">Cancel</Button>
                          </DialogClose>
                          <DialogClose asChild>
                            <Button size="sm" shape="rounded" onClick={() => toast.success("Confirmed!")}>
                              Confirm
                            </Button>
                          </DialogClose>
                        </div>
                      </DialogContent>
                    </Dialog>

                    <CopyButton value="9064657602" label="Copy" variant="light" />
                    <span className="inline-flex rounded-xl bg-[#0D1A3D] p-1.5">
                      <CopyButton value="9064657602" label="Copy" variant="dark" />
                    </span>

                    <a
                      href={STORE_INFO.whatsapp}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#25D366]/35 bg-[#EBFBF1] px-4 py-2 text-xs font-semibold text-[#126B36] transition-colors hover:border-[#1E9E50] hover:bg-[#1E9E50] hover:text-white"
                    >
                      <WhatsAppIcon className="size-4 shrink-0" />
                      <span>Share on WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <p className="mb-2 text-xs font-semibold text-gray-600">Quantity (Default)</p>
                    <BagQuantity value={dsQtyDefault} onChange={setDsQtyDefault} />
                  </div>
                  <div>
                    <p className="mb-2 text-xs font-semibold text-gray-600">Quantity (Editorial)</p>
                    <BagQuantity value={dsQtyEditorial} onChange={setDsQtyEditorial} variant="editorial" />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid gap-8 border-t border-gray-200 pt-10 lg:grid-cols-2">
              {/* Minimal Midnight Bank Transfer Card */}
              <div>
                <p className="mb-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                  03 · Bank Transfer Card (Checkout)
                </p>
                <div className="overflow-hidden rounded-2xl bg-[#0D1A3D] text-white ring-1 ring-white/10">
                  <div className="flex items-center justify-between gap-3 px-6 pb-4 pt-5">
                    <div className="flex items-center gap-2.5">
                      <Landmark className="size-4 text-[#EAD08B]" aria-hidden="true" />
                      <p className="font-display text-base font-semibold text-white">
                        {STORE_INFO.bankAccount.bankName}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-white/65">
                      <span className="size-1.5 rounded-full bg-emerald-400" />
                      Official account
                    </span>
                  </div>
                  <dl className="divide-y divide-white/10 border-t border-white/10">
                    <div className="flex items-center justify-between gap-3 px-6 py-4">
                      <div>
                        <dt className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-white/45">
                          Account number
                        </dt>
                        <dd className="mt-0.5 font-sans text-2xl font-semibold tracking-[0.06em] text-[#EAD08B] tabular-nums">
                          {STORE_INFO.bankAccount.accountNumber}
                        </dd>
                      </div>
                      <CopyButton value={STORE_INFO.bankAccount.accountNumber} label="Copy" variant="dark" />
                    </div>
                    <div className="flex items-center justify-between gap-3 bg-white/[0.04] px-6 py-4">
                      <div>
                        <dt className="text-[10.5px] font-medium uppercase tracking-[0.08em] text-white/45">
                          Amount to transfer
                        </dt>
                        <dd className="mt-0.5 font-sans text-xl font-semibold text-white tabular-nums">
                          {formatNaira(195030)}
                        </dd>
                      </div>
                      <CopyButton value="195030" label="Copy" variant="dark" />
                    </div>
                  </dl>
                </div>
              </div>

              {/* Empty State */}
              <div>
                <p className="mb-3 text-[10.5px] font-bold uppercase tracking-[0.16em] text-accent-800">
                  04 · Empty State
                </p>
                <div className="rounded-2xl border border-gray-200/80 bg-[#FAF9F7]">
                  <EmptyState
                    icon={ShoppingBag}
                    title="Your cart is empty"
                    description="Explore our 10 wholesale collections to start adding brand-new products."
                    actionLabel="Browse Collections"
                    actionHref="/shop"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SHEET 07B: DATA TABLES (SORTABLE & REORDERABLE) */}
        <section className="overflow-hidden bg-white shadow-xl shadow-primary-950/10">
          <SheetHeader sectionId="tables" title="DATA TABLES" />
          <div className="space-y-4 bg-[#F7F9FC] p-6 sm:p-10">
            <p className="max-w-2xl text-sm leading-relaxed text-[#526379]">
              Our standard table pattern (adapted from Blissville v2): elevated white shell,
              slate header strip, circular avatars/thumbnails, responsive mobile card deck,
              click-to-sort column headers, drag-or-arrow row reordering, bulk selection,
              expandable detail rows, and pill pagination.
            </p>
            <DesignSystemTableShowcase />
          </div>
        </section>

        {/* SHEET 08: CARDS, BADGES & STATUS */}
        <section className="overflow-hidden bg-white shadow-xl shadow-primary-950/10">
          <SheetHeader sectionId="cards" title="CARDS & BADGES" />
          <div className="space-y-10 p-8 sm:p-10">
            <div>
              <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-primary-500">
                Badges &amp; Status Chips
              </h3>
              <div className="flex flex-wrap gap-2.5">
                <Badge>Default</Badge>
                <Badge variant="secondary">Sale</Badge>
                <Badge variant="accent">Wholesale</Badge>
                <Badge variant="success">Approved</Badge>
                <Badge variant="warning">Pending</Badge>
                <Badge variant="error">Out of Stock</Badge>
                <Badge variant="neutral">Archived</Badge>
                <StatusBadge status="Delivered" />
                <StatusBadge status="Processing" />
                <StatusBadge status="Cancelled" />
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-primary-500">
                Operational KPI Cards
              </h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <KpiCard label="Total Revenue" value="₦1,293,300" hint="Paid simulated orders" />
                <KpiCard label="Active Products" value="16" hint="Across 6 categories" />
                <KpiCard label="Wholesale Partners" value="4" hint="Approved trade tiers" />
              </div>
            </div>
          </div>
        </section>

        {/* SHEET 07: LAYOUT, SPACING & ICONS */}
        <section className="overflow-hidden bg-white shadow-xl shadow-primary-950/10">
          <SheetHeader sectionId="layout" title="SPACING & ICONS" />
          <div className="grid gap-12 p-8 sm:p-10 lg:grid-cols-2">
            <div>
              <h3 className="mb-5 text-xs font-bold uppercase tracking-[0.16em] text-primary-500">
                Spacing Scale
              </h3>
              <div className="space-y-3 tabular-nums">
                {SPACING_SCALE.map((s) => (
                  <div key={s.token} className="flex items-center gap-4 text-xs">
                    <span className="w-20 font-bold text-gray-900">{s.token}</span>
                    <span className="w-12 text-gray-600">{s.px}</span>
                    <span className={`h-3.5 bg-primary-500 ${s.className}`} />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-primary-500">
                  Border Radius Hierarchy
                </h3>
                <div className="grid grid-cols-3 gap-4 text-center text-xs">
                  <div className="border-2 border-primary-500 bg-gray-100 py-5 font-semibold">0px · Sharp</div>
                  <div className="rounded-xl border-2 border-primary-500 bg-gray-100 py-5 font-semibold">12px · Card</div>
                  <div className="rounded-full border-2 border-primary-500 bg-gray-100 py-5 font-semibold">Pill · Chip</div>
                </div>
              </div>

              <div>
                <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.16em] text-primary-500">
                  Iconography (Lucide · 1.75px stroke)
                </h3>
                <div className="flex flex-wrap gap-4 text-primary-500">
                  {[Truck, BadgeCheck, Layers, ShieldCheck].map((Icon, i) => (
                    <span key={i} className="flex h-12 w-12 items-center justify-center border border-gray-300 bg-gray-100">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
