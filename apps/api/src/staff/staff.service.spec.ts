import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@shop-os/shared-types';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import { StaffService } from './staff.service';

describe('StaffService', () => {
  let service: StaffService;

  const owner = {
    userId: 'seed-tenant-a',
    tenantId: 'seed-tenant-a',
    role: UserRole.OWNER,
  };

  const tenantPrismaMock = {
    shop: { findFirst: jest.fn() },
    staff: { findFirst: jest.fn() },
  };

  const prismaMock = {
    staff: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
      findFirstOrThrow: jest.fn(),
      count: jest.fn(),
    },
    tenant: { findFirst: jest.fn() },
    subscription: { findUnique: jest.fn() },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffService,
        { provide: TenantScopedPrisma, useValue: tenantPrismaMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get(StaffService);
    jest.clearAllMocks();
  });

  describe('update', () => {
    it('returns 404 when staff not in tenant scope', async () => {
      tenantPrismaMock.staff.findFirst.mockResolvedValue(null);

      await expect(
        service.update('other-staff', { canViewStock: true }, owner),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('enforces plan staff limit', async () => {
      tenantPrismaMock.shop.findFirst.mockResolvedValue({ id: 'seed-shop-a' });
      prismaMock.subscription.findUnique.mockResolvedValue({
        plan: { name: 'Starter', maxStaffPerShop: 2 },
      });
      prismaMock.staff.count.mockResolvedValue(2);
      prismaMock.staff.findFirst.mockResolvedValue(null);
      prismaMock.tenant.findFirst.mockResolvedValue(null);

      await expect(
        service.create({ phone: '9000000099' }, owner),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
