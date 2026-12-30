
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";

export interface ReplacementItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
}

export interface ReplacementRequest {
  id: number;
  replacementNumber: string;
  returnRequestId: number;
  orderId: number;
  status:
    | "REQUESTED"
    | "APPROVED"
    | "REJECTED"
    | "DISPATCHED"
    | "DELIVERED";
  customerReason?: string;
  adminNote?: string;
  courierName?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  requestedAt?: string;
  approvedAt?: string;
  rejectedAt?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  items: ReplacementItem[];
}

// Backward compatibility with ReplacementTracking.tsx
export type ReplacementResponse = ReplacementRequest;

interface ReplacementPage {
  content: ReplacementRequest[];
  totalPages: number;
  totalElements: number;
}

async function getCsrfToken(): Promise<string> {
  await fetch(`${API_URL}/api/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const cookie = document.cookie
    .split(";")
    .find((item) => item.trim().startsWith("XSRF-TOKEN="));

  if (!cookie) {
    throw new Error("CSRF token not found. Please login again.");
  }

  return decodeURIComponent(
    cookie.trim().substring("XSRF-TOKEN=".length)
  );
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();

  const headers: Record<string, string> = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers as Record<string, string> || {}),
  };

  if (method !== "GET") {
    headers["X-XSRF-TOKEN"] = await getCsrfToken();
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);

    throw new Error(
      error?.message || `Request failed (${response.status}).`
    );
  }

  return response.json() as Promise<T>;
}

export const replacementService = {
  // CUSTOMER: Get logged-in customer's replacements
  getMyReplacements(page = 0, size = 50) {
    return apiRequest<ReplacementPage>(
      `/api/replacements/my?page=${page}&size=${size}&sort=requestedAt,desc`
    );
  },

  // ADMIN: Get all replacements
  getAllReplacements(page = 0, size = 20) {
    return apiRequest<ReplacementPage>(
      `/api/admin/replacements?page=${page}&size=${size}&sort=requestedAt,desc`
    );
  },

  // ADMIN: Get replacement details
  getReplacementById(id: number) {
    return apiRequest<ReplacementRequest>(
      `/api/admin/replacements/${id}`
    );
  },

  // ADMIN: Mark replacement as delivered
  markDelivered(id: number) {
    return apiRequest<ReplacementRequest>(
      `/api/admin/replacements/${id}/delivered`,
      { method: "PATCH" }
    );
  },
};
