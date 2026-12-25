const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

export function isApiConfigured() {
  return Boolean(API_BASE);
}

/**
 * Direct browser -> Heroku Express API client.
 * Keeps dynamic requests off Vercel Functions and Fast Origin Transfer.
 */
export async function apiRequest(
  path,
  { method = "GET", body, accessToken, credentials = "include" } = {}
) {
  if (!API_BASE) {
    throw new Error("API is not configured (NEXT_PUBLIC_API_URL missing).");
  }

  const headers = { "Content-Type": "application/json" };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch {
    const error = new Error(
      "Could not reach the server. Please check that the API is running and try again."
    );
    error.status = 0;
    error.code = "NETWORK_ERROR";
    throw error;
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data?.message || "Request failed. Please try again.");
    error.status = response.status;
    error.code = data?.code || "ERROR";
    error.details = data?.details || null;
    throw error;
  }

  return data;
}

export const commerceApi = {
  validatePromo: (code, subtotal, accessToken) =>
    apiRequest("/api/promotions/validate", {
      method: "POST",
      body: { code, subtotal },
      accessToken,
    }),

  createOrder: (payload, accessToken) =>
    apiRequest("/api/orders", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  submitWholesaleApplication: (payload, accessToken) =>
    apiRequest("/api/wholesale/applications", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  submitEnquiry: (payload) =>
    apiRequest("/api/enquiries", {
      method: "POST",
      body: payload,
    }),

  subscribeNewsletter: (email, source = "storefront") =>
    apiRequest("/api/newsletter", {
      method: "POST",
      body: { email, source },
    }),

  getMyOrders: (accessToken) =>
    apiRequest("/api/me/orders", { accessToken }),

  getMyOrderReceiptUrl: (orderId, accessToken) =>
    apiRequest(`/api/me/orders/${encodeURIComponent(orderId)}/receipt-url`, {
      accessToken,
    }),

  getMyWholesaleSummary: (accessToken) =>
    apiRequest("/api/me/wholesale/summary", { accessToken }),

  getMe: (accessToken) =>
    apiRequest("/api/auth/me", { accessToken }),

  updateMyProfile: (payload, accessToken) =>
    apiRequest("/api/auth/me", {
      method: "PATCH",
      body: payload,
      accessToken,
    }),

  updateMyAddresses: (addresses, accessToken) =>
    apiRequest("/api/auth/me/addresses", {
      method: "PUT",
      body: { addresses },
      accessToken,
    }),

  logoutAllSessions: (accessToken) =>
    apiRequest("/api/auth/logout-all", {
      method: "POST",
      accessToken,
    }),
};

export const adminApi = {
  getDashboardSummary: (accessToken) =>
    apiRequest("/api/admin/dashboard/summary", { accessToken }),

  getContentSummary: (accessToken) =>
    apiRequest("/api/admin/content/summary", { accessToken }),

  getOrders: (accessToken, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/api/admin/orders${qs ? `?${qs}` : ""}`, { accessToken });
  },

  getOrderById: (id, accessToken) =>
    apiRequest(`/api/admin/orders/${encodeURIComponent(id)}`, { accessToken }),

  updateOrder: (id, patch, accessToken) =>
    apiRequest(`/api/admin/orders/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),

  getReceiptUrl: ({ publicId, resourceType = "image", format = "" }, accessToken) => {
    const qs = new URLSearchParams({ publicId, resourceType, format }).toString();
    return apiRequest(`/api/uploads/receipts/url?${qs}`, { accessToken });
  },

  createProduct: (payload, accessToken) =>
    apiRequest("/api/admin/products", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  updateProduct: (id, patch, accessToken) =>
    apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),

  deleteProduct: (id, accessToken) =>
    apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: "DELETE",
      accessToken,
    }),

  getWholesaleApps: (accessToken) =>
    apiRequest("/api/admin/wholesale", { accessToken }),

  reviewWholesaleApp: (id, patch, accessToken) =>
    apiRequest(`/api/admin/wholesale/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),

  getReviews: (accessToken) =>
    apiRequest("/api/admin/reviews", { accessToken }),

  moderateReview: (id, patch, accessToken) =>
    apiRequest(`/api/admin/reviews/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),

  getProducts: () => apiRequest("/api/products?limit=100"),

  getProductsAdmin: (accessToken) =>
    apiRequest("/api/admin/products", { accessToken }),

  getProductByIdAdmin: (id, accessToken) =>
    apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, { accessToken }),

  getCategories: () => apiRequest("/api/categories"),

  createCategory: (payload, accessToken) =>
    apiRequest("/api/admin/categories", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  updateCategory: (id, patch, accessToken) =>
    apiRequest(`/api/admin/categories/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),

  getCollections: () => apiRequest("/api/collections"),

  createCollection: (payload, accessToken) =>
    apiRequest("/api/admin/collections", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  updateCollection: (id, patch, accessToken) =>
    apiRequest(`/api/admin/collections/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),

  getShippingZones: () => apiRequest("/api/shipping-zones"),

  updateShippingZone: (id, patch, accessToken) =>
    apiRequest(`/api/admin/shipping-zones/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),

  getWholesaleById: (id, accessToken) =>
    apiRequest(`/api/admin/wholesale/${encodeURIComponent(id)}`, { accessToken }),

  getEnquiries: (accessToken) =>
    apiRequest("/api/admin/enquiries", { accessToken }),

  updateEnquiry: (id, patch, accessToken) =>
    apiRequest(`/api/admin/enquiries/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),

  getNewsletter: (accessToken) =>
    apiRequest("/api/admin/newsletter", { accessToken }),

  getCustomers: (accessToken) =>
    apiRequest("/api/admin/customers", { accessToken }),

  updateCustomerRole: (id, role, accessToken) =>
    apiRequest(`/api/admin/customers/${encodeURIComponent(id)}/role`, {
      method: "PATCH",
      body: { role },
      accessToken,
    }),

  getPromotions: (accessToken) =>
    apiRequest("/api/admin/promotions", { accessToken }),

  createPromotion: (payload, accessToken) =>
    apiRequest("/api/admin/promotions", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  updatePromotion: (id, patch, accessToken) =>
    apiRequest(`/api/admin/promotions/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),
};
