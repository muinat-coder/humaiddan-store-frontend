const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");

let authRefreshHandler = null;

export function setAuthRefreshHandler(handler) {
  authRefreshHandler = typeof handler === "function" ? handler : null;
}

export function isApiConfigured() {
  return Boolean(API_BASE);
}

/**
 * Direct browser -> Heroku Express API client.
 * Keeps dynamic requests off Vercel Functions and Fast Origin Transfer.
 * Automatically refreshes and retries once on 401 token expiry.
 */
export async function apiRequest(
  path,
  {
    method = "GET",
    body,
    accessToken,
    credentials = "include",
    timeoutMs = 15000,
    _retried = false,
  } = {}
) {
  if (!API_BASE) {
    throw new Error("API is not configured (NEXT_PUBLIC_API_URL missing).");
  }

  const headers = { "Content-Type": "application/json" };
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const signal =
    typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
      ? AbortSignal.timeout(timeoutMs)
      : undefined;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      credentials,
      ...(signal ? { signal } : {}),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  } catch (err) {
    const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
    const error = new Error(
      isTimeout
        ? "The request timed out. Please check your connection and try again."
        : "Could not reach the server. Please check that the API is running and try again."
    );
    error.status = 0;
    error.code = isTimeout ? "TIMEOUT" : "NETWORK_ERROR";
    throw error;
  }

  const data = await response.json().catch(() => ({}));

  if (
    !response.ok &&
    response.status === 401 &&
    !_retried &&
    accessToken &&
    authRefreshHandler &&
    !String(path).startsWith("/api/auth/refresh") &&
    !String(path).startsWith("/api/auth/login") &&
    !String(path).startsWith("/api/auth/register")
  ) {
    const freshToken = await authRefreshHandler().catch(() => null);
    if (freshToken && freshToken !== accessToken) {
      return apiRequest(path, {
        method,
        body,
        accessToken: freshToken,
        credentials,
        _retried: true,
      });
    }
  }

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

  validateCheckout: (items, accessToken) =>
    apiRequest("/api/checkout/validate", {
      method: "POST",
      body: { items },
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

  subscribeProductAlert: (productId, payload, accessToken) =>
    apiRequest(`/api/products/${encodeURIComponent(productId)}/alerts`, {
      method: "POST",
      body: payload,
      accessToken,
    }),

  getMyProductAlerts: (accessToken) =>
    apiRequest("/api/me/product-alerts", { accessToken }),

  removeMyProductAlert: (alertId, accessToken) =>
    apiRequest(`/api/me/product-alerts/${encodeURIComponent(alertId)}`, {
      method: "DELETE",
      accessToken,
    }),

  getMyOrders: (accessToken) =>
    apiRequest("/api/me/orders", { accessToken }),

  getMyOrderReceiptUrl: (orderId, accessToken) =>
    apiRequest(`/api/me/orders/${encodeURIComponent(orderId)}/receipt-url`, {
      accessToken,
    }),

  getMyWholesaleSummary: (accessToken) =>
    apiRequest("/api/me/wholesale/summary", { accessToken }),

  requestPremiumUpgrade: (payload, accessToken) =>
    apiRequest("/api/me/wholesale/request-upgrade", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  getMe: (accessToken) =>
    apiRequest("/api/auth/me", { accessToken }),

  updateMyProfile: (payload, accessToken) =>
    apiRequest("/api/auth/me", {
      method: "PATCH",
      body: payload,
      accessToken,
    }),

  changePassword: (payload, accessToken) =>
    apiRequest("/api/auth/change-password", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  updateMyAddresses: (addresses, accessToken) =>
    apiRequest("/api/auth/me/addresses", {
      method: "PUT",
      body: { addresses },
      accessToken,
    }),

  updateMyBusinessProfile: (payload, accessToken) =>
    apiRequest("/api/auth/me/business", {
      method: "PUT",
      body: payload,
      accessToken,
    }),

  getPublicDistributors: () => apiRequest("/api/distributors"),

  checkReviewEligibility: ({ productId = "", slug = "" }, accessToken) => {
    const qs = new URLSearchParams();
    if (productId) qs.set("productId", productId);
    if (slug) qs.set("slug", slug);
    return apiRequest(`/api/reviews/eligibility?${qs.toString()}`, {
      accessToken,
    });
  },

  submitReview: (payload, accessToken) =>
    apiRequest("/api/reviews", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  logoutAllSessions: (accessToken) =>
    apiRequest("/api/auth/logout-all", {
      method: "POST",
      accessToken,
    }),

  sendEmailVerification: (accessToken) =>
    apiRequest("/api/auth/verify-email/send", {
      method: "POST",
      accessToken,
    }),

  confirmEmailVerification: (code, accessToken) =>
    apiRequest("/api/auth/verify-email/confirm", {
      method: "POST",
      body: { code },
      accessToken,
    }),

  deleteMyUpload: (id, accessToken) =>
    apiRequest(`/api/uploads/me/${encodeURIComponent(id)}`, {
      method: "DELETE",
      accessToken,
    }),

  getMyWishlist: (accessToken) =>
    apiRequest("/api/auth/me/wishlist", { accessToken }),

  updateMyWishlist: (productIds, accessToken) =>
    apiRequest("/api/auth/me/wishlist", {
      method: "PUT",
      body: { productIds },
      accessToken,
    }),

  clearMyWishlist: (accessToken) =>
    apiRequest("/api/auth/me/wishlist", {
      method: "DELETE",
      accessToken,
    }),

  getMyRecentlyViewed: (accessToken) =>
    apiRequest("/api/auth/me/recently-viewed", { accessToken }),

  recordMyRecentlyViewed: (slug, accessToken) =>
    apiRequest("/api/auth/me/recently-viewed", {
      method: "POST",
      body: { slug },
      accessToken,
    }),

  clearMyRecentlyViewed: (accessToken) =>
    apiRequest("/api/auth/me/recently-viewed", {
      method: "DELETE",
      accessToken,
    }),
};

export const adminApi = {
  getDashboardSummary: (accessToken) =>
    apiRequest("/api/admin/dashboard/summary", { accessToken }),

  getSystemHealth: (accessToken) =>
    apiRequest("/api/admin/system/health", { accessToken }),

  downloadDatabaseBackup: async (accessToken) => {
    if (!API_BASE) {
      throw new Error("API is not configured (NEXT_PUBLIC_API_URL missing).");
    }
    const headers = {};
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    let response;
    try {
      response = await fetch(`${API_BASE}/api/admin/system/backup`, {
        method: "GET",
        headers,
        credentials: "include",
        signal:
          typeof AbortSignal !== "undefined" && typeof AbortSignal.timeout === "function"
            ? AbortSignal.timeout(30000)
            : undefined,
      });
    } catch (err) {
      const isTimeout = err?.name === "TimeoutError" || err?.name === "AbortError";
      throw new Error(
        isTimeout
          ? "Backup download timed out. Please try again."
          : "Could not reach the server to download backup."
      );
    }

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data?.message || "Could not download database backup.");
    }

    const blob = await response.blob();
    const disposition = response.headers.get("Content-Disposition") || "";
    const nameMatch = disposition.match(/filename="?([^";]+)"?/i);
    const filename =
      nameMatch?.[1] ||
      `humaiddan-db-backup-${new Date().toISOString().slice(0, 10)}.zip`;
    return {
      blob,
      filename,
      documentsCount: Number(response.headers.get("X-Backup-Documents") || 0),
      collectionsCount: Number(response.headers.get("X-Backup-Collections") || 0),
    };
  },

  testRevalidation: (accessToken) =>
    apiRequest("/api/admin/system/test-revalidate", {
      method: "POST",
      accessToken,
    }),

  getAuditLogs: (accessToken, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/api/admin/audit-logs${qs ? `?${qs}` : ""}`, { accessToken });
  },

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

  processOrderRefund: (id, payload, accessToken) =>
    apiRequest(`/api/admin/orders/${encodeURIComponent(id)}/refund`, {
      method: "POST",
      body: payload,
      accessToken,
    }),

  createManualOrder: (payload, accessToken) =>
    apiRequest("/api/admin/orders/manual", {
      method: "POST",
      body: payload,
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

  getProductImpact: (id, accessToken) =>
    apiRequest(`/api/admin/products/${encodeURIComponent(id)}/impact`, {
      accessToken,
    }),
  deleteProduct: (id, accessToken) =>
    apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: "DELETE",
      accessToken,
    }),

  getWholesaleApps: (accessToken) =>
    apiRequest("/api/admin/wholesale", { accessToken }),

  getDistributors: (accessToken) =>
    apiRequest("/api/admin/distributors", { accessToken }),

  createDistributor: (payload, accessToken) =>
    apiRequest("/api/admin/distributors", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  getAllProductAlerts: (accessToken) =>
    apiRequest("/api/admin/product-alerts", { accessToken }),

  getProductAlertCounts: (accessToken) =>
    apiRequest("/api/admin/product-alerts/counts", { accessToken }),

  getProductAlerts: (productId, accessToken) =>
    apiRequest(`/api/admin/products/${encodeURIComponent(productId)}/alerts`, {
      accessToken,
    }),

  addProductAlert: (productId, payload, accessToken) =>
    apiRequest(`/api/admin/products/${encodeURIComponent(productId)}/alerts`, {
      method: "POST",
      body: payload,
      accessToken,
    }),

  sendProductAlertEmails: (productId, accessToken) =>
    apiRequest(
      `/api/admin/products/${encodeURIComponent(productId)}/alerts/send-emails`,
      { method: "POST", accessToken, timeoutMs: 30000 }
    ),

  sendSingleProductAlertEmail: (productId, alertId, accessToken) =>
    apiRequest(
      `/api/admin/products/${encodeURIComponent(productId)}/alerts/${encodeURIComponent(alertId)}/send-email`,
      { method: "POST", accessToken, timeoutMs: 30000 }
    ),

  updateProductAlert: (productId, alertId, patch, accessToken) =>
    apiRequest(
      `/api/admin/products/${encodeURIComponent(productId)}/alerts/${encodeURIComponent(alertId)}`,
      { method: "PATCH", body: patch, accessToken }
    ),

  deleteProductAlert: (productId, alertId, accessToken) =>
    apiRequest(
      `/api/admin/products/${encodeURIComponent(productId)}/alerts/${encodeURIComponent(alertId)}`,
      { method: "DELETE", accessToken }
    ),

  getMediaLibrary: (accessToken, { refresh = false } = {}) =>
    apiRequest(`/api/uploads/admin/media${refresh ? "?refresh=true" : ""}`, {
      accessToken,
      timeoutMs: 30000,
    }),

  deleteMediaAssets: ({ publicIds, confirmText = "" }, accessToken) =>
    apiRequest("/api/uploads/admin/media", {
      method: "DELETE",
      body: { publicIds, confirmText },
      accessToken,
      timeoutMs: 30000,
    }),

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

  searchProducts: ({ q = "", limit = 6 } = {}) => {
    const params = new URLSearchParams();
    if (String(q).trim()) params.set("q", String(q).trim());
    params.set("limit", String(limit));
    return apiRequest(`/api/products?${params.toString()}`);
  },

  getProductsAdmin: (accessToken) =>
    apiRequest("/api/admin/products", { accessToken }),

  getProductByIdAdmin: (id, accessToken) =>
    apiRequest(`/api/admin/products/${encodeURIComponent(id)}`, { accessToken }),

  getNextSku: ({ categorySlug = "", categoryName = "" }, accessToken) => {
    const qs = new URLSearchParams({ categorySlug, categoryName }).toString();
    return apiRequest(`/api/admin/products/next-sku?${qs}`, { accessToken });
  },

  getCategories: () => apiRequest("/api/categories"),

  getCategoriesAdmin: (accessToken) =>
    apiRequest("/api/admin/categories", { accessToken }),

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

  getEmailTemplates: (accessToken) =>
    apiRequest("/api/admin/emails/templates", { accessToken }),

  sendTestEmail: (payload, accessToken) =>
    apiRequest("/api/admin/emails/send-test", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  globalSearch: (q, accessToken) => {
    const params = new URLSearchParams({ q: String(q || "").trim() });
    return apiRequest(`/api/admin/search?${params.toString()}`, { accessToken });
  },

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

  bulkUpdateEnquiries: (payload, accessToken) =>
    apiRequest("/api/admin/enquiries/bulk", {
      method: "PATCH",
      body: payload,
      accessToken,
    }),

  getCustomers: (accessToken, params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
    ).toString();
    return apiRequest(`/api/admin/customers${qs ? `?${qs}` : ""}`, { accessToken });
  },

  getCustomerMergeSuggestions: (accessToken) =>
    apiRequest("/api/admin/customers/merge-suggestions", { accessToken }),

  getUnassignedOrders: (params = {}, accessToken) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
    ).toString();
    return apiRequest(`/api/admin/customers/unassigned-orders${qs ? `?${qs}` : ""}`, {
      accessToken,
    });
  },

  previewCustomerMerge: (sourceId, targetUserId, accessToken) =>
    apiRequest(`/api/admin/customers/${encodeURIComponent(sourceId)}/merge/preview`, {
      method: "POST",
      body: { targetUserId },
      accessToken,
    }),

  mergeCustomers: (sourceId, payload, accessToken) =>
    apiRequest(`/api/admin/customers/${encodeURIComponent(sourceId)}/merge`, {
      method: "POST",
      body: payload,
      accessToken,
    }),

  assignGuestOrders: (targetId, orderRefs, accessToken) =>
    apiRequest(`/api/admin/customers/${encodeURIComponent(targetId)}/assign-orders`, {
      method: "POST",
      body: { orderRefs },
      accessToken,
    }),

  lookupCustomers: (q, accessToken) => {
    const qs = new URLSearchParams({ q: q || "" }).toString();
    return apiRequest(`/api/admin/customers/lookup?${qs}`, { accessToken });
  },

  createWalkInCustomer: (payload, accessToken) =>
    apiRequest("/api/admin/customers/walk-in", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  getCustomerOpenOrders: (params = {}, accessToken) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "")
    ).toString();
    return apiRequest(`/api/admin/customers/open-orders${qs ? `?${qs}` : ""}`, {
      accessToken,
    });
  },

  getPaymentRecords: (accessToken, params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/api/admin/payments${qs ? `?${qs}` : ""}`, { accessToken });
  },

  createPaymentRecord: (payload, accessToken) =>
    apiRequest("/api/admin/payments", {
      method: "POST",
      body: payload,
      accessToken,
    }),

  updatePaymentRecord: (id, patch, accessToken) =>
    apiRequest(`/api/admin/payments/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: patch,
      accessToken,
    }),

  attachPaymentToOrder: (paymentId, orderRef, accessToken) =>
    apiRequest(`/api/admin/payments/${encodeURIComponent(paymentId)}/attach`, {
      method: "POST",
      body: { orderRef },
      accessToken,
    }),

  getCustomerById: (id, accessToken) =>
    apiRequest(`/api/admin/customers/${encodeURIComponent(id)}`, { accessToken }),

  updateCustomerRole: (id, role, accessToken) =>
    apiRequest(`/api/admin/customers/${encodeURIComponent(id)}/role`, {
      method: "PATCH",
      body: { role },
      accessToken,
    }),

  updateCustomerStatus: (id, { isActive, reason = "" }, accessToken) =>
    apiRequest(`/api/admin/customers/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: { isActive, reason },
      accessToken,
    }),

  impersonateCustomer: (id, reason, accessToken) =>
    apiRequest(`/api/admin/customers/${encodeURIComponent(id)}/impersonate`, {
      method: "POST",
      body: { reason },
      accessToken,
    }),

  stopImpersonation: (accessToken) =>
    apiRequest("/api/admin/impersonation/stop", {
      method: "POST",
      accessToken,
    }),

  getPromotions: (accessToken) =>
    apiRequest("/api/admin/promotions", { accessToken }),

  getPendingStockHolds: (accessToken) =>
    apiRequest("/api/admin/inventory/holds", { accessToken }),

  getUnpaidStockReservations: (accessToken) =>
    apiRequest("/api/admin/inventory/unpaid-reservations", { accessToken }),

  getStockMovements: (params = {}, accessToken) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/api/admin/inventory/movements${qs ? `?${qs}` : ""}`, {
      accessToken,
    });
  },

  adjustProductStock: (productId, payload, accessToken) =>
    apiRequest(`/api/admin/inventory/${encodeURIComponent(productId)}/adjust`, {
      method: "POST",
      body: payload,
      accessToken,
    }),

  getInventoryValuation: (accessToken) =>
    apiRequest("/api/admin/inventory/valuation", { accessToken }),

  reconcileInventory: (accessToken) =>
    apiRequest("/api/admin/inventory/reconcile", { accessToken }),

  downloadStockMovementsCsv: async (params = {}, accessToken) => {
    const qs = new URLSearchParams({ ...params, format: "csv" }).toString();
    const res = await fetch(`${API_BASE}/api/admin/inventory/movements?${qs}`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      credentials: "include",
    });
    if (!res.ok) {
      throw new Error(`Could not export stock movements (${res.status}).`);
    }
    return res.blob();
  },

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
