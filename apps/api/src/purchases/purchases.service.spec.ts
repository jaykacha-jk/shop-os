import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PurchasePaymentStatus, UserRole } from '@shop-os/shared-types';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import { PurchasesService } from './purchases.service';

describe('PurchasesService', () => {
  let service: PurchasesService;

  const owner = {
    userId: 'seed-owner-a',
    tenantId: 'seed-tenant-a',
    role: UserRole.OWNER,
  };

  const tenantPrismaMock = {
    shop: { findFirst: jest.fn() },
    purchase: { findFirst: jest.fn() },
  };

  const txMock = {
    product: { findFirst: jest.fn(), update: jest.fn() },
    stockAdjustmentLog: { create: jest.fn() },
    purchase: { update: jest.fn() },
  };

  const prismaMock = {
    supplier: { findFirst: jest.fn() },
    product: { findMany: jest.fn() },
    purchase: {
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(async (fn: (tx: typeof txMock) => Promise<unknown>) =>
      fn(txMock),
    ),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PurchasesService,
        { provide: TenantScopedPrisma, useValue: tenantPrismaMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get(PurchasesService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates purchase with line items scoped to tenant', async () => {
      tenantPrismaMock.shop.findFirst.mockResolvedValue({ id: 'seed-shop-a' });
      prismaMock.supplier.findFirst.mockResolvedValue({ id: 'sup-1' });
      prismaMock.product.findMany.mockResolvedValue([{ id: 'prod-1' }]);
      prismaMock.purchase.create.mockResolvedValue({
        id: 'pur-1',
        tenantId: 'seed-tenant-a',
        shopId: 'seed-shop-a',
        supplierId: 'sup-1',
        supplier: { name: 'Acme' },
        paymentStatus: PurchasePaymentStatus.UNPAID,
        totalInPaise: 5000,
        isReceived: false,
        purchasedAt: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        lineItems: [
          {
            id: 'line-1',
            productId: 'prod-1',
            quantity: 10,
            costPriceInPaise: 500,
            product: { name: 'Rice' },
          },
        ],
      });

      const result = await service.create(
        {
          supplierId: 'sup-1',
          lineItems: [{ productId: 'prod-1', quantity: 10, costPriceInPaise: 500 }],
        },
        owner,
      );

      expect(result.supplierName).toBe('Acme');
      expect(prismaMock.purchase.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tenantId: 'seed-tenant-a',
            shopId: 'seed-shop-a',
            totalInPaise: 5000,
          }),
        }),
      );
    });
  });

  describe('markReceived', () => {
    it('throws when purchase already received', async () => {
      prismaMock.purchase.findFirst.mockResolvedValue({
        id: 'pur-1',
        tenantId: 'seed-tenant-a',
        shopId: 'seed-shop-a',
        isReceived: true,
        lineItems: [],
        supplier: { name: 'Acme' },
      });

      await expect(service.markReceived('pur-1', owner)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('returns 404 when purchase not in tenant', async () => {
      prismaMock.purchase.findFirst.mockResolvedValue(null);

      await expect(service.markReceived('missing', owner)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
