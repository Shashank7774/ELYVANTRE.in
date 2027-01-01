const API_BASE_URL =
  `${process.env.NEXT_PUBLIC_API_URL}/api`;

export type AdminProduct = {
  id: number;
  slug: string;
  name: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  imageUrl: string;
  badge: string | null;
  stock: number;
  gender?: string | null;
  ageGroup?: string | null;
  subcategory?: string | null;
  description?: string | null;
  fabric?: string | null;
  fit?: string | null;
  washCare?: string | null;
  occasion?: string | null;
  modelInfo?: string | null;
  version: number;
  active: boolean;
};

export type AdminProductsPage = {
  content: AdminProduct[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
};

export type CreateAdminProductRequest = {
  name: string;
  slug: string;
  brand: string;
  category: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
  badge?: string;
  stock: number;
  gender?: string;
  ageGroup?: string;
  subcategory?: string;
  description?: string;
  fabric?: string;
  fit?: string;
  washCare?: string;
  occasion?: string;
  modelInfo?: string;
};

export type UpdateAdminProductRequest = {
  name?: string;
  slug?: string;
  brand?: string;
  category?: string;
  price?: number;
  originalPrice?: number;
  imageUrl?: string;
  badge?: string;
  stock?: number;
  gender?: string;
  ageGroup?: string;
  subcategory?: string;
  description?: string;
  fabric?: string;
  fit?: string;
  washCare?: string;
  occasion?: string;
  modelInfo?: string;
};

export type ProductImageUploadResponse = {
  imageUrl: string;
  fileName: string;
};

export class AdminProductApiError extends Error {
  status: number;

  constructor(
    message: string,
    status: number
  ) {
    super(message);
    this.name = "AdminProductApiError";
    this.status = status;

    Object.setPrototypeOf(
      this,
      AdminProductApiError.prototype
    );
  }
}

// ============================================================
// API ERROR HANDLER
// ============================================================

async function getApiError(
  response: Response,
  fallbackMessage: string
): Promise<AdminProductApiError> {
  let data: unknown = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  const errorData =
    data as { message?: string } | null;

  if (response.status === 401) {
    return new AdminProductApiError(
      "Your session has expired. Please sign in again.",
      401
    );
  }

  if (response.status === 403) {
    return new AdminProductApiError(
      "You do not have permission to manage products.",
      403
    );
  }

  return new AdminProductApiError(
    errorData?.message || fallbackMessage,
    response.status
  );
}

// ============================================================
// CSRF
// ============================================================

async function getCsrfToken(): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/auth/csrf`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to initialize security."
    );
  }
}

function getXsrfToken(): string {
  if (typeof document === "undefined") {
    throw new Error(
      "CSRF token is only available in the browser."
    );
  }

  const cookies = document.cookie.split(";");

  const xsrfCookie = cookies.find(
    (cookie) =>
      cookie
        .trim()
        .startsWith("XSRF-TOKEN=")
  );

  if (!xsrfCookie) {
    throw new Error(
      "Security token is missing. Please refresh and try again."
    );
  }

  const token = xsrfCookie
    .split("=")
    .slice(1)
    .join("=")
    .trim();

  if (!token) {
    throw new Error(
      "Security token is invalid."
    );
  }

  return decodeURIComponent(token);
}

// ============================================================
// GET ALL ADMIN PRODUCTS
// ============================================================

export async function getAdminProducts(
  page = 0,
  size = 10,
  filters?: { gender?: string; subcategory?: string; search?: string; active?: boolean }
): Promise<AdminProductsPage> {
  const params = new URLSearchParams({ page: String(page), size: String(size) });
  if (filters?.gender) params.set("gender", filters.gender);
  if (filters?.subcategory) params.set("subcategory", filters.subcategory);
  if (filters?.search) params.set("search", filters.search);
  if (filters?.active !== undefined) params.set("active", String(filters.active));
  const response = await fetch(
    `${API_BASE_URL}/admin/products?${params.toString()}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to load products."
    );
  }

  return response.json();
}

// Fetch every server page for a complete client-side admin search.
// This keeps the existing paginated endpoint and requires no database change.
export async function getAllAdminProducts(
  size = 100
): Promise<AdminProduct[]> {
  const firstPage = await getAdminProducts(0, size);
  const allProducts = [...firstPage.content];

  for (let page = 1; page < firstPage.totalPages; page += 1) {
    const response = await getAdminProducts(page, size);
    allProducts.push(...response.content);
  }

  return allProducts;
}

// ============================================================
// GET ADMIN PRODUCT BY ID
// ============================================================

export async function getAdminProductById(
  productId: number
): Promise<AdminProduct> {
  const response = await fetch(
    `${API_BASE_URL}/admin/products/${productId}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to load product."
    );
  }

  return response.json();
}

// ============================================================
// UPLOAD PRODUCT IMAGE
// ============================================================

export async function uploadAdminProductImage(
  file: File
): Promise<ProductImageUploadResponse> {

  if (!file) {
    throw new Error(
      "Please select an image."
    );
  }

  await getCsrfToken();

  const csrfToken =
    getXsrfToken();

  const formData =
    new FormData();

  formData.append(
    "file",
    file
  );

  const response = await fetch(
    `${API_BASE_URL}/admin/uploads/product-image`,
    {
      method: "POST",
      credentials: "include",

      headers: {
        "X-XSRF-TOKEN":
          csrfToken,
      },

      body: formData,

      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to upload product image."
    );
  }

  return response.json();
}

// ============================================================
// CREATE PRODUCT
// ============================================================

export async function createAdminProduct(
  request: CreateAdminProductRequest
): Promise<AdminProduct> {

  await getCsrfToken();

  const csrfToken =
    getXsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/admin/products`,
    {
      method: "POST",

      credentials: "include",

      headers: {
        "Content-Type":
          "application/json",

        "X-XSRF-TOKEN":
          csrfToken,
      },

      body: JSON.stringify(
        request
      ),

      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to create product."
    );
  }

  return response.json();
}

