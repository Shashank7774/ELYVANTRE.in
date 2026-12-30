
// ============================================================
// Raja Fashion - Admin Service
// ============================================================

const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL}/api`;

// ============================================================
// Dashboard Types
// ============================================================

export type AdminDashboardResponse = {
  totalOrders: number;
  placedOrders: number;
  confirmedOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  totalProducts: number;
  totalStockUnits: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  totalCategories: number;
};

export type SalesAnalyticsResponse = {
  period: string;
  revenue: number;
  orderCount: number;
};

export type SalesAnalyticsPeriod =
  | "day"
  | "week"
  | "month"
  | "year";

// ============================================================
// Order Types
// ============================================================

export type AdminOrderItem = {
  productId: number;
  productName: string;
  productSlug: string;
  productImageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

export type AdminOrder = {
  id: number;
  orderNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  deliveryCharge: number;
  couponCode?: string | null;
  discountAmount?: number;
  total: number;
  paymentMethod: "COD" | "ONLINE";
  status:
    | "PLACED"
    | "CONFIRMED"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED";
  createdAt: string;
  trackingId?: string | null;
  deliveredAt?: string | null;
  items: AdminOrderItem[];
};

export type AdminOrdersPage = {
  content: AdminOrder[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
};

// ============================================================
// API Error
// ============================================================

export class AdminApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "AdminApiError";
    this.status = status;

    Object.setPrototypeOf(
      this,
      AdminApiError.prototype
    );
  }
}

async function getApiError(
  response: Response,
  fallbackMessage: string
): Promise<AdminApiError> {
  let data: unknown = null;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  const errorData = data as {
    message?: string;
  } | null;

  if (response.status === 401) {
    return new AdminApiError(
      "Your session has expired. Please sign in again.",
      401
    );
  }

  if (response.status === 403) {
    return new AdminApiError(
      "You do not have permission to access the admin panel.",
      403
    );
  }

  return new AdminApiError(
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

  const cookie = document.cookie
    .split(";")
    .find((item) =>
      item.trim().startsWith("XSRF-TOKEN=")
    );

  if (!cookie) {
    throw new Error(
      "Security token is missing. Please refresh and try again."
    );
  }

  const token = cookie
    .split("=")
    .slice(1)
    .join("=")
    .trim();

  if (!token) {
    throw new Error("Security token is invalid.");
  }

  return decodeURIComponent(token);
}

// ============================================================
// GET ADMIN DASHBOARD
// ============================================================

export async function getAdminDashboard():
  Promise<AdminDashboardResponse> {
  const response = await fetch(
    `${API_BASE_URL}/admin/dashboard`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to load admin dashboard."
    );
  }

  return response.json();
}

// ============================================================
// GET SALES ANALYTICS
// ============================================================

export async function getAdminSalesAnalytics(
  period: SalesAnalyticsPeriod = "day"
): Promise<SalesAnalyticsResponse[]> {
  const response = await fetch(
    `${API_BASE_URL}/admin/dashboard/sales?period=${period}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to load sales analytics."
    );
  }

  return response.json();
}

// ============================================================
// GET ADMIN ORDERS
// ============================================================

export async function getAdminOrders(
  page = 0,
  size = 10
): Promise<AdminOrdersPage> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
    sort: "createdAt,desc",
  });

  const response = await fetch(
    `${API_BASE_URL}/admin/orders?${params.toString()}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to load admin orders."
    );
  }

  return response.json();
}

// ============================================================
// UPDATE ADMIN ORDER STATUS
// ============================================================

export async function updateAdminOrderStatus(
  orderNumber: string,
  status: AdminOrder["status"],
  trackingId?: string
): Promise<AdminOrder> {
  if (!orderNumber.trim()) {
    throw new Error("Order number is required.");
  }

  await getCsrfToken();

  const csrfToken = getXsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/admin/orders/${encodeURIComponent(
      orderNumber.trim()
    )}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "X-XSRF-TOKEN": csrfToken,
      },
      credentials: "include",
      body: JSON.stringify({ status }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw await getApiError(
      response,
      "Unable to update order status."
    );
  }

  return response.json();
}
