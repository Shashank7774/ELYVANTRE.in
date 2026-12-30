
const API_BASE = `${process.env.NEXT_PUBLIC_API_URL}/api`;

export type InventoryStats = {
  totalProducts: number;
  totalStockUnits: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  healthyStockProducts: number;
};

export type InventoryProduct = {
  id: number;
  name: string;
  brand: string | null;
  category: string | null;
  price: number;
  imageUrl: string | null;
  stock: number;
  stockStatus: string;
  hasVariants: boolean;
  gender?: string | null;
  ageGroup?: string | null;
  subcategory?: string | null;
  audience?: string;
  audienceLabel?: string;
};

export type StockMovement = {
  id: number;
  productId: number;
  productName?: string;
  variantId?: number | null;
  variantSku?: string | null;
  variantSize?: string | null;
  variantColor?: string | null;
  type: "STOCK_ADDED" | "STOCK_REMOVED" | "STOCK_CORRECTED";
  previousStock: number;
  newStock: number;
  quantity: number;
  reason: string;
  performedBy: string;
  createdAt: string;
};

export type InventoryPage<T> = {
  content: T[];
  number: number;
  totalPages: number;
  totalElements: number;
  size: number;
};

export class InventoryApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "InventoryApiError";
  }
}

function getCookie(name: string) {
  if (typeof document === "undefined") return "";

  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.split("=").slice(1).join("=")) : "";
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);

  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    let csrfToken = getCookie("XSRF-TOKEN");

    if (!csrfToken) {
      await fetch(`${API_BASE}/auth/csrf`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
      });
      csrfToken = getCookie("XSRF-TOKEN");
    }

    if (csrfToken) {
      headers.set("X-XSRF-TOKEN", csrfToken);
    }
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    method,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;

    try {
      const body = await response.json();
      message = body.message || body.error || message;
    } catch {
      // Keep the HTTP status message.
    }

    throw new InventoryApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;

  return response.json() as Promise<T>;
}

export function getInventoryStats() {
  return request<InventoryStats>("/admin/inventory/stats");
}

export function getInventoryProducts(params: {
  page: number;
  size: number;
  search?: string;
  category?: string;
  status?: string;
}) {
  const query = new URLSearchParams({
    page: String(params.page),
    size: String(params.size),
    search: params.search ?? "",
    category: params.category ?? "",
    status: params.status ?? "",
  });

  return request<InventoryPage<InventoryProduct>>(
    `/admin/inventory/products?${query.toString()}`
  );
}

export function adjustProductStock(
  productId: number,
  payload: {
    quantity: number;
    action: "ADD" | "REMOVE" | "SET";
    reason: string;
  }
) {
  return request<InventoryProduct>(
    `/admin/inventory/products/${productId}/adjust`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export function getStockMovements(params: {
  page: number;
  size: number;
  productId?: number;
}) {
  const query = new URLSearchParams({
    page: String(params.page),
    size: String(params.size),
  });

  if (params.productId !== undefined) {
    query.set("productId", String(params.productId));
  }

  return request<InventoryPage<StockMovement>>(
    `/admin/inventory/movements?${query.toString()}`
  );
}


export type InventoryVariant = {
  id: number; productId: number; sku: string; size: string; color: string;
  stock: number; priceOverride: number | null; active: boolean;
};

export function getInventoryVariants(productId: number) {
  return request<InventoryVariant[]>(`/admin/products/${productId}/variants`);
}

export function adjustVariantStock(productId: number, variantId: number, payload: {
  quantity: number; action: "ADD" | "REMOVE" | "SET"; reason: string;
}) {
  return request<InventoryProduct>(`/admin/inventory/products/${productId}/variants/${variantId}/adjust`, {
    method: "POST", body: JSON.stringify(payload),
  });
}
