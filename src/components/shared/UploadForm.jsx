"use client";

import { useState } from "react";
import { Hash, Mail, ShieldCheck, UploadCloud, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FileUploader } from "@/components/ui/file-uploader";
import { FormAlert } from "@/components/ui/form-alert";
import { FormField } from "@/components/ui/form-field";
import { FormSuccessState } from "@/components/ui/form-success-state";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

const DOCUMENT_TYPES = [
  "Bank Transfer Payment Slip",
  "Wholesale Order Sheet",
  "Business Registration Document",
  "Other Supporting Document",
];

export function UploadForm({ defaultReference = "", className = "" }) {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    referenceId: defaultReference,
    documentType: DOCUMENT_TYPES[0],
    notes: "",
    confirmed: false,
  });
  const [uploadedFile, setUploadedFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [receipt, setReceipt] = useState(null);

  function validate() {
    const errs = {};
    if (!formData.fullName.trim()) errs.fullName = "Full name is required.";
    if (!formData.email.trim()) {
      errs.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errs.email = "Enter a valid email address.";
    }
    if (!uploadedFile) errs.file = "Attach a file before submitting.";
    if (!formData.confirmed) {
      errs.confirmed = "Please confirm this document is genuine.";
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    if (!validate()) {
      setErrorMessage("Please fix the highlighted fields and attach your document.");
      return;
    }

    const trackingCode = `HMD-DOC-${Math.floor(100000 + Math.random() * 900000)}`;
    setReceipt({
      trackingCode,
      fullName: formData.fullName.trim(),
      referenceId: formData.referenceId.trim() || "General Submission",
      documentType: formData.documentType,
      fileName: uploadedFile.name,
      timestamp: new Date().toLocaleString("en-NG", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    });
    toast.success(`Document received (simulated): ${trackingCode}`);
  }

  function handleReset() {
    setFormData({
      fullName: "",
      email: "",
      referenceId: "",
      documentType: DOCUMENT_TYPES[0],
      notes: "",
      confirmed: false,
    });
    setUploadedFile(null);
    setErrors({});
    setErrorMessage("");
    setReceipt(null);
  }

  if (receipt) {
    return (
      <div className={`rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8 ${className}`}>
        <FormSuccessState
          eyebrow="Upload Confirmed (Simulated)"
          title="Document Received"
          message={`Your file "${receipt.fileName}" has been recorded for Stage 1 preview. No file was sent to a server.`}
          reference={receipt.trackingCode}
          actionLabel="Upload Another Document"
          onAction={handleReset}
          summary={
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-medium text-gray-500">Submitted By</dt>
                <dd className="font-semibold text-gray-900">{receipt.fullName}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-gray-500">Document Type</dt>
                <dd className="font-semibold text-gray-900">{receipt.documentType}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-gray-500">Order Reference</dt>
                <dd className="font-semibold text-gray-900 tabular-nums">{receipt.referenceId}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-gray-500">Timestamp</dt>
                <dd className="font-semibold text-gray-900">{receipt.timestamp}</dd>
              </div>
            </dl>
          }
        />
      </div>
    );
  }

  return (
    <div className={`rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8 ${className}`}>
      <div className="mb-6">
        <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-accent-800">
          <ShieldCheck className="size-4" />
          <span>Document &amp; Payment Proof Upload</span>
        </p>
        <h3 className="mt-1.5 font-display text-xl font-extrabold text-primary-500 sm:text-2xl">
          Upload Form
        </h3>
        <p className="mt-1 text-sm text-gray-600">
          Submit payment slips, distributor documents, or bulk order sheets. Stage 1 simulation only.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {errorMessage && (
          <FormAlert
            variant="error"
            message={errorMessage}
            onClose={() => setErrorMessage("")}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="upload-name"
            label="Full Name"
            required
            error={errors.fullName}
          >
            <Input
              id="upload-name"
              leftIcon={User}
              placeholder="e.g. Amina Bello"
              value={formData.fullName}
              onChange={(e) => {
                setFormData({ ...formData, fullName: e.target.value });
                if (errors.fullName) setErrors((p) => ({ ...p, fullName: "" }));
              }}
              error={Boolean(errors.fullName)}
            />
          </FormField>

          <FormField
            id="upload-email"
            label="Email Address"
            required
            error={errors.email}
          >
            <Input
              id="upload-email"
              type="email"
              leftIcon={Mail}
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) => {
                setFormData({ ...formData, email: e.target.value });
                if (errors.email) setErrors((p) => ({ ...p, email: "" }));
              }}
              error={Boolean(errors.email)}
            />
          </FormField>

          <FormField id="upload-type" label="Document Type" required>
            <Select
              id="upload-type"
              value={formData.documentType}
              onValueChange={(val) =>
                setFormData({ ...formData, documentType: val })
              }
              options={DOCUMENT_TYPES}
            />
          </FormField>

          <FormField
            id="upload-ref"
            label="Order / Transaction Ref"
            hint="Optional"
          >
            <Input
              id="upload-ref"
              leftIcon={Hash}
              placeholder="e.g. HMD-2026-8651"
              value={formData.referenceId}
              onChange={(e) =>
                setFormData({ ...formData, referenceId: e.target.value })
              }
            />
          </FormField>
        </div>

        <FileUploader
          id="upload-file"
          label="Document Attachment"
          hint="PDF, JPG, PNG, or DOCX"
          required
          maxSizeMB={10}
          value={uploadedFile}
          onChange={(file) => {
            setUploadedFile(file);
            if (errors.file) setErrors((p) => ({ ...p, file: "" }));
          }}
          error={errors.file}
        />

        <FormField id="upload-notes" label="Additional Notes" hint="Optional">
          <Textarea
            id="upload-notes"
            rows={3}
            placeholder="Share payment date, bank name, or order notes."
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
          />
        </FormField>

        <Checkbox
          id="upload-confirm"
          checked={formData.confirmed}
          onChange={(checked) => {
            setFormData({ ...formData, confirmed: checked });
            if (errors.confirmed) setErrors((p) => ({ ...p, confirmed: "" }));
          }}
          label="Declaration of Authenticity"
          description="I confirm this uploaded document is accurate and relates to my Humaiddan Stores order."
          error={errors.confirmed}
        />

        <Button type="submit" size="lg" shape="rounded" className="press-scale w-full">
          <UploadCloud className="size-4" />
          <span>Submit Document (Simulated)</span>
        </Button>
      </form>
    </div>
  );
}
