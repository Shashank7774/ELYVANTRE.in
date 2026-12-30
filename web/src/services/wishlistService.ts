
import type { Product } from "@/features/products/ProductCard";
import { getCsrfToken, getXsrfToken } from "@/services/authService";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081";
const BASE_URL = `${API_URL}/api/wishlist`;

async function getHeaders(method: "POST" | "DELETE") {
  await getCsrfToken();

  const token = getXsrfToken();

  if (!token) {
    throw new Error("Security token not found. Please refresh the page.");
  }

  return {
    "Content-Type": "application/json",
    "X-XSRF-TOKEN": token,
  };
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed (${response.status})`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

// Get logged-in user's wishlist from database
export async function getWishlist(): Promise<Product[]> {
  const response = await fetch(BASE_URL, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  return handleResponse<Product[]>(response);
}

// Add product to database wishlist
export async function addToWishlist(productId: number): Promise<Product> {
  const headers = await getHeaders("POST");

  const response = await fetch(`${BASE_URL}/${productId}`, {
    method: "POST",
    credentials: "include",
    headers,
  });

  return handleResponse<Product>(response);
}

// Remove product from database wishlist
export async function removeFromWishlist(productId: number): Promise<void> {
  const headers = await getHeaders("DELETE");

  const response = await fetch(`${BASE_URL}/${productId}`, {
    method: "DELETE",
    credentials: "include",
    headers,
  });

  return handleResponse<void>(response);
}

// Merge guest wishlist into logged-in user's database wishlist
export async function mergeWishlist(
  productIds: number[]
): Promise<Product[]> {
  const headers = await getHeaders("POST");

  const response = await fetch(`${BASE_URL}/merge`, {
    method: "POST",
    credentials: "include",
    headers,
    body: JSON.stringify(productIds),
  });

  return handleResponse<Product[]>(response);
}
