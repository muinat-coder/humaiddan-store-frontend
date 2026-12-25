import { compressImageFile } from "@/lib/compress-image";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

/**
 * Direct browser -> Cloudinary signed upload helper.
 * Large files never pass through Heroku's dyno or Vercel's serverless functions.
 */
async function postToCloudinary(file, upload) {
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", upload.apiKey);
  form.append("timestamp", String(upload.timestamp));
  form.append("signature", upload.signature);
  form.append("folder", upload.folder);
  form.append("type", upload.type);
  form.append("allowed_formats", upload.allowedFormats);

  if (upload.eager) {
    form.append("eager", upload.eager);
    form.append("eager_async", "true");
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${upload.cloudName}/${upload.resourceType}/upload`;
  const response = await fetch(endpoint, { method: "POST", body: form });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error?.message || "Cloudinary upload failed.");
  }

  return {
    publicId: data.public_id,
    secureUrl: data.secure_url,
    resourceType: data.resource_type,
    format: data.format,
    width: data.width || null,
    height: data.height || null,
    bytes: data.bytes || file.size,
  };
}

/**
 * Uploads a private checkout bank transfer receipt (authenticated delivery).
 */
export async function uploadReceiptToCloudinary(file) {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }
  const isPdf = file?.type === "application/pdf";
  const prepared = isPdf ? file : await compressImageFile(file);

  const signRes = await fetch(`${API_BASE}/api/uploads/sign/receipt`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fileType: isPdf ? "pdf" : "image" }),
  });
  const signData = await signRes.json();
  if (!signRes.ok || !signData?.upload) {
    throw new Error(signData?.message || "Could not prepare receipt upload.");
  }

  return postToCloudinary(prepared, signData.upload);
}

/**
 * Uploads an admin product, category, or collection image (public CDN + eager presets).
 */
export async function uploadCatalogImageToCloudinary(
  file,
  { purpose = "product", accessToken } = {}
) {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }
  if (!accessToken) {
    throw new Error("Admin authentication is required.");
  }

  const prepared = await compressImageFile(file);

  const signRes = await fetch(`${API_BASE}/api/uploads/sign`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ purpose }),
  });
  const signData = await signRes.json();
  if (!signRes.ok || !signData?.upload) {
    throw new Error(signData?.message || "Could not prepare image upload.");
  }

  return postToCloudinary(prepared, signData.upload);
}
