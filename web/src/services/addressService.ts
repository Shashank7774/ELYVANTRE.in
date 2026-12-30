const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

export type SavedAddress = {
  id: number;
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
  updatedAt: string;
};

export type AddressPayload = {
  label: string;
  recipientName: string;
  phone: string;
  addressLine: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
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
    throw new Error("Security token missing. Please refresh and try again.");
  }
  return {
    "X-XSRF-TOKEN": decodeURIComponent(cookie.split("=").slice(1).join("=").trim()),
  };
}

export async function getSavedAddresses(): Promise<SavedAddress[]> {
  const res = await fetch(`${API_BASE_URL}/addresses`, {
    credentials: "include",
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Unable to load saved addresses."));
  }
  return res.json();
}

export async function createAddress(payload: AddressPayload): Promise<SavedAddress> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/addresses`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...csrf },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Unable to save address."));
  }
  return res.json();
}

export async function updateAddress(
  id: number,
  payload: AddressPayload
): Promise<SavedAddress> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/addresses/${id}`, {
    method: "PUT",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...csrf },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Unable to update address."));
  }
  return res.json();
}

export async function setDefaultAddress(id: number): Promise<SavedAddress> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/addresses/${id}/default`, {
    method: "PATCH",
    credentials: "include",
    headers: { ...csrf },
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Unable to update default address."));
  }
  return res.json();
}

export async function deleteAddress(id: number): Promise<void> {
  const csrf = await getCsrfHeader();
  const res = await fetch(`${API_BASE_URL}/addresses/${id}`, {
    method: "DELETE",
    credentials: "include",
    headers: { ...csrf },
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, "Unable to delete address."));
  }
}
