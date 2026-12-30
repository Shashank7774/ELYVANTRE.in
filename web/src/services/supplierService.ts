
const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";

export type Supplier = {
  id: number;
  name: string;
  companyName?: string;
  phone?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  gstNumber?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type SupplierRequest = {
  name: string;
  companyName: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  gstNumber: string;
  active: boolean;
};

export type SupplierPage = {
  content: Supplier[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
};

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;

  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${name}=`));

  return cookie
    ? decodeURIComponent(cookie.substring(name.length + 1))
    : null;
}

async function getCsrfToken(): Promise<string> {
  const response = await fetch(`${API_URL}/api/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to initialize security token.");
  }

  const token = getCookie("XSRF-TOKEN");

  if (!token) {
    throw new Error("CSRF token missing. Please login again.");
  }

  return token;
}

async function supplierRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (options.body) {
    headers.set("Content-Type", "application/json");
  }

  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers.set("X-XSRF-TOKEN", await getCsrfToken());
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
      // Use default message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export async function getSuppliers(
  search = "",
  page = 0,
  size = 10
): Promise<SupplierPage> {
  const params = new URLSearchParams({
    search,
    page: String(page),
    size: String(size),
  });

  return supplierRequest<SupplierPage>(
    `/api/admin/suppliers?${params.toString()}`
  );
}

export async function getSupplier(id: number): Promise<Supplier> {
  return supplierRequest<Supplier>(
    `/api/admin/suppliers/${id}`
  );
}

export async function createSupplier(
  data: SupplierRequest
): Promise<Supplier> {
  return supplierRequest<Supplier>(
    "/api/admin/suppliers",
    {
      method: "POST",
      body: JSON.stringify(data),
    }
  );
}

export async function updateSupplier(
  id: number,
  data: SupplierRequest
): Promise<Supplier> {
  return supplierRequest<Supplier>(
    `/api/admin/suppliers/${id}`,
    {
      method: "PUT",
      body: JSON.stringify(data),
    }
  );
}

export async function deactivateSupplier(id: number): Promise<void> {
  await supplierRequest<void>(
    `/api/admin/suppliers/${id}`,
    {
      method: "DELETE",
    }
  );
}