// ============================================================
// UPDATE PRODUCT
// ============================================================

export async function updateAdminProduct(
  productId: number,
  request: UpdateAdminProductRequest
): Promise<AdminProduct> {

  await getCsrfToken();

  const csrfToken =
    getXsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/admin/products/${productId}`,
    {
      method: "PATCH",

      credentials: "include",

      headers: {
        "Content-Type":
          "application/json",

        "X-XSRF-TOKEN":
          csrfToken,
      },

      body: JSON.stringify(
        request
      ),

      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to update product."
    );
  }

  return response.json();
}

// ============================================================
// DELETE PRODUCT
// ============================================================

export async function deleteAdminProduct(
  productId: number
): Promise<void> {
  await updateAdminProductStatus(productId, false);
}

export async function updateAdminProductStatus(
  productId: number,
  active: boolean
): Promise<AdminProduct> {
  await getCsrfToken();
  const response = await fetch(
    `${API_BASE_URL}/admin/products/${productId}/status?active=${active}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "X-XSRF-TOKEN": getXsrfToken() },
      cache: "no-store",
    }
  );
  if (!response.ok) {
    throw await getApiError(response, "Unable to update product status.");
  }
  return response.json();
}


export type AdminProductImage = {
  id: number;
  imageUrl: string;
  displayOrder: number;
  isPrimary: boolean;
  createdAt: string;
};

export async function getAdminProductImages(
  productId: number
): Promise<AdminProductImage[]> {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/images`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to load product gallery."
    );
  }

  const data = await response.json();

  return Array.isArray(data) ? data : data.value ?? [];
}

export async function addAdminProductImage(
  productId: number,
  imageUrl: string
): Promise<AdminProductImage> {
  await getCsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/admin/products/${productId}/images`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-XSRF-TOKEN": getXsrfToken(),
      },
      body: JSON.stringify({ imageUrl }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(response, "Unable to add image.");
  }

  return response.json();
}

export async function setAdminPrimaryProductImage(
  productId: number,
  imageId: number
): Promise<AdminProductImage> {
  await getCsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/admin/products/${productId}/images/${imageId}/primary`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "X-XSRF-TOKEN": getXsrfToken(),
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(response, "Unable to set primary image.");
  }

  return response.json();
}

export async function reorderAdminProductImages(
  productId: number,
  imageIds: number[]
): Promise<AdminProductImage[]> {
  await getCsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/admin/products/${productId}/images/reorder`,
    {
      method: "PUT",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-XSRF-TOKEN": getXsrfToken(),
      },
      body: JSON.stringify({ imageIds }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(response, "Unable to reorder images.");
  }

  return response.json();
}

export async function deleteAdminProductImage(
  productId: number,
  imageId: number
): Promise<void> {
  await getCsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/admin/products/${productId}/images/${imageId}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: {
        "X-XSRF-TOKEN": getXsrfToken(),
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(response, "Unable to delete image.");
  }
}


// ============================================================
// PRODUCT VARIANTS (Phase 4 - Admin Fashion Product Management)
// ============================================================

export type AdminProductVariant = {
  id: number;
  productId: number;
  sku: string;
  size: string;
  color: string;
  stock: number;
  priceOverride: number | null;
  active: boolean;
};

export type ProductVariantRequest = {
  sku: string;
  size: string;
  color: string;
  stock: number;
  priceOverride?: number | null;
  active: boolean;
};

async function adminVariantRequest<T>(
  productId: number,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  body?: ProductVariantRequest,
  variantId?: number
): Promise<T> {
  const url = `${API_BASE_URL}/admin/products/${productId}/variants${variantId ? `/${variantId}` : ""}`;
  const headers: Record<string, string> = {};
  if (method !== "GET") {
    await getCsrfToken();
    headers["X-XSRF-TOKEN"] = getXsrfToken();
    if (body) headers["Content-Type"] = "application/json";
  }
  const response = await fetch(url, {
    method, credentials: "include", cache: "no-store", headers,
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  if (!response.ok) throw await getApiError(response, "Unable to manage product variants.");
  if (method === "DELETE") return undefined as T;
  return response.json();
}

export async function getAdminProductVariants(productId: number) {
  return adminVariantRequest<AdminProductVariant[]>(productId, "GET");
}
export async function createAdminProductVariant(productId: number, request: ProductVariantRequest) {
  return adminVariantRequest<AdminProductVariant>(productId, "POST", request);
}
export async function updateAdminProductVariant(productId: number, variantId: number, request: ProductVariantRequest) {
  return adminVariantRequest<AdminProductVariant>(productId, "PATCH", request, variantId);
}
export async function deleteAdminProductVariant(productId: number, variantId: number) {
  return adminVariantRequest<void>(productId, "DELETE", undefined, variantId);
}
