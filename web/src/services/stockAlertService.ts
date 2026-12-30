const API_BASE_URL = `${
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8081"
}/api`;

export async function subscribeStockAlert(payload: {
  productId: number;
  variantId?: number | null;
  size?: string | null;
  color?: string | null;
  email: string;
}): Promise<void> {
  const csrfRes = await fetch(`${API_BASE_URL}/auth/csrf`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });
  if (!csrfRes.ok) {
    throw new Error("Unable to initialize security.");
  }
  const cookie = document.cookie
    .split(";")
    .find((entry) => entry.trim().startsWith("XSRF-TOKEN="));
  const csrfHeaders: Record<string, string> = cookie
    ? {
        "X-XSRF-TOKEN": decodeURIComponent(
          cookie.split("=").slice(1).join("=").trim()
        ),
      }
    : {};

  const res = await fetch(`${API_BASE_URL}/stock-alerts`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", ...csrfHeaders },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    let message = "Unable to subscribe right now. Please try again.";
    try {
      const data = (await res.json()) as { message?: string };
      if (data?.message) message = data.message;
    } catch {
      // Keep fallback message
    }
    throw new Error(message);
  }
}
