/** Shared types between NestJS API and Next.js web. */

export enum UserRole {
  SUPER_ADMIN = 'SUPER_ADMIN',
  OWNER = 'OWNER',
  STAFF = 'STAFF',
}

export enum SubscriptionStatus {
  TRIAL = 'TRIAL',
  ACTIVE = 'ACTIVE',
  GRACE = 'GRACE',
  EXPIRED = 'EXPIRED',
  SUSPENDED = 'SUSPENDED',
}

export enum BillSyncStatus {
  PENDING = 'PENDING',
  SYNCING = 'SYNCING',
  SYNCED = 'SYNCED',
  FAILED = 'FAILED',
}

export interface HealthResponse {
  status: 'ok';
  service: 'shop-os-api';
  timestamp: string;
}

export interface Shop {
  id: string;
  tenantId: string;
  name: string;
  shopType: string;
  address: string | null;
  gstin: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateShopInput {
  name?: string;
  shopType?: string;
  address?: string;
  gstin?: string;
}

export interface PlanUsageLimit {
  used: number;
  limit: number | null;
}

export interface SubscriptionPlanUsage {
  shops: PlanUsageLimit;
  staffPerShop: PlanUsageLimit;
  products: PlanUsageLimit;
}

export interface SubscriptionRenewalReminder {
  daysRemaining: number;
  urgency: 'week' | 'day';
}

export interface SubscriptionPaymentRecord {
  id: string;
  planId: string;
  planName: string;
  amountInPaise: number;
  paidAt: string;
  razorpayPaymentId: string | null;
}

export interface SubscriptionPaymentConfig {
  razorpayEnabled: boolean;
  keyId: string | null;
}

export interface SubscriptionCheckoutSession {
  orderId: string;
  amountInPaise: number;
  currency: string;
  keyId: string;
  planId: string;
  planName: string;
}

export interface VerifySubscriptionPaymentInput {
  planId: string;
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}

export interface RenewSubscriptionInput {
  planId: string;
}

export interface SignupInput {
  phone: string;
  otp: string;
  ownerName: string;
  shopName: string;
  shopType: string;
  planId?: string;
}

export interface AuthTokenPayload {
  userId: string;
  tenantId: string;
  role: UserRole;
  shopId?: string;
}

export interface AuthVerifyResponse {
  accessToken: string;
  user: AuthTokenPayload;
}

export interface AdminLoginInput {
  email: string;
  password: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  priceInPaise: number;
  billingCycle: string;
  maxShops: number;
  maxStaffPerShop: number;
  maxProducts: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubscriptionPlanInput {
  name: string;
  priceInPaise: number;
  billingCycle: string;
  maxShops: number;
  maxStaffPerShop: number;
  maxProducts?: number;
}

export interface UpdateSubscriptionPlanInput {
  name?: string;
  priceInPaise?: number;
  billingCycle?: string;
  maxShops?: number;
  maxStaffPerShop?: number;
  maxProducts?: number;
  isActive?: boolean;
}

export interface TenantSubscriptionSummary {
  id: string;
  status: SubscriptionStatus;
  planId: string;
  planName: string;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  effectiveStatus: SubscriptionStatus;
}

export interface AdminTenantSummary {
  id: string;
  phone: string | null;
  name: string | null;
  shopCount: number;
  createdAt: string;
  subscription: TenantSubscriptionSummary | null;
}

export interface PaginatedAdminTenants {
  items: AdminTenantSummary[];
  total: number;
  page: number;
  limit: number;
}

export interface UpdateTenantSubscriptionInput {
  planId?: string;
  status?: SubscriptionStatus;
  trialEndsAt?: string;
  currentPeriodEnd?: string;
  reason: string;
}

export interface AuditLogEntry {
  id: string;
  superAdminId: string;
  superAdminEmail: string;
  tenantId: string;
  action: string;
  reason: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
}

export interface PaginatedAuditLogs {
  items: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface OwnerSubscriptionStatus {
  status: SubscriptionStatus;
  effectiveStatus: SubscriptionStatus;
  canWrite: boolean;
  plan: {
    id: string;
    name: string;
    maxShops: number;
    maxStaffPerShop: number;
    maxProducts: number | null;
  };
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  graceDaysRemaining: number | null;
  usage: SubscriptionPlanUsage;
  renewalReminder: SubscriptionRenewalReminder | null;
}

export interface StaffMember {
  id: string;
  tenantId: string;
  shopId: string;
  shopName: string;
  phone: string;
  name: string | null;
  canViewStock: boolean;
  canViewSupplier: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateStaffInput {
  phone: string;
  name?: string;
  shopId?: string;
  canViewStock?: boolean;
  canViewSupplier?: boolean;
}

export interface UpdateStaffInput {
  name?: string;
  canViewStock?: boolean;
  canViewSupplier?: boolean;
  isActive?: boolean;
}

export interface AuthMeResponse extends AuthTokenPayload {
  message: string;
}

export interface GstSlabOption {
  id: string;
  rate: number;
  label: string;
}

export interface Product {
  id: string;
  tenantId: string;
  shopId: string;
  name: string;
  category: string | null;
  sku: string | null;
  unit: string;
  costPriceInPaise?: number;
  sellingPriceInPaise: number;
  gstSlabId: string;
  gstRate: number;
  stockQty: string;
  lowStockThreshold: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedProducts {
  items: Product[];
  total: number;
  page: number;
  limit: number;
}

export enum StockAdjustmentReason {
  MANUAL_CORRECTION = 'MANUAL_CORRECTION',
  DAMAGE = 'DAMAGE',
  EXPIRY = 'EXPIRY',
  OTHER = 'OTHER',
}

export interface AdjustStockInput {
  deltaQty: number;
  reason: StockAdjustmentReason;
  reasonNote?: string;
}

export interface CreateProductInput {
  name: string;
  category?: string;
  sku?: string;
  unit?: string;
  costPriceInPaise: number;
  sellingPriceInPaise: number;
  gstSlabId: string;
  stockQty: number;
  lowStockThreshold?: number;
}

export interface UpdateProductInput {
  name?: string;
  category?: string;
  sku?: string;
  unit?: string;
  costPriceInPaise?: number;
  sellingPriceInPaise?: number;
  gstSlabId?: string;
  stockQty?: number;
  lowStockThreshold?: number;
  isActive?: boolean;
}

export interface Supplier {
  id: string;
  tenantId: string;
  shopId: string;
  name: string;
  phone: string | null;
  gstin: string | null;
  address: string | null;
  outstandingInPaise?: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedSuppliers {
  items: Supplier[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateSupplierInput {
  name: string;
  phone?: string;
  gstin?: string;
  address?: string;
}

export interface SupplierPaymentEntry {
  id: string;
  supplierId: string;
  purchaseId: string | null;
  amountInPaise: number;
  note: string | null;
  paidAt: string;
  createdAt: string;
}

export interface SupplierLedgerPurchase {
  id: string;
  purchasedAt: string;
  totalInPaise: number;
  paidInPaise: number;
  paymentStatus: PurchasePaymentStatus;
  isReceived: boolean;
}

export interface SupplierLedger {
  supplierId: string;
  supplierName: string;
  totalPurchasedInPaise: number;
  totalPaidInPaise: number;
  outstandingInPaise: number;
  purchases: SupplierLedgerPurchase[];
  payments: SupplierPaymentEntry[];
}

export interface RecordSupplierPaymentInput {
  amountInPaise: number;
  purchaseId?: string;
  note?: string;
  paidAt?: string;
}

export enum PurchasePaymentStatus {
  UNPAID = 'UNPAID',
  PARTIAL = 'PARTIAL',
  PAID = 'PAID',
}

export interface PurchaseLineItem {
  id: string;
  productId: string;
  productName: string;
  quantity: string;
  costPriceInPaise: number;
  lineTotalInPaise: number;
}

export interface Purchase {
  id: string;
  tenantId: string;
  shopId: string;
  supplierId: string;
  supplierName: string;
  paymentStatus: PurchasePaymentStatus;
  totalInPaise: number;
  isReceived: boolean;
  purchasedAt: string;
  createdAt: string;
  updatedAt: string;
  lineItems: PurchaseLineItem[];
}

export interface PaginatedPurchases {
  items: Purchase[];
  total: number;
  page: number;
  limit: number;
}

export interface CreatePurchaseLineItemInput {
  productId: string;
  quantity: number;
  costPriceInPaise: number;
}

export interface CreatePurchaseInput {
  supplierId: string;
  paymentStatus?: PurchasePaymentStatus;
  purchasedAt?: string;
  lineItems: CreatePurchaseLineItemInput[];
}

export interface UpdatePurchasePaymentStatusInput {
  paymentStatus: PurchasePaymentStatus;
}

export interface SalesSummary {
  totalBills: number;
  totalSalesInPaise: number;
  cashInPaise: number;
  digitalInPaise: number;
  bills: {
    id: string;
    totalInPaise: number;
    paymentMethod: string;
    createdAt: string;
  }[];
}

export interface LowStockProduct {
  id: string;
  name: string;
  sku: string | null;
  stockQty: string;
  lowStockThreshold: string;
  unit: string;
}

export interface OwnerDashboard {
  todaySales: Pick<
    SalesSummary,
    'totalBills' | 'totalSalesInPaise' | 'cashInPaise' | 'digitalInPaise'
  >;
  lowStockCount: number;
  lowStockItems: LowStockProduct[];
  supplierOutstandingInPaise: number | null;
}
