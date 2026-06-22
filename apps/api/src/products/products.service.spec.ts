import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@shop-os/shared-types';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;

  const owner = {
    userId: 'seed-tenant-a',
    tenantId: 'seed-tenant-a',
    role: UserRole.OWNER,
  };

  const tenantPrismaMock = {
    shop: { findFirst: jest.fn() },
    product: { findMany: jest.fn(), findFirst: jest.fn() },
  };

  const txMock = {
    product: {
      create: jest.fn(),
      updateMany: jest.fn(),
      findFirstOrThrow: jest.fn(),
    },
    stockAdjustmentLog: { create: jest.fn() },
  };

  const prismaMock = {
    product: { count: jest.fn() },
    subscription: { findUnique: jest.fn() },
    gstSlab: { findFirst: jest.fn() },
    staff: { findFirst: jest.fn() },
    $transaction: jest.fn(async (fn: (tx: typeof txMock) => Promise<unknown>) =>
      fn(txMock),
    ),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: TenantScopedPrisma, useValue: tenantPrismaMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get(ProductsService);
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('creates product scoped to tenant shop', async () => {
      tenantPrismaMock.shop.findFirst.mockResolvedValue({
        id: 'seed-shop-a',
        tenantId: 'seed-tenant-a',
      });
      prismaMock.subscription.findUnique.mockResolvedValue({
        plan: { maxProducts: 500, name: 'Starter' },
      });
      prismaMock.product.count.mockResolvedValue(10);
      prismaMock.gstSlab.findFirst.mockResolvedValue({ id: 'seed-gst-0' });
      txMock.product.create.mockResolvedValue({
        id: 'prod-1',
        tenantId: 'seed-tenant-a',
        shopId: 'seed-shop-a',
        name: 'Rice',
        category: null,
        sku: null,
        unit: 'piece',
        costPriceInPaise: 5000,
        sellingPriceInPaise: 6000,
        gstSlabId: 'seed-gst-0',
        stockQty: 10,
        lowStockThreshold: 0,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        gstSlab: { rate: 0 },
      });
      txMock.stockAdjustmentLog.create.mockResolvedValue({});

      const result = await service.create(
        {
          name: 'Rice',
          costPriceInPaise: 5000,
          sellingPriceInPaise: 6000,
          gstSlabId: 'seed-gst-0',
          stockQty: 10,
        },
        owner,
      );

      expect(result.name).toBe('Rice');
      expect(txMock.product.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tenantId: 'seed-tenant-a',
            shopId: 'seed-shop-a',
          }),
        }),
      );
    });

    it('rejects create when product limit reached', async () => {
      tenantPrismaMock.shop.findFirst.mockResolvedValue({
        id: 'seed-shop-a',
        tenantId: 'seed-tenant-a',
      });
      prismaMock.subscription.findUnique.mockResolvedValue({
        plan: { maxProducts: 500, name: 'Starter' },
      });
      prismaMock.product.count.mockResolvedValue(500);
      prismaMock.gstSlab.findFirst.mockResolvedValue({ id: 'seed-gst-0' });

      await expect(
        service.create(
          {
            name: 'Rice',
            costPriceInPaise: 5000,
            sellingPriceInPaise: 6000,
            gstSlabId: 'seed-gst-0',
            stockQty: 10,
          },
          owner,
        ),
      ).rejects.toThrow('Product limit reached');
    });
  });

  describe('update', () => {
    it('returns 404 when product not in tenant scope', async () => {
      tenantPrismaMock.product.findFirst.mockResolvedValue(null);

      await expect(
        service.update('other-tenant-product', { name: 'X' }, owner),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
