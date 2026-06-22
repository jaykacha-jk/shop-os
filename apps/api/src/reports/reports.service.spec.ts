import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@shop-os/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from '../products/products.service';
import { SalesService } from '../sales/sales.service';
import { ReportsService } from './reports.service';

describe('ReportsService', () => {
  let service: ReportsService;

  const owner = {
    userId: 'owner-1',
    tenantId: 'tenant-1',
    role: UserRole.OWNER,
  };

  const salesMock = {
    getDailyReport: jest.fn().mockResolvedValue({
      totalBills: 3,
      totalSalesInPaise: 15000,
      cashInPaise: 10000,
      digitalInPaise: 5000,
      bills: [],
    }),
  };

  const productsMock = {
    listLowStock: jest.fn().mockResolvedValue({
      total: 2,
      items: [{ id: 'p1', name: 'Rice', sku: null, stockQty: '2', lowStockThreshold: '5', unit: 'kg' }],
    }),
  };

  const prismaMock = {
    purchase: { aggregate: jest.fn().mockResolvedValue({ _sum: { totalInPaise: 5000 } }) },
    supplierPayment: { aggregate: jest.fn().mockResolvedValue({ _sum: { amountInPaise: 2000 } }) },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReportsService,
        { provide: SalesService, useValue: salesMock },
        { provide: ProductsService, useValue: productsMock },
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get(ReportsService);
    jest.clearAllMocks();
  });

  it('returns dashboard summary for owner', async () => {
    const result = await service.getDashboard(owner);

    expect(result.todaySales.totalBills).toBe(3);
    expect(result.lowStockCount).toBe(2);
    expect(result.supplierOutstandingInPaise).toBe(3000);
  });
});
