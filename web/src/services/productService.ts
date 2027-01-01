import type { Product } from "@/features/products/ProductCard";

const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL}/api`;

export type ProductQueryParams = {
  search?: string;
  category?: string;
  gender?: string;
  ageGroup?: string;
  subcategory?: string;
  productSize?: string;
  color?: string;
  brand?: string;
  fit?: string;
  minDiscount?: number;
  minRating?: number;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  size?: number;
  sort?: string;
};

export type SubcategoryFacet = {
  name: string;
  count: number;
};

export type ProductFacetsResponse = {
  subcategories: SubcategoryFacet[];
  sizes: string[];
  colors: string[];
  brands?: string[];
  fits?: string[];
};

export type ProductPageResponse = {
  content: Product[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
};

export type ProductImage = {
  id: number;
  imageUrl: string;
  displayOrder: number;
  isPrimary: boolean;
  createdAt: string;
};

export async function getProducts(
  params: ProductQueryParams = {}
): Promise<Product[]> {
  const data = await getProductsPage(params);

  return data.content;
}

export async function getProductsPage(
  params: ProductQueryParams = {}
): Promise<ProductPageResponse> {
  const searchParams = new URLSearchParams();

  if (params.search?.trim()) {
    searchParams.set(
      "search",
      params.search.trim()
    );
  }

  if (params.category?.trim()) {
    searchParams.set(
      "category",
      params.category.trim()
    );
  }

  if (params.gender?.trim()) {
    searchParams.set(
      "gender",
      params.gender.trim()
    );
  }

  if (params.ageGroup?.trim()) {
    searchParams.set(
      "ageGroup",
      params.ageGroup.trim()
    );
  }

  if (params.subcategory?.trim()) {
    searchParams.set(
      "subcategory",
      params.subcategory.trim()
    );
  }

  if (params.productSize?.trim()) {
    searchParams.set(
      "productSize",
      params.productSize.trim()
    );
  }

  if (params.color?.trim()) {
    searchParams.set(
      "color",
      params.color.trim()
    );
  }

  if (params.brand?.trim()) {
    searchParams.set(
      "brand",
      params.brand.trim()
    );
  }

  if (params.fit?.trim()) {
    searchParams.set(
      "fit",
      params.fit.trim()
    );
  }

  if (params.minDiscount !== undefined && params.minDiscount > 0) {
    searchParams.set(
      "minDiscount",
      String(params.minDiscount)
    );
  }

  if (params.minRating !== undefined && params.minRating > 0) {
    searchParams.set(
      "minRating",
      String(params.minRating)
    );
  }

  if (params.minPrice !== undefined) {
    searchParams.set(
      "minPrice",
      String(params.minPrice)
    );
  }

  if (params.maxPrice !== undefined) {
    searchParams.set(
      "maxPrice",
      String(params.maxPrice)
    );
  }

  if (params.page !== undefined) {
    searchParams.set(
      "page",
      String(params.page)
    );
  }

  if (params.size !== undefined) {
    searchParams.set(
      "size",
      String(params.size)
    );
  }

  if (params.sort?.trim()) {
    searchParams.set(
      "sort",
      params.sort.trim()
    );
  }

  const queryString =
    searchParams.toString();

  const url = queryString
    ? `${API_BASE_URL}/products?${queryString}`
    : `${API_BASE_URL}/products`;

  const response = await fetch(
    url,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch products: ${response.status}`
    );
  }

  return response.json();
}

// ==========================================
// Get deal products
// ==========================================

export async function getDealProducts(
  minimumDiscount = 20,
  page = 0,
  size = 8
): Promise<ProductPageResponse> {

  const searchParams =
    new URLSearchParams();

  searchParams.set(
    "minimumDiscount",
    String(minimumDiscount)
  );

  searchParams.set(
    "page",
    String(page)
  );

  searchParams.set(
    "size",
    String(size)
  );

  const response = await fetch(
    `${API_BASE_URL}/products/deals?${searchParams.toString()}`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch deal products: ${response.status}`
    );
  }

  return response.json();
}

export async function getProductBySlug(
  slug: string
): Promise<Product> {

  const response = await fetch(
    `${API_BASE_URL}/products/${encodeURIComponent(slug)}`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch product: ${response.status}`
    );
  }

  return response.json();
}

export async function getProductImages(
  productId: number
): Promise<ProductImage[]> {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/images`,
    {
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new Error(
      `Failed to fetch product images: ${response.status}`
    );
  }

  const data: unknown = await response.json();

  // Normal JSON array response
  if (Array.isArray(data)) {
    return data as ProductImage[];
  }

  // Handles wrapped collection responses
  if (
    data !== null &&
    typeof data === "object" &&
    "value" in data &&
    Array.isArray(data.value)
  ) {
    return data.value as ProductImage[];
  }

  return [];
}

// ==========================================
// Product size/color variants (Phase 4)
// ==========================================


export type ProductVariant = {
  id: number;
  productId: number;
  sku: string;
  size: string;
  color: string;
  stock: number;
  priceOverride: number | null;
  active: boolean;
};

export async function getProductVariants(slug: string): Promise<ProductVariant[]> {
  const response = await fetch(
    `${API_BASE_URL}/products/${encodeURIComponent(slug)}/variants`,
    { cache: "no-store" }
  );
  if (!response.ok) throw new Error(`Failed to fetch product variants: ${response.status}`);
  const data: unknown = await response.json();
  return Array.isArray(data) ? (data as ProductVariant[]) : [];
}

// ==========================================
// Storefront facets (subcategories, sizes, colors)
// ==========================================

export async function getProductFacets(
  gender?: string
): Promise<ProductFacetsResponse> {
  const searchParams = new URLSearchParams();

  if (gender?.trim()) {
    searchParams.set("gender", gender.trim());
  }

  const queryString = searchParams.toString();
  const url = queryString
    ? `${API_BASE_URL}/products/facets?${queryString}`
    : `${API_BASE_URL}/products/facets`;

  const response = await fetch(url, {
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch product facets: ${response.status}`);
  }

  return response.json();
}
