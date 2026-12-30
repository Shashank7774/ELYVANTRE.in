const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

export type ServerCartItem = {
  cartKey: string;
  productId: number;
  slug: string;
  name: string;
  brand: string;
  category: string;
  gender?: string | null;
  ageGroup?: string | null;
  subcategory?: string | null;
  price: number;
  originalPrice: number;
  rating: number;
  reviews: number;
  imageUrl: string;
  badge?: string | null;
  productStock: number;
  variantId?: number | null;
  variantSku?: string | null;
  variantSize?: string | null;
  variantColor?: string | null;
  variantStock?: number | null;
  variantPriceOverride?: number | null;
  variantActive?: boolean | null;
  quantity: number;
};

export type CartItemSyncPayload = {
  productId: number;
  variantId?: number | null;
  quantity: number;
};

async function getCsrfHeader(): Promise<Record<string, string>> {
  const res = await fetch(`${API_BASE_URL}/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error("Unable to initialize security.");
  }
  const cookie = document.cookie
    .split(";")
    .find((entry) => entry.trim().startsWith("XSRF-TOKEN="));
  if (!cookie) {
    throw new Error("Security token missing.");
  }
  return {
    "X-XSRF-TOKEN": decodeURIComponent(cookie.split("=").slice(1).join("=").trim()),
  };
}

export async function fetchServerCart(): Promise<ServerCartItem[]> {
  const res = await fetch(`${API_BASE_URL}/cart`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to load cart.");
  return res.json();
}

export async function mergeServerCart(
  items: CartItemSyncPayload[]
): Promise<ServerCartItem[]> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/cart/merge`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...csrf },
    body: JSON.stringify(items),
  });
  if (!res.ok) throw new Error("Failed to merge cart.");
  return res.json();
}

export async function upsertServerCartItem(
  payload: CartItemSyncPayload
): Promise<ServerCartItem[]> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/cart/items`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...csrf },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to sync cart item.");
  return res.json();
}

export async function updateServerCartItem(
  cartKey: string,
  quantity: number
): Promise<ServerCartItem[]> {
  const csrf = await getCsrfHeader();
  const res = await fetch(
    `${API_BASE_URL}/cart/items/${encodeURIComponent(cartKey)}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json", ...csrf },
      body: JSON.stringify({ quantity }),
    }
  );
  if (!res.ok) throw new Error("Failed to update cart item.");
  return res.json();
}

export async function removeServerCartItem(
  cartKey: string
): Promise<ServerCartItem[]> {
  const csrf = await getCsrfHeader();
  const res = await fetch(
    `${API_BASE_URL}/cart/items/${encodeURIComponent(cartKey)}`,
    {
      method: "DELETE",
      credentials: "include",
      headers: { ...csrf },
    }
  );
  if (!res.ok) throw new Error("Failed to remove cart item.");
  return res.json();
}

export async function clearServerCart(): Promise<void> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/cart`, {
    method: "DELETE",
    credentials: "include",
    headers: { ...csrf },
  });
  if (!res.ok) throw new Error("Failed to clear cart.");
}
