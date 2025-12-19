import type {
  AuthCredentials,
  Customer,
  CustomerPayment,
  MilkEntry,
  Order,
  Shop,
  Transaction,
  User,
  Staff,
  StaffAttendance,
} from "@shared/schema";

const API_URL = "/api";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
    },
    ...options,
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message || "Request failed");
  }
  // Some endpoints (e.g. DELETE) return 204 No Content
  if (res.status === 204) {
    return undefined as T;
  }

  return res.json() as Promise<T>;
}

export function login(credentials: AuthCredentials): Promise<{ user: User }> {
  return request(`${API_URL}/auth/login`, {
    method: "POST",
    body: JSON.stringify(credentials),
  });
}

export function register(
  data: AuthCredentials & { name: string },
): Promise<{ user: User }> {
  return request(`${API_URL}/auth/register`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function fetchShops(ownerId: string): Promise<{ shops: Shop[] }> {
  return request(`${API_URL}/shops?ownerId=${ownerId}`);
}

export function createShop(data: Omit<Shop, "id">): Promise<{ shop: Shop }> {
  return request(`${API_URL}/shops`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateShop(
  id: string,
  data: Partial<Omit<Shop, "id" | "ownerId">>,
): Promise<{ shop: Shop }> {
  return request(`${API_URL}/shops/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function fetchCustomers(
  shopId: string,
): Promise<{ customers: Customer[] }> {
  return request(`${API_URL}/customers?shopId=${shopId}`);
}

export function createCustomer(
  data: Omit<Customer, "id" | "balance"> & { balance?: number },
): Promise<{ customer: Customer }> {
  return request(`${API_URL}/customers`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function fetchCustomer(
  id: string,
): Promise<{ customer: Customer }> {
  return request(`${API_URL}/customers/${id}`);
}

export function updateCustomer(
  id: string,
  data: Partial<Omit<Customer, "id" | "shopId">>,
): Promise<{ customer: Customer }> {
  return request(`${API_URL}/customers/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteCustomer(id: string): Promise<void> {
  return request(`${API_URL}/customers/${id}`, {
    method: "DELETE",
  });
}

export function fetchTransactions(
  shopId: string,
  date?: string,
  startDate?: string,
  endDate?: string,
): Promise<{ transactions: Transaction[] }> {
  const query = new URLSearchParams({
    shopId,
    ...(date ? { date } : {}),
    ...(startDate ? { startDate } : {}),
    ...(endDate ? { endDate } : {})
  });
  return request(`${API_URL}/transactions?${query.toString()}`);
}

export function createTransaction(
  data: Omit<Transaction, "id">,
): Promise<{ transaction: Transaction }> {
  return request(`${API_URL}/transactions`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function fetchMilkEntries(
  shopId: string,
  date?: string,
  month?: string,
): Promise<{ entries: MilkEntry[] }> {
  const query = new URLSearchParams({
    shopId,
    ...(date ? { date } : {}),
    ...(month ? { month } : {}),
  });
  return request(`${API_URL}/milk-entries?${query.toString()}`);
}

export function createMilkEntry(
  data: Omit<MilkEntry, "id">,
): Promise<{ entry: MilkEntry }> {
  return request(`${API_URL}/milk-entries`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function deleteTransaction(id: string): Promise<void> {
  return request(`${API_URL}/transactions/${id}/delete`, {
    method: "POST",
  });
}

export function deleteOrder(id: string): Promise<void> {
  return request(`${API_URL}/orders/${id}/delete`, {
    method: "POST",
  });
}

export function deleteMilkEntry(id: string): Promise<void> {
  return request(`${API_URL}/milk-entries/${id}`, {
    method: "DELETE",
  });
}


export function fetchOrders(
  shopId: string,
  date?: string,
  startDate?: string,
): Promise<{ orders: Order[] }> {
  const query = new URLSearchParams({
    shopId,
    ...(date ? { date } : {}),
    ...(startDate ? { startDate } : {})
  });
  return request(`${API_URL}/orders?${query.toString()}`);
}

export function createOrder(
  data: Omit<Order, "id">,
): Promise<{ order: Order }> {
  return request(`${API_URL}/orders`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function fetchStaff(
  shopId: string,
  date?: string,
): Promise<{ staff: Staff[] }> {
  const query = new URLSearchParams({ shopId, ...(date ? { date } : {}) });
  return request(`${API_URL}/staff?${query.toString()}`);
}

export function createStaff(
  data: Omit<Staff, "id">,
): Promise<{ staff: Staff }> {
  return request(`${API_URL}/staff`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function updateStaff(
  id: string,
  data: Partial<Omit<Staff, "id" | "shopId">>,
): Promise<{ staff: Staff }> {
  return request(`${API_URL}/staff/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export function deleteStaff(id: string): Promise<void> {
  return request(`${API_URL}/staff/${id}`, {
    method: "DELETE",
  });
}

export function fetchStaffAttendance(
  shopId: string,
  month?: string,
  staffId?: string,
): Promise<{ entries: StaffAttendance[] }> {
  const query = new URLSearchParams({
    shopId,
    ...(month ? { month } : {}),
    ...(staffId ? { staffId } : {}),
  });
  return request(`${API_URL}/staff-attendance?${query.toString()}`);
}

export function setStaffAttendance(
  data: Omit<StaffAttendance, "id">,
): Promise<{ entry: StaffAttendance }> {
  return request(`${API_URL}/staff-attendance`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function fetchCustomerPayments(
  customerId: string,
): Promise<{ payments: CustomerPayment[] }> {
  return request(`${API_URL}/customers/${customerId}/payments`);
}

export function createCustomerPayment(
  customerId: string,
  data: Omit<CustomerPayment, "id" | "customerId">,
): Promise<{ payment: CustomerPayment }> {
  return request(`${API_URL}/customers/${customerId}/payments`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

