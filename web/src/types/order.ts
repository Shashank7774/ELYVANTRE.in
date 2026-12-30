// ==========================================
// Customer Information
// ==========================================

export type CustomerInformation = {
  firstName: string;
  lastName: string;

  email: string;
  phone: string;

  address: string;
  city: string;
  state: string;
  pincode: string;
};

// ==========================================
// Order Item
// ==========================================
//
// This represents the product snapshot stored
// inside the backend order.
//
// We intentionally do NOT use CartItem here.
// CartItem represents the current shopping cart,
// while OrderItem represents historical order data.
// ==========================================

export type OrderItem = {
  productId: number;

  productName: string;
  productSlug: string;

  productImageUrl: string;

  unitPrice: number;
  quantity: number;
  lineTotal: number;
};

// ==========================================
// Order Status
// ==========================================

export type OrderStatus =
  | "PLACED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

// ==========================================
// Payment Method
// ==========================================

export type OrderPaymentMethod =
  | "COD"
  | "ONLINE";

// ==========================================
// Order
// ==========================================

export type Order = {
  id: number;

  orderNumber: string;

  createdAt: string;

  customer: CustomerInformation;

  items: OrderItem[];

  subtotal: number;

  deliveryCharge: number;

  couponCode?: string | null;

  discountAmount?: number;

  total: number;

  paymentMethod: OrderPaymentMethod;

  status: OrderStatus;
};