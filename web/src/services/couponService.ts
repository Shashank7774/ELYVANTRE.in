const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL}/api`;

export type CouponType = "PERCENTAGE" | "FIXED";

export type CouponResponse = {
  id: number;
  code: string;
  description: string | null;
  type: CouponType;
  discountValue: number;
  maximumDiscount: number | null;
  minimumOrderAmount: number;
  totalUsageLimit: number;
  perCustomerUsageLimit: number;
  usedCount: number;
  startAt: string;
  expiresAt: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export type CouponPage = {
  content: CouponResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
};

export type CouponPayload = {
  code: string;
  description?: string;
  type: CouponType;
  discountValue: number;
  maximumDiscount?: number | null;
  minimumOrderAmount: number;
  totalUsageLimit: number;
  perCustomerUsageLimit: number;
  startAt: string;
  expiresAt: string;
  active: boolean;
};

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string };
    return data?.message || fallback;
  } catch {
    return fallback;
  }
}

async function getCsrfHeader(): Promise<Record<string, string>> {
  const res = await fetch(`${API_BASE_URL}/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Unable to initialize security."));
  }
  const cookie = document.cookie
    .split(";")
    .find((entry) => entry.trim().startsWith("XSRF-TOKEN="));
  if (!cookie) {
    throw new Error("CSRF token missing. Please refresh and try again.");
  }
  const token = decodeURIComponent(cookie.split("=").slice(1).join("=").trim());
  return { "X-XSRF-TOKEN": token };
}

export async function getAdminCoupons(
  page = 0,
  size = 20,
  active?: boolean
): Promise<CouponPage> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });
  if (typeof active === "boolean") {
    params.set("active", String(active));
  }

  const res = await fetch(`${API_BASE_URL}/admin/coupons?${params.toString()}`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Failed to load coupons."));
  }
  return res.json();
}

export async function createAdminCoupon(
  payload: CouponPayload
): Promise<CouponResponse> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/admin/coupons`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...csrf },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Failed to create coupon."));
  }
  return res.json();
}

export async function updateAdminCoupon(
  id: number,
  payload: CouponPayload
): Promise<CouponResponse> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/admin/coupons/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...csrf },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Failed to update coupon."));
  }
  return res.json();
}

export async function toggleAdminCouponStatus(
  id: number,
  active: boolean
): Promise<CouponResponse> {
  const csrf = await getCsrfHeader();
  const res = await fetch(
    `${API_BASE_URL}/admin/coupons/${id}/status?active=${active}`,
    {
      method: "PATCH",
      credentials: "include",
      headers: csrf,
    }
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Failed to update coupon status."));
  }
  return res.json();
}

export async function deleteAdminCoupon(id: number): Promise<void> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/admin/coupons/${id}`, {
    method: "DELETE",
    credentials: "include",
    headers: csrf,
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Failed to delete coupon."));
  }
}

export async function getAvailableCoupons(
  page = 0,
  size = 20
): Promise<CouponPage> {
  const res = await fetch(
    `${API_BASE_URL}/coupons/available?page=${page}&size=${size}`,
    {
      credentials: "include",
      cache: "no-store",
    }
  );
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Failed to load available coupons."));
  }
  return res.json();
}
