import type {
  AdjustStockInput,
  AdminLoginInput,
  AuthTokenPayload,
  AuthVerifyResponse,
  CreateProductInput,
  CreatePurchaseInput,
  CreateSubscriptionPlanInput,
  CreateStaffInput,
  CreateSupplierInput,
  GstSlabOption,
  OwnerDashboard,
  OwnerSubscriptionStatus,
  PaginatedAdminTenants,
  PaginatedAuditLogs,
  PaginatedProducts,
  PaginatedPurchases,
  PaginatedSuppliers,
  Product,
  Purchase,
  PurchasePaymentStatus,
  RecordSupplierPaymentInput,
  RenewSubscriptionInput,
  SubscriptionCheckoutSession,
  SubscriptionPaymentConfig,
  SubscriptionPaymentRecord,
  VerifySubscriptionPaymentInput,
  SalesSummary,
  Shop,
  SignupInput,
  StaffMember,
  SubscriptionPlan,
  Supplier,
  SupplierLedger,
  UpdateShopInput,
  UpdateStaffInput,
  UpdateSubscriptionPlanInput,
  UpdateTenantSubscriptionInput,
} from '@shop-os/shared-types';
import { UserRole } from '@shop-os/shared-types';
import { getToken } from './auth-storage';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(options.headers ?? {}),
  };
  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const message =
      typeof body.message === 'string'
        ? body.message
        : Array.isArray(body.message)
          ? body.message.join(', ')
          : `Request failed (${res.status})`;
    throw new Error(message);
  }

  return res.json();
}

export async function requestOtp(phone: string) {
  return apiFetch<{ message: string }>('/auth/otp', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function verifyOtp(phone: string, otp: string) {
  return apiFetch<AuthVerifyResponse>('/auth/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, otp }),
  });
}

export async function requestSignupOtp(phone: string) {
  return apiFetch<{ message: string }>('/auth/signup/otp', {
    method: 'POST',
    body: JSON.stringify({ phone }),
  });
}

export async function signup(input: SignupInput) {
  return apiFetch<AuthVerifyResponse>('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function adminLogin(input: AdminLoginInput) {
  return apiFetch<AuthVerifyResponse>('/auth/admin/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchOwnerSubscription() {
  return apiFetch<OwnerSubscriptionStatus>('/subscription/me');
}

export async function fetchSubscriptionPlans() {
  return apiFetch<
    Pick<
      SubscriptionPlan,
      | 'id'
      | 'name'
      | 'priceInPaise'
      | 'billingCycle'
      | 'maxShops'
      | 'maxStaffPerShop'
      | 'maxProducts'
    >[]
  >('/subscription/plans');
}

export async function renewSubscription(input: RenewSubscriptionInput) {
  return apiFetch<OwnerSubscriptionStatus>('/subscription/renew', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchSubscriptionPaymentConfig() {
  return apiFetch<SubscriptionPaymentConfig>('/subscription/payment-config');
}

export async function createSubscriptionCheckout(planId: string) {
  return apiFetch<SubscriptionCheckoutSession>('/subscription/checkout', {
    method: 'POST',
    body: JSON.stringify({ planId }),
  });
}

export async function verifySubscriptionPayment(
  input: VerifySubscriptionPaymentInput,
) {
  return apiFetch<OwnerSubscriptionStatus>('/subscription/verify-payment', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchSubscriptionPayments() {
  return apiFetch<SubscriptionPaymentRecord[]>('/subscription/payments');
}

export async function adjustProductStock(id: string, input: AdjustStockInput) {
  return apiFetch<Product>(`/products/${id}/adjust-stock`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchShops() {
  return apiFetch<Shop[]>('/shops');
}

export async function updateShop(id: string, input: UpdateShopInput) {
  return apiFetch<Shop>(`/shops/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function fetchStaff() {
  return apiFetch<StaffMember[]>('/staff');
}

export async function createStaff(input: CreateStaffInput) {
  return apiFetch<StaffMember>('/staff', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateStaff(id: string, input: UpdateStaffInput) {
  return apiFetch<StaffMember>(`/staff/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function fetchProducts(page = 1, search = '') {
  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (search) params.set('search', search);
  return apiFetch<PaginatedProducts>(`/products?${params}`);
}

export async function fetchGstSlabs() {
  return apiFetch<GstSlabOption[]>('/products/gst-slabs');
}

export async function createProduct(input: CreateProductInput) {
  return apiFetch<Product>('/products', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchSuppliers(page = 1, search = '') {
  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (search) params.set('search', search);
  return apiFetch<PaginatedSuppliers>(`/suppliers?${params}`);
}

export async function createSupplier(input: CreateSupplierInput) {
  return apiFetch<Supplier>('/suppliers', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchSupplierLedger(supplierId: string) {
  return apiFetch<SupplierLedger>(`/suppliers/${supplierId}/ledger`);
}

export async function recordSupplierPayment(
  supplierId: string,
  input: RecordSupplierPaymentInput,
) {
  return apiFetch(`/suppliers/${supplierId}/payments`, {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function fetchDailyReport(date?: string) {
  const params = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiFetch<SalesSummary>(`/reports/daily${params}`);
}

export async function fetchDashboard() {
  return apiFetch<OwnerDashboard>('/reports/dashboard');
}

export async function fetchPurchases(page = 1, supplierId?: string) {
  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (supplierId) params.set('supplierId', supplierId);
  return apiFetch<PaginatedPurchases>(`/purchases?${params}`);
}

export async function fetchPurchase(id: string) {
  return apiFetch<Purchase>(`/purchases/${id}`);
}

export async function createPurchase(input: CreatePurchaseInput) {
  return apiFetch<Purchase>('/purchases', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function receivePurchase(id: string) {
  return apiFetch<Purchase>(`/purchases/${id}/receive`, { method: 'PATCH' });
}

export async function updatePurchasePaymentStatus(
  id: string,
  paymentStatus: PurchasePaymentStatus,
) {
  return apiFetch<Purchase>(`/purchases/${id}/payment-status`, {
    method: 'PATCH',
    body: JSON.stringify({ paymentStatus }),
  });
}

export async function fetchAdminTenants(page = 1, search = '') {
  const params = new URLSearchParams({ page: String(page), limit: '20' });
  if (search) params.set('search', search);
  return apiFetch<PaginatedAdminTenants>(`/admin/tenants?${params}`);
}

export async function fetchAdminPlans() {
  return apiFetch<SubscriptionPlan[]>('/admin/plans');
}

export async function createAdminPlan(input: CreateSubscriptionPlanInput) {
  return apiFetch<SubscriptionPlan>('/admin/plans', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function updateAdminPlan(
  id: string,
  input: UpdateSubscriptionPlanInput,
) {
  return apiFetch<SubscriptionPlan>(`/admin/plans/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function updateTenantSubscription(
  tenantId: string,
  input: UpdateTenantSubscriptionInput,
) {
  return apiFetch(`/admin/tenants/${tenantId}/subscription`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export async function fetchAuditLogs(page = 1) {
  const params = new URLSearchParams({ page: String(page), limit: '50' });
  return apiFetch<PaginatedAuditLogs>(`/admin/audit-logs?${params}`);
}

export function isSuperAdmin(user: AuthTokenPayload | null) {
  return user?.role === UserRole.SUPER_ADMIN;
}
