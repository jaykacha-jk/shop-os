import { BadRequestException, Injectable } from '@nestjs/common';
import { UserRole } from '@shop-os/shared-types';
import { Prisma, StockAdjustmentReason } from '@prisma/client';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  BillSyncResult,
  SyncBillDto,
  SyncBillsDto,
} from './dto/sync-bills.dto';

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tenantPrisma: TenantScopedPrisma,
  ) {}

  async syncBills(
    dto: SyncBillsDto,
    user: AuthenticatedUser,
  ): Promise<{ results: BillSyncResult[] }> {
    const results: BillSyncResult[] = [];

    for (const bill of dto.bills) {
      results.push(await this.syncOneBill(bill, user));
    }

    return { results };
  }

  async getShiftSummary(user: AuthenticatedUser) {
    const where: Prisma.BillWhereInput = {
      tenantId: user.tenantId,
      createdAt: { gte: this.startOfDay() },
    };

    if (user.role === UserRole.STAFF) {
      where.staffId = user.userId;
    }

    return this.summarizeBills(where);
  }

  async getDailyReport(user: AuthenticatedUser, dateStr?: string) {
    const date = dateStr ? new Date(dateStr) : new Date();
    if (Number.isNaN(date.getTime())) {
      throw new BadRequestException('Invalid date');
    }

    const where: Prisma.BillWhereInput = {
      tenantId: user.tenantId,
      createdAt: {
        gte: this.startOfDay(date),
        lte: this.endOfDay(date),
      },
    };

    return this.summarizeBills(where);
  }

  private startOfDay(date = new Date()) {
    const d = new Date(date);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  private endOfDay(date = new Date()) {
    const d = new Date(date);
    d.setHours(23, 59, 59, 999);
    return d;
  }

  private async summarizeBills(where: Prisma.BillWhereInput) {
    const bills = await this.prisma.bill.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    let cashInPaise = 0;
    let digitalInPaise = 0;

    for (const bill of bills) {
      if (bill.paymentMethod.toLowerCase() === 'cash') {
        cashInPaise += bill.totalInPaise;
      } else {
        digitalInPaise += bill.totalInPaise;
      }
    }

    return {
      totalBills: bills.length,
      totalSalesInPaise: cashInPaise + digitalInPaise,
      cashInPaise,
      digitalInPaise,
      bills: bills.map((b) => ({
        id: b.id,
        totalInPaise: b.totalInPaise,
        paymentMethod: b.paymentMethod,
        createdAt: b.createdAt.toISOString(),
      })),
    };
  }

  private async syncOneBill(
    bill: SyncBillDto,
    user: AuthenticatedUser,
  ): Promise<BillSyncResult> {
    const existing = await this.prisma.bill.findFirst({
      where: {
        tenantId: user.tenantId,
        clientBillId: bill.clientBillId,
      },
    });

    if (existing) {
      return {
        clientBillId: bill.clientBillId,
        status: 'duplicate',
        serverBillId: existing.id,
      };
    }

    const shop = await this.tenantPrisma.shop.findFirst({
      where: { id: bill.shopId },
    });

    if (!shop) {
      return {
        clientBillId: bill.clientBillId,
        status: 'rejected',
        reason: 'Shop not found',
      };
    }

    if (user.role === UserRole.STAFF && user.shopId !== bill.shopId) {
      return {
        clientBillId: bill.clientBillId,
        status: 'rejected',
        reason: 'Staff not authorized for this shop',
      };
    }

    try {
      const created = await this.prisma.$transaction(async (tx) => {
        const productIds = bill.lineItems.map((l) => l.productId);
        const products = await tx.product.findMany({
          where: {
            id: { in: productIds },
            tenantId: user.tenantId,
            shopId: bill.shopId,
            isActive: true,
          },
          include: { gstSlab: true },
        });

        if (products.length !== productIds.length) {
          throw new BadRequestException('One or more products not found');
        }

        const productMap = new Map(products.map((p) => [p.id, p]));

        for (const line of bill.lineItems) {
          const product = productMap.get(line.productId)!;
          const available = Number(product.stockQty);
          if (available < line.quantity) {
            throw new BadRequestException(
              `Insufficient stock for ${product.name}`,
            );
          }
        }

        const staffId = user.role === UserRole.STAFF ? user.userId : null;

        const createdBill = await tx.bill.create({
          data: {
            tenantId: user.tenantId,
            shopId: bill.shopId,
            staffId,
            clientBillId: bill.clientBillId,
            subtotalInPaise: bill.subtotalInPaise,
            discountInPaise: bill.discountInPaise ?? 0,
            taxInPaise: bill.taxInPaise ?? 0,
            totalInPaise: bill.totalInPaise,
            paymentMethod: bill.paymentMethod,
            createdAt: new Date(bill.createdAt),
            lineItems: {
              create: bill.lineItems.map((line) => ({
                tenantId: user.tenantId,
                productId: line.productId,
                quantity: line.quantity,
                unitPriceInPaise: line.unitPriceInPaise,
                discountInPaise: line.discountInPaise ?? 0,
                gstRate: line.gstRate,
                lineTotalInPaise: line.lineTotalInPaise,
              })),
            },
          },
        });

        for (const line of bill.lineItems) {
          const product = productMap.get(line.productId)!;
          const newQty = Number(product.stockQty) - line.quantity;

          await tx.product.update({
            where: { id: product.id },
            data: { stockQty: newQty },
          });

          await tx.stockAdjustmentLog.create({
            data: {
              tenantId: user.tenantId,
              shopId: bill.shopId,
              productId: product.id,
              deltaQty: -line.quantity,
              reason: StockAdjustmentReason.SALE,
              reasonNote: `Bill ${bill.clientBillId}`,
              adjustedById: user.userId,
            },
          });
        }

        return createdBill;
      });

      return {
        clientBillId: bill.clientBillId,
        status: 'accepted',
        serverBillId: created.id,
      };
    } catch (error) {
      const reason =
        error instanceof BadRequestException
          ? error.message
          : 'Failed to process bill';
      return {
        clientBillId: bill.clientBillId,
        status: 'rejected',
        reason,
      };
    }
  }
}
