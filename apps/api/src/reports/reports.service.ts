import { Injectable } from '@nestjs/common';
import { UserRole } from '@shop-os/shared-types';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { PrismaService } from '../prisma/prisma.service';
import { ProductsService } from '../products/products.service';
import { SalesService } from '../sales/sales.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly salesService: SalesService,
    private readonly productsService: ProductsService,
    private readonly prisma: PrismaService,
  ) {}

  async getDashboard(user: AuthenticatedUser) {
    const [daily, lowStock] = await Promise.all([
      this.salesService.getDailyReport(user),
      this.productsService.listLowStock(user, 5),
    ]);

    let supplierOutstandingInPaise: number | null = null;
    if (user.role === UserRole.OWNER) {
      const [purchased, paid] = await Promise.all([
        this.prisma.purchase.aggregate({
          where: { tenantId: user.tenantId },
          _sum: { totalInPaise: true },
        }),
        this.prisma.supplierPayment.aggregate({
          where: { tenantId: user.tenantId },
          _sum: { amountInPaise: true },
        }),
      ]);
      supplierOutstandingInPaise =
        (purchased._sum.totalInPaise ?? 0) - (paid._sum.amountInPaise ?? 0);
    }

    return {
      todaySales: {
        totalBills: daily.totalBills,
        totalSalesInPaise: daily.totalSalesInPaise,
        cashInPaise: daily.cashInPaise,
        digitalInPaise: daily.digitalInPaise,
      },
      lowStockCount: lowStock.total,
      lowStockItems: lowStock.items,
      supplierOutstandingInPaise,
    };
  }
}
