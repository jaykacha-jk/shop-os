import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/common/crypto/password';
import { SEED_IDS } from './seed-ids';

const prisma = new PrismaClient();

async function main() {
  const gstSlabs = [
    { id: SEED_IDS.gstSlab0, rate: 0, label: 'GST 0%' },
    { id: SEED_IDS.gstSlab5, rate: 5, label: 'GST 5%' },
    { id: SEED_IDS.gstSlab12, rate: 12, label: 'GST 12%' },
    { id: SEED_IDS.gstSlab18, rate: 18, label: 'GST 18%' },
    { id: SEED_IDS.gstSlab28, rate: 28, label: 'GST 28%' },
  ];

  for (const slab of gstSlabs) {
    await prisma.gstSlab.upsert({
      where: { id: slab.id },
      create: slab,
      update: { label: slab.label },
    });
  }

  await prisma.subscriptionPlan.upsert({
    where: { id: SEED_IDS.planStarter },
    create: {
      id: SEED_IDS.planStarter,
      name: 'Starter',
      priceInPaise: 79900,
      billingCycle: 'yearly',
      maxShops: 1,
      maxStaffPerShop: 2,
      maxProducts: 500,
    },
    update: {},
  });

  await prisma.subscriptionPlan.upsert({
    where: { id: SEED_IDS.planGrowth },
    create: {
      id: SEED_IDS.planGrowth,
      name: 'Growth',
      priceInPaise: 199900,
      billingCycle: 'yearly',
      maxShops: 3,
      maxStaffPerShop: 5,
      maxProducts: null,
    },
    update: {},
  });

  await prisma.superAdmin.upsert({
    where: { email: 'admin@shopos.local' },
    create: {
      id: SEED_IDS.superAdmin,
      email: 'admin@shopos.local',
      passwordHash: hashPassword('admin123'),
      name: 'Platform Admin',
    },
    update: {
      passwordHash: hashPassword('admin123'),
      name: 'Platform Admin',
    },
  });

  await prisma.tenant.upsert({
    where: { id: SEED_IDS.tenantA },
    create: {
      id: SEED_IDS.tenantA,
      phone: '9000000001',
      name: 'Demo Owner A',
    },
    update: {},
  });

  await prisma.tenant.upsert({
    where: { id: SEED_IDS.tenantB },
    create: {
      id: SEED_IDS.tenantB,
      phone: '9000000002',
      name: 'Demo Owner B',
    },
    update: {},
  });

  await prisma.shop.upsert({
    where: { id: SEED_IDS.shopA },
    create: {
      id: SEED_IDS.shopA,
      tenantId: SEED_IDS.tenantA,
      name: 'Shop A — Kirana',
      shopType: 'general_store',
    },
    update: {},
  });

  await prisma.shop.upsert({
    where: { id: SEED_IDS.shopB },
    create: {
      id: SEED_IDS.shopB,
      tenantId: SEED_IDS.tenantB,
      name: 'Shop B — Pan Parlour',
      shopType: 'pan_shop',
    },
    update: {},
  });

  await prisma.staff.upsert({
    where: { id: SEED_IDS.staffA },
    create: {
      id: SEED_IDS.staffA,
      tenantId: SEED_IDS.tenantA,
      shopId: SEED_IDS.shopA,
      phone: '9000000011',
      name: 'Cashier A',
      canViewStock: true,
    },
    update: {},
  });

  for (const tenantId of [SEED_IDS.tenantA, SEED_IDS.tenantB]) {
    await prisma.subscription.upsert({
      where: { tenantId },
      create: {
        tenantId,
        planId: SEED_IDS.planStarter,
        status: 'TRIAL',
        trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      },
      update: {},
    });
  }

  console.log('Seed complete.');
  console.log('  Super Admin: admin@shopos.local / admin123');
  console.log('  Owner A: phone 9000000001, OTP 123456');
  console.log('  Owner B: phone 9000000002, OTP 123456');
  console.log('  Staff A: phone 9000000011, OTP 123456');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
