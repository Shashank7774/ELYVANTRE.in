import type { CartItem } from "@/context/CartContext";

const API_BASE_URL =
  `${process.env.NEXT_PUBLIC_API_URL}/api`;

// ==========================================
// Create Order Request
// ==========================================

export type CreateOrderRequest = {
  firstName: string;
  lastName: string;

  email: string;
  phone: string;

  address: string;
  city: string;
  state: string;
  pincode: string;

  paymentMethod: "COD" | "ONLINE";

  couponCode?: string | null;

  items: {
    productId: number;
    quantity: number;
    variantId?: number;
  }[];
};

// ==========================================
// Order Item Response
// ==========================================

export type OrderItemResponse = {
  productId: number;

  productName: string;
  productSlug: string;

  // Product image snapshot stored with order
  productImageUrl: string;
  variantId?: number | null;
  variantSku?: string | null;
  variantSize?: string | null;
  variantColor?: string | null;

  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

// ==========================================
// Order Response
// ==========================================

export type OrderResponse = {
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
  couponCode: string | null;
  discountAmount: number;
  total: number;

  paymentMethod: "COD" | "ONLINE";

  status: string;

  createdAt: string;

  items: OrderItemResponse[];
};

// ==========================================
// API Error
// ==========================================

export class ApiError extends Error {
  status: number;

  code?: string;

  productId?: number;
  productName?: string;

  requestedQuantity?: number;
  availableQuantity?: number;

  constructor(
    message: string,
    status: number,
    options?: {
      code?: string;
      productId?: number;
      productName?: string;
      requestedQuantity?: number;
      availableQuantity?: number;
    }
  ) {
    super(message);

    this.name = "ApiError";

    this.status = status;

    this.code = options?.code;

    this.productId =
      options?.productId;

    this.productName =
      options?.productName;

    this.requestedQuantity =
      options?.requestedQuantity;

    this.availableQuantity =
      options?.availableQuantity;

    // Required for proper instanceof
    // behavior in some JavaScript environments.
    Object.setPrototypeOf(
      this,
      ApiError.prototype
    );
  }
}

// ==========================================
// Structured Stock Conflict Error
// ==========================================

export type StockConflictError = {
  status: 409;

  code: "INSUFFICIENT_STOCK";

  message: string;

  productId: number;

  productName: string;

  requestedQuantity: number;

  availableQuantity: number;

  timestamp: string;
};

// ==========================================
// Parse API Error
// ==========================================

async function getApiError(
  response: Response,
  fallbackMessage: string
): Promise<ApiError> {

  let data: any = null;

  // ----------------------------------------
  // Try to read JSON response
  // ----------------------------------------

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  // ========================================
  // Insufficient Stock
  // ========================================

  if (
    response.status === 409 &&
    data?.code ===
      "INSUFFICIENT_STOCK"
  ) {
    return new ApiError(
      data.message ||
        "Insufficient stock.",
      response.status,
      {
        code: data.code,

        productId:
          data.productId,

        productName:
          data.productName,

        requestedQuantity:
          data.requestedQuantity,

        availableQuantity:
          data.availableQuantity,
      }
    );
  }

  // ========================================
  // Unauthorized
  // ========================================

  if (response.status === 401) {
    return new ApiError(
      data?.message ||
        "Your session has expired. Please sign in again.",
      401
    );
  }

  // ========================================
  // Forbidden / CSRF
  // ========================================

  if (response.status === 403) {
    return new ApiError(
      data?.message ||
        "Security validation failed. Please refresh the page and try again.",
      403
    );
  }

  // ========================================
  // Generic API Error
  // ========================================

  return new ApiError(
    data?.message ||
      fallbackMessage,
    response.status
  );
}

// ==========================================
// Get CSRF Token
// ==========================================
//
// The backend creates the XSRF-TOKEN cookie.
// The cookie is intentionally readable by JavaScript
// because the frontend needs to send its value in the
// X-XSRF-TOKEN request header.
//
// ==========================================

async function getCsrfToken(): Promise<void> {

  const response =
    await fetch(
      `${API_BASE_URL}/auth/csrf`,
      {
        method: "GET",

        credentials:
          "include",

        cache: "no-store",
      }
    );

  if (!response.ok) {

    const apiError =
      await getApiError(
        response,
        "Unable to initialize security."
      );

    throw apiError;
  }
}

// ==========================================
// Read XSRF Token From Cookie
// ==========================================

function getXsrfToken(): string {

  if (
    typeof document ===
    "undefined"
  ) {
    throw new Error(
      "CSRF token is only available in the browser."
    );
  }

  const cookies =
    document.cookie.split(";");

  const xsrfCookie =
    cookies.find(
      (cookie) =>
        cookie
          .trim()
          .startsWith(
            "XSRF-TOKEN="
          )
    );

  if (!xsrfCookie) {
    throw new Error(
      "Security token is missing. Please refresh and try again."
    );
  }

  const token =
    xsrfCookie
      .split("=")
      .slice(1)
      .join("=")
      .trim();

  if (!token) {
    throw new Error(
      "Security token is invalid."
    );
  }

  return decodeURIComponent(
    token
  );
}

// ==========================================
// Create Order
// ==========================================

export async function createOrder(
  request: CreateOrderRequest
): Promise<OrderResponse> {

  // ----------------------------------------
  // Initialize CSRF protection
  // ----------------------------------------

  await getCsrfToken();

  const csrfToken =
    getXsrfToken();

  // ----------------------------------------
  // Send authenticated order request
  // ----------------------------------------

  const response =
    await fetch(
      `${API_BASE_URL}/orders`,
      {
        method: "POST",

        headers: {
          "Content-Type":
            "application/json",

          "X-XSRF-TOKEN":
            csrfToken,
        },

        // Sends JSESSIONID so Spring Security
        // can identify the logged-in customer.
        credentials:
          "include",

        body:
          JSON.stringify(
            request
          ),

        cache:
          "no-store",
      }
    );

  // ----------------------------------------
  // Handle API errors
  // ----------------------------------------

  if (!response.ok) {

    const apiError =
      await getApiError(
        response,
        "Unable to place order."
      );

    throw apiError;
  }

  // ----------------------------------------
  // Successful order
  // ----------------------------------------

  return response.json();
}

// ==========================================
// Coupon Validation Response
// ==========================================

export type CouponValidationResponse = {
  valid: boolean;
  code: string;
  message: string;
  cartSubtotal: number;
  discountAmount: number;
  payableAmount: number;
};

// ==========================================
// Validate Coupon
// ==========================================

export async function validateCoupon(
  code: string,
  cartSubtotal: number
): Promise<CouponValidationResponse> {

  await getCsrfToken();

  const xsrfToken = getXsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/coupons/validate`,
    {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
        ...(xsrfToken ? { "X-XSRF-TOKEN": xsrfToken }: {}),
      },

      credentials: "include",

      body: JSON.stringify({
        code: code.trim().toUpperCase(),
        cartSubtotal,
      }),

      cache: "no-store",
    }
  );

  if (!response.ok) {
    const apiError = await getApiError(
      response,
      "Unable to validate coupon."
    );

    throw apiError;
  }

  return response.json();
}

// ==========================================
// Cancel Customer Order
// ==========================================

export async function cancelOrder(
  orderNumber: string
): Promise<OrderResponse> {

  if (!orderNumber.trim()) {
    throw new Error("Order number is required.");
  }

  // Initialize CSRF protection.
  await getCsrfToken();

  const csrfToken = getXsrfToken();

  const response = await fetch(
    `${API_BASE_URL}/orders/${encodeURIComponent(
      orderNumber.trim()
    )}/cancel`,
    {
      method: "PATCH",

      headers: {
        "Content-Type": "application/json",
        "X-XSRF-TOKEN": csrfToken,
      },

      credentials: "include",
      cache: "no-store",
    }
  );

  if (!response.ok) {
    const apiError = await getApiError(
      response,
      "Unable to cancel this order."
    );

    throw apiError;
  }

  return response.json();
}

// ==========================================
// Get Order by Order Number
// ==========================================

export async function getOrderByOrderNumber(
  orderNumber: string
): Promise<OrderResponse> {

  if (!orderNumber.trim()) {
    throw new Error(
      "Order number is required."
    );
  }

  const response =
    await fetch(
      `${API_BASE_URL}/orders/${encodeURIComponent(
        orderNumber.trim()
      )}`,
      {
        method: "GET",

        // Sends authenticated session cookie.
        credentials:
          "include",

        cache:
          "no-store",
      }
    );

  // ----------------------------------------
  // Handle errors
  // ----------------------------------------

  if (!response.ok) {

    const apiError =
      await getApiError(
        response,
        response.status === 401
          ? "Please sign in to view this order."
          : "Unable to load order."
      );

    throw apiError;
  }

  return response.json();
}

// ==========================================
// Get My Orders
// ==========================================

export async function getMyOrders(
  page = 0,
  size = 10
): Promise<{
  content: OrderResponse[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}> {

  const response =
    await fetch(
      `${API_BASE_URL}/orders/my-orders?page=${page}&size=${size}`,
      {
        method: "GET",

        // Sends authenticated JSESSIONID.
        credentials:
          "include",

        cache:
          "no-store",
      }
    );

  // ----------------------------------------
  // Handle errors
  // ----------------------------------------

  if (!response.ok) {

    const apiError =
      await getApiError(
        response,
        response.status === 401
          ? "Please sign in to view your orders."
          : "Unable to load your orders."
      );

    throw apiError;
  }

  return response.json();
}

// ==========================================
// Convert Cart → Create Order Request
// ==========================================
//
// Only productId + quantity are sent.
//
// Backend calculates:
//
// - Product price
// - Stock
// - Subtotal
// - Delivery charge
// - Total
//
// ==========================================

export function createOrderRequestFromCart(
  customer: Omit<
    CreateOrderRequest,
    "paymentMethod" | "items"
  >,

  paymentMethod:
    | "COD"
    | "ONLINE",

  items: CartItem[]
): CreateOrderRequest {

  return {
    ...customer,

    paymentMethod,

    items:
      items.map(
        (item) => ({
          productId:
            item.product.id,

          quantity:
            item.quantity,
          ...(item.variant?.id ? { variantId: item.variant.id } : {}),
        })
      ),
  };
}