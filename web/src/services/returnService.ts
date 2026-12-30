
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";

export type ReturnStatus =
  | "REQUESTED"
  | "APPROVED"
  | "REJECTED"
  | "RECEIVED"
  | "REFUNDED";

export type RefundStatus =
  | "NOT_APPLICABLE"
  | "PENDING"
  | "PROCESSING"
  | "COMPLETED"
  | "FAILED";

export interface ReturnItem {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  receivedQuantity: number;
  saleableQuantity: number;
  unitPrice: number;
  refundAmount: number;
}

export interface ReturnRequest {
  id: number;
  returnNumber: string;
  orderId: number;
  reason: string;
  status: ReturnStatus;
  refundStatus: RefundStatus;
  refundAmount: number;
  adminNote: string | null;
  requestedAt: string;
  approvedAt: string | null;
  receivedAt: string | null;
  refundedAt: string | null;
  items: ReturnItem[];
}

export interface ReturnPage {
  content: ReturnRequest[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
}

export interface CreateReturnPayload {
  orderId: number;
  reason: string;
  items: {
    productId: number;
    quantity: number;
  }[];
}

export interface ReceiveReturnItem {
  productId: number;
  receivedQuantity: number;
  saleableQuantity: number;
}

async function getCsrfToken(): Promise<string> {
  const response = await fetch(`${API_URL}/api/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to get security token. Please login again.");
  }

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
  const headers = new Headers(options.headers);

  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") {
    const csrfToken = await getCsrfToken();
    headers.set("X-XSRF-TOKEN", csrfToken);
  }

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    throw new Error(
      errorBody?.message ||
        errorBody?.error ||
        `Request failed with status ${response.status}.`
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const returnService = {
  // Customer: create a return request
  createReturn(payload: CreateReturnPayload) {
    return apiRequest<ReturnRequest>("/api/returns", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  // Customer: get logged-in customer's return requests
  getMyReturns(page = 0, size = 50) {
    return apiRequest<ReturnPage>(
      `/api/returns/my?page=${page}&size=${size}&sort=requestedAt,desc`
    );
  },

  // Admin: get all return requests
  getReturns(page = 0, size = 20) {
    return apiRequest<ReturnPage>(
      `/api/admin/returns?page=${page}&size=${size}&sort=requestedAt,desc`
    );
  },

  // Admin: get one return request
  getReturnById(returnId: number) {
    return apiRequest<ReturnRequest>(
      `/api/admin/returns/${returnId}`
    );
  },

  // Admin: approve
  approveReturn(returnId: number) {
    return apiRequest<ReturnRequest>(
      `/api/admin/returns/${returnId}/approve`,
      { method: "PATCH" }
    );
  },

  // Admin: reject
  rejectReturn(returnId: number, adminNote: string) {
    return apiRequest<ReturnRequest>(
      `/api/admin/returns/${returnId}/reject`,
      {
        method: "PATCH",
        body: JSON.stringify({ adminNote }),
      }
    );
  },

  // Admin: record physically received products
  receiveReturn(returnId: number, items: ReceiveReturnItem[]) {
    return apiRequest<ReturnRequest>(
      `/api/admin/returns/${returnId}/receive`,
      {
        method: "POST",
        body: JSON.stringify({ items }),
      }
    );
  },
};
