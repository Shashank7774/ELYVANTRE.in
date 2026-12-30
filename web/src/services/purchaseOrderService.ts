
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";

export type SupplierOption = {
  id: number;
  name: string;
  companyName?: string;
  active?: boolean;
};

export type ProductOption = {
  id: number;
  name: string;
  price: number;
  stock: number;
};

export type PurchaseOrderItemRequest = {
  productId: number;
  quantity: number;
  unitCost: number;
};

export type PurchaseOrderItem = {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  unitCost: number;
  lineTotal: number;
};

export type PurchaseOrder = {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  items: PurchaseOrderItem[];
  subtotal: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
  status: "DRAFT" | "ORDERED" | "RECEIVED" | "CANCELLED";
  paymentStatus: "PENDING" | "PARTIAL" | "PAID";
  orderDate: string;
  expectedDeliveryDate?: string;
  receivedDate?: string;
  notes?: string;
  createdAt: string;
};

export type PageResponse<T> = {
  content: T[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
};

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;

  const item = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith(`${name}=`));

  return item ? decodeURIComponent(item.split("=")[1]) : null;
}

async function getCsrfToken(): Promise<string> {
  await fetch(`${API_URL}/api/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  const token = getCookie("XSRF-TOKEN");

  if (!token) {
    throw new Error("Unable to obtain CSRF token. Please login again.");
  }

  return token;
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrfToken = await getCsrfToken();
    headers.set("X-XSRF-TOKEN", csrfToken);
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    method,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const data = await response.json();
      message = data.message || data.detail || message;
    } catch {
      // Keep default message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

function unwrapPage<T>(data: PageResponse<T> | T[]): T[] {
  return Array.isArray(data) ? data : data.content || [];
}

export async function getPurchaseOrderSuppliers(): Promise<SupplierOption[]> {
  const data = await apiRequest<PageResponse<SupplierOption> | SupplierOption[]>(
    "/api/admin/suppliers?page=0&size=100"
  );

  return unwrapPage(data).filter((supplier) => supplier.active !== false);
}

export async function getPurchaseOrderProducts(): Promise<ProductOption[]> {
  const data = await apiRequest<
    PageResponse<ProductOption> | ProductOption[]
  >("/api/products?page=0&size=100");

  return unwrapPage(data);
}

export async function getPurchaseOrders(
  page = 0,
  size = 10
): Promise<PageResponse<PurchaseOrder>> {
  return apiRequest<PageResponse<PurchaseOrder>>(
    `/api/admin/purchase-orders?page=${page}&size=${size}`
  );
}

export async function getPurchaseOrder(
  id: number
): Promise<PurchaseOrder> {
  return apiRequest<PurchaseOrder>(
    `/api/admin/purchase-orders/${id}`
  );
}

export async function createPurchaseOrder(data: {
  supplierId: number;
  items: PurchaseOrderItemRequest[];
  paidAmount: number;
  expectedDeliveryDate?: string;
  notes?: string;
}): Promise<PurchaseOrder> {
  return apiRequest<PurchaseOrder>("/api/admin/purchase-orders", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function markPurchaseOrderOrdered(
  id: number
): Promise<PurchaseOrder> {
  return apiRequest<PurchaseOrder>(
    `/api/admin/purchase-orders/${id}/order`,
    { method: "POST" }
  );
}

export async function receivePurchaseOrder(
  id: number
): Promise<PurchaseOrder> {
  return apiRequest<PurchaseOrder>(
    `/api/admin/purchase-orders/${id}/receive`,
    { method: "POST" }
  );
}
