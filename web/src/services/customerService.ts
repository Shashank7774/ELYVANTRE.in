const API_BASE_URL = `${process.env.NEXT_PUBLIC_API_URL}/api`;

export interface Customer {
  id: number;
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  totalOrders: number;
  lifetimeSpending: number;
  customerType: "NEW" | "RETURNING";
  joinedAt: string;
}

export interface CustomerOrder {
  id: number;
  orderNumber: string;
  total: number;
  status: string;
  paymentMethod: string;
  createdAt: string;
}

export interface CustomerPage {
  content: Customer[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  first: boolean;
  last: boolean;
}

export interface CustomerDetails {
  customer: Customer;
  orders: {
    content: CustomerOrder[];
    totalElements: number;
    totalPages: number;
    number: number;
    size: number;
  };
  nonCancelledOrders: number;
  lifetimeSpending: number;
}
export interface CustomerStats {
  totalCustomers: number;
  newCustomers: number;
  returningCustomers: number;
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (response.status === 401 || response.status === 403) {
    throw new Error("Admin access required. Please login again.");
  }

  if (!response.ok) {
    throw new Error(`Request failed (${response.status})`);
  }

  return response.json() as Promise<T>;
}

export async function getCustomers(
  search = "",
  page = 0,
  size = 10,
): Promise<CustomerPage> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });

  if (search.trim()) {
    params.set("search", search.trim());
  }

  const response = await fetch(
    `${API_BASE_URL}/admin/customers?${params.toString()}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    },
  );

  return handleResponse<CustomerPage>(response);
}

export async function getCustomerDetails(
  customerId: number,
  page = 0,
  size = 10,
): Promise<CustomerDetails> {
  const params = new URLSearchParams({
    page: String(page),
    size: String(size),
  });

  const response = await fetch(
    `${API_BASE_URL}/admin/customers/${customerId}?${params.toString()}`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    },
  );

  return handleResponse<CustomerDetails>(response);
}

export async function getCustomerStats(): Promise<CustomerStats> {
  const response = await fetch(
    `${API_BASE_URL}/admin/customers/stats`,
    {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    }
  );

  return handleResponse<CustomerStats>(response);
}