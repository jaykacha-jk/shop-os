/** Fixed IDs for dev seed data and e2e tenant isolation tests. */
export const SEED_IDS = {
  tenantA: 'seed-tenant-a',
  tenantB: 'seed-tenant-b',
  shopA: 'seed-shop-a',
  shopB: 'seed-shop-b',
  staffA: 'seed-staff-a',
  superAdmin: 'seed-super-admin',
  planStarter: 'seed-plan-starter',
  planGrowth: 'seed-plan-growth',
  gstSlab0: 'seed-gst-0',
  gstSlab5: 'seed-gst-5',
  gstSlab12: 'seed-gst-12',
  gstSlab18: 'seed-gst-18',
  gstSlab28: 'seed-gst-28',
} as const;

export const SEED_PHONES = {
  ownerA: '9000000001',
  ownerB: '9000000002',
  staffA: '9000000011',
} as const;

export const DEV_OTP = '123456';
