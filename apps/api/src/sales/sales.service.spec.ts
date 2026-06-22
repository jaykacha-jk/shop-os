import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@shop-os/shared-types';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import { SalesService } from './sales.service';

describe('SalesService', () => {
  let service: SalesService;

  const tenantPrismaMock = {
    shop: { findFirst: jest.fn() },
  };

  const prismaMock = {
    bill: { findUnique: jest.fn(), create: jest.fn() },
    $transaction: jest.fn(),
  };

  const owner = {
    userId: 'seed-tenant-a',
    tenantId: 'seed-tenant-a',
    role: UserRole.OWNER,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SalesService,
        { provide: TenantScopedPrisma, useValue: tenantPrismaMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get(SalesService);
    jest.clearAllMocks();
  });

  it('returns duplicate for existing clientBillId', async () => {
    prismaMock.bill.findUnique.mockResolvedValue({ id: 'server-1' });

    const result = await service.syncBills(
      {
        bills: [
          {
            clientBillId: '550e8400-e29b-41d4-a716-446655440000',
            shopId: 'seed-shop-a',
            subtotalInPaise: 1000,
            totalInPaise: 1000,
            paymentMethod: 'cash',
            createdAt: new Date().toISOString(),
            lineItems: [
              {
                productId: 'p1',
                quantity: 1,
                unitPriceInPaise: 1000,
                gstRate: 0,
                lineTotalInPaise: 1000,
              },
            ],
          },
        ],
      },
      owner,
    );

    expect(result.results[0].status).toBe('duplicate');
    expect(result.results[0].serverBillId).toBe('server-1');
  });
});
