import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PurchasePaymentStatus, UserRole } from '@shop-os/shared-types';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateSupplierDto,
  ListSuppliersQueryDto,
  RecordSupplierPaymentDto,
  UpdateSupplierDto,
} from './dto/supplier.dto';
import {
  getSupplierOutstanding,
  sumPaymentsForPurchase,
  syncPurchasePaymentStatus,
} from './supplier-ledger.util';

@Injectable()
export class SuppliersService {
  constructor(
    private readonly tenantPrisma: TenantScopedPrisma,
    private readonly prisma: PrismaService,
  ) {}

  async list(query: ListSuppliersQueryDto, user: AuthenticatedUser) {
    await this.assertStaffCanViewSupplier(user);

    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.SupplierWhereInput = {
      tenantId: user.tenantId,
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { phone: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
      }),
      this.prisma.supplier.count({ where }),
    ]);

    const outstandingBySupplier =
      user.role === UserRole.OWNER
        ? await this.outstandingMapForSuppliers(
            items.map((s) => s.id),
            user.tenantId,
          )
        : new Map<string, number>();

    return {
      items: items.map((s) => ({
        ...s,
        createdAt: s.createdAt.toISOString(),
        updatedAt: s.updatedAt.toISOString(),
        ...(user.role === UserRole.OWNER
          ? { outstandingInPaise: outstandingBySupplier.get(s.id) ?? 0 }
          : {}),
      })),
      total,
      page,
      limit,
    };
  }

  async getLedger(supplierId: string, user: AuthenticatedUser) {
    const supplier = await this.tenantPrisma.supplier.findFirst({
      where: { id: supplierId },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }

    if (user.role === UserRole.STAFF) {
      await this.assertStaffCanViewSupplier(user);
    }

    const [purchases, payments] = await Promise.all([
      this.prisma.purchase.findMany({
        where: { supplierId, tenantId: user.tenantId },
        orderBy: { purchasedAt: 'desc' },
      }),
      this.prisma.supplierPayment.findMany({
        where: { supplierId, tenantId: user.tenantId },
        orderBy: { paidAt: 'desc' },
      }),
    ]);

    const paidByPurchase = new Map<string, number>();
    for (const purchase of purchases) {
      paidByPurchase.set(
        purchase.id,
        await sumPaymentsForPurchase(
          this.prisma,
          purchase.id,
          user.tenantId,
        ),
      );
    }

    const totalPurchasedInPaise = purchases.reduce(
      (sum, p) => sum + p.totalInPaise,
      0,
    );
    const totalPaidInPaise = payments.reduce(
      (sum, p) => sum + p.amountInPaise,
      0,
    );

    return {
      supplierId: supplier.id,
      supplierName: supplier.name,
      totalPurchasedInPaise,
      totalPaidInPaise,
      outstandingInPaise: totalPurchasedInPaise - totalPaidInPaise,
      purchases: purchases.map((p) => ({
        id: p.id,
        purchasedAt: p.purchasedAt.toISOString(),
        totalInPaise: p.totalInPaise,
        paidInPaise: paidByPurchase.get(p.id) ?? 0,
        paymentStatus: p.paymentStatus as PurchasePaymentStatus,
        isReceived: p.isReceived,
      })),
      payments: payments.map((p) => ({
        id: p.id,
        supplierId: p.supplierId,
        purchaseId: p.purchaseId,
        amountInPaise: p.amountInPaise,
        note: p.note,
        paidAt: p.paidAt.toISOString(),
        createdAt: p.createdAt.toISOString(),
      })),
    };
  }

  async recordPayment(
    supplierId: string,
    dto: RecordSupplierPaymentDto,
    user: AuthenticatedUser,
  ) {
    const supplier = await this.tenantPrisma.supplier.findFirst({
      where: { id: supplierId },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }

    if (dto.purchaseId) {
      const purchase = await this.prisma.purchase.findFirst({
        where: {
          id: dto.purchaseId,
          supplierId,
          tenantId: user.tenantId,
        },
      });

      if (!purchase) {
        throw new BadRequestException('Purchase not found for this supplier');
      }

      const alreadyPaid = await sumPaymentsForPurchase(
        this.prisma,
        purchase.id,
        user.tenantId,
      );
      if (alreadyPaid + dto.amountInPaise > purchase.totalInPaise) {
        throw new BadRequestException(
          'Payment exceeds remaining balance for this purchase',
        );
      }
    }

    const outstanding = await getSupplierOutstanding(
      this.prisma,
      supplierId,
      user.tenantId,
    );
    if (dto.amountInPaise > outstanding) {
      throw new BadRequestException(
        'Payment exceeds outstanding supplier balance',
      );
    }

    const paidAt = dto.paidAt ? new Date(dto.paidAt) : new Date();
    if (Number.isNaN(paidAt.getTime())) {
      throw new BadRequestException('Invalid paidAt date');
    }

    const payment = await this.prisma.supplierPayment.create({
      data: {
        tenantId: user.tenantId,
        supplierId,
        purchaseId: dto.purchaseId,
        amountInPaise: dto.amountInPaise,
        note: dto.note,
        paidAt,
      },
    });

    if (dto.purchaseId) {
      await syncPurchasePaymentStatus(
        this.prisma,
        dto.purchaseId,
        user.tenantId,
      );
    }

    return {
      id: payment.id,
      supplierId: payment.supplierId,
      purchaseId: payment.purchaseId,
      amountInPaise: payment.amountInPaise,
      note: payment.note,
      paidAt: payment.paidAt.toISOString(),
      createdAt: payment.createdAt.toISOString(),
    };
  }

  private async outstandingMapForSuppliers(
    supplierIds: string[],
    tenantId: string,
  ) {
    const map = new Map<string, number>();
    if (supplierIds.length === 0) return map;

    const [purchaseTotals, paymentTotals] = await Promise.all([
      this.prisma.purchase.groupBy({
        by: ['supplierId'],
        where: { tenantId, supplierId: { in: supplierIds } },
        _sum: { totalInPaise: true },
      }),
      this.prisma.supplierPayment.groupBy({
        by: ['supplierId'],
        where: { tenantId, supplierId: { in: supplierIds } },
        _sum: { amountInPaise: true },
      }),
    ]);

    for (const id of supplierIds) {
      map.set(id, 0);
    }
    for (const row of purchaseTotals) {
      map.set(row.supplierId, row._sum.totalInPaise ?? 0);
    }
    for (const row of paymentTotals) {
      map.set(
        row.supplierId,
        (map.get(row.supplierId) ?? 0) - (row._sum.amountInPaise ?? 0),
      );
    }

    return map;
  }

  async create(dto: CreateSupplierDto, user: AuthenticatedUser) {
    const shopId = await this.resolveShopId(user);

    return this.prisma.supplier.create({
      data: {
        tenantId: user.tenantId,
        shopId,
        name: dto.name,
        phone: dto.phone,
        gstin: dto.gstin,
        address: dto.address,
      },
    });
  }

  async update(id: string, dto: UpdateSupplierDto, user: AuthenticatedUser) {
    const existing = await this.tenantPrisma.supplier.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Supplier not found');
    }

    const result = await this.prisma.supplier.updateMany({
      where: { id, tenantId: user.tenantId },
      data: dto,
    });

    if (result.count === 0) {
      throw new NotFoundException('Supplier not found');
    }

    return this.tenantPrisma.supplier.findFirst({ where: { id } });
  }

  private async resolveShopId(user: AuthenticatedUser): Promise<string> {
    if (user.role === UserRole.STAFF && user.shopId) {
      return user.shopId;
    }

    const shop = await this.tenantPrisma.shop.findFirst({
      orderBy: { createdAt: 'asc' },
    });

    if (!shop) {
      throw new BadRequestException('No shop found for this tenant');
    }

    return shop.id;
  }

  private async assertStaffCanViewSupplier(user: AuthenticatedUser) {
    if (user.role !== UserRole.STAFF) return;

    const staff = await this.prisma.staff.findFirst({
      where: { id: user.userId, tenantId: user.tenantId, isActive: true },
    });

    if (!staff?.canViewSupplier) {
      throw new NotFoundException('Supplier not found');
    }
  }
}
