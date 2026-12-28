import { compressImageFile } from "@/lib/compress-image";

const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

const MAX_EDGE_BY_PURPOSE = {
  receipt: 1600,
  product: 1600,
  category: 1440,
  collection: 1440,
  distributor_logo: 800,
  avatar: 600,
  default: 1600,
};

const MB = 1024 * 1024;
export const MAX_UPLOAD_BYTES = 5 * MB; // 5 MB default cap

export const UPLOAD_LIMITS_MB = {
  receipt: 2,
  product: 3,
  avatar: 3,
  distributor_logo: 2,
  category: 5,
  collection: 5,
  default: 5,
};

export function getMaxUploadBytes(purpose = "default") {
  const mb = UPLOAD_LIMITS_MB[purpose] || UPLOAD_LIMITS_MB.default;
  return mb * MB;
}

function assertMaxSize(file, purpose = "default") {
  if (!file) {
    throw new Error("Please select a file to upload.");
  }
  const mb = UPLOAD_LIMITS_MB[purpose] || UPLOAD_LIMITS_MB.default;
  if (file.size > mb * MB) {
    const label =
      purpose === "receipt"
        ? "Receipts"
        : purpose === "product"
          ? "Product images"
          : purpose === "distributor_logo"
            ? "Distributor logos"
            : purpose === "avatar"
              ? "Profile images"
              : "File";
    throw new Error(`${label} must be ${mb} MB or smaller.`);
  }
}

export function isAbortError(err) {
  return err?.name === "AbortError" || err?.code === "ABORTED";
}

function makeAbortError() {
  const err = new Error("Upload cancelled.");
  err.name = "AbortError";
  err.code = "ABORTED";
  return err;
}

async function postFileToBackend(
  path,
  file,
  { purpose, limitPurpose, accessToken, onProgress, signal } = {}
) {
  if (!API_BASE) {
    throw new Error("NEXT_PUBLIC_API_URL is not configured.");
  }
  const effectivePurpose = limitPurpose || purpose || "default";
  if (!file) {
    throw new Error("Please select a file to upload.");
  }

  // Compress & resize phone photos to WebP in the browser so Heroku's 512 MB
  // dyno avoids heavy sharp decoding and mobile uploads finish much faster.
  let uploadFile = file;
  if (file.type?.startsWith("image/") && file.type !== "image/gif" && file.type !== "image/svg+xml") {
    const maxEdge = MAX_EDGE_BY_PURPOSE[effectivePurpose] || MAX_EDGE_BY_PURPOSE.default;
    uploadFile = await compressImageFile(file, {
      maxWidth: maxEdge,
      maxHeight: maxEdge,
      quality: 0.82,
    });
  }

  assertMaxSize(uploadFile, effectivePurpose);

  if (signal?.aborted) {
    throw makeAbortError();
  }

  const form = new FormData();
  form.append("file", uploadFile);
  if (purpose) {
    form.append("purpose", purpose);
  }

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    let settled = false;

    const cleanup = () => {
      if (signal) {
        signal.removeEventListener("abort", handleAbort);
      }
    };

    const handleAbort = () => {
      if (settled) return;
      settled = true;
      request.abort();
      cleanup();
      reject(makeAbortError());
    };

    if (signal) {
      signal.addEventListener("abort", handleAbort, { once: true });
    }

    request.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress?.(Math.min(99, Math.floor((event.loaded / event.total) * 100)));
      }
    });
    request.upload.addEventListener("load", () => onProgress?.(100));
    request.open("POST", `${API_BASE}${path}`);
    request.responseType = "json";
    request.withCredentials = true;
    request.timeout = 45000;
    if (accessToken) request.setRequestHeader("Authorization", `Bearer ${accessToken}`);

    request.addEventListener("load", () => {
      if (settled) return;
      settled = true;
      cleanup();
      const data = request.response;
      if (request.status < 200 || request.status >= 300 || !data?.upload) {
        reject(new Error(data?.message || "Upload failed. Please try again."));
        return;
      }
      resolve(data.upload);
    });
    request.addEventListener("error", () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error("Could not reach the upload server. Check your connection and try again.")
      );
    });
    request.addEventListener("timeout", () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new Error("Upload timed out on this connection. Please try again.")
      );
    });
    request.addEventListener("abort", () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(makeAbortError());
    });
    request.send(form);
  });
}

/**
 * Uploads a checkout bank transfer receipt via the backend (max 2 MB, PDF or image,
 * compressed with sharp if image -> Cloudinary humaiddan/receipts).
 * Passing accessToken ties the upload to the signed-in user immediately.
 */
export async function uploadReceiptToCloudinary(
  file,
  { accessToken, onProgress, signal } = {}
) {
  return postFileToBackend("/api/uploads/receipt", file, {
    limitPurpose: "receipt",
    accessToken,
    onProgress,
    signal,
  });
}

/**
 * Uploads an admin/staff product (max 3 MB), category, or collection (max 5 MB) image
 * via the backend (compressed to WebP with sharp -> Cloudinary humaiddan/<purpose>s).
 */
export async function uploadCatalogImageToCloudinary(
  file,
  { purpose = "product", accessToken, onProgress, signal } = {}
) {
  if (!accessToken) {
    throw new Error("Admin or staff authentication is required.");
  }
  return postFileToBackend("/api/uploads", file, {
    purpose,
    limitPurpose: purpose,
    accessToken,
    onProgress,
    signal,
  });
}

/**
 * Uploads an authenticated distributor business logo via the backend
 * (max 2 MB, compressed to WebP with sharp -> Cloudinary humaiddan/distributors).
 */
export async function uploadDistributorLogoToCloudinary(
  file,
  accessToken,
  { onProgress, signal } = {}
) {
  if (!accessToken) {
    throw new Error("Please sign in again to upload your logo.");
  }
  return postFileToBackend("/api/uploads/distributor-logo", file, {
    limitPurpose: "distributor_logo",
    accessToken,
    onProgress,
    signal,
  });
}

/**
 * Uploads an authenticated user's profile image via the backend
 * (max 3 MB, compressed to WebP with sharp -> Cloudinary humaiddan/avatars).
 */
export async function uploadAvatarToCloudinary(
  file,
  accessToken,
  { onProgress, signal } = {}
) {
  if (!accessToken) {
    throw new Error("Please sign in again to upload your profile image.");
  }
  return postFileToBackend("/api/uploads/avatar", file, {
    limitPurpose: "avatar",
    accessToken,
    onProgress,
    signal,
  });
}
