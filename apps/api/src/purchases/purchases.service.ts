import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PurchasePaymentStatus, UserRole } from '@shop-os/shared-types';
import { Prisma, StockAdjustmentReason } from '@prisma/client';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreatePurchaseDto,
  ListPurchasesQueryDto,
  UpdatePurchasePaymentStatusDto,
} from './dto/purchase.dto';

type PurchaseWithRelations = Prisma.PurchaseGetPayload<{
  include: {
    supplier: { select: { name: true } };
    lineItems: { include: { product: { select: { name: true } } } };
  };
}>;

@Injectable()
export class PurchasesService {
  constructor(
    private readonly tenantPrisma: TenantScopedPrisma,
    private readonly prisma: PrismaService,
  ) {}

  async list(query: ListPurchasesQueryDto, user: AuthenticatedUser) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.PurchaseWhereInput = {
      tenantId: user.tenantId,
      ...(query.supplierId ? { supplierId: query.supplierId } : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.purchase.findMany({
        where,
        skip,
        take: limit,
        orderBy: { purchasedAt: 'desc' },
        include: {
          supplier: { select: { name: true } },
          lineItems: { include: { product: { select: { name: true } } } },
        },
      }),
      this.prisma.purchase.count({ where }),
    ]);

    return {
      items: rows.map((p) => this.toResponse(p)),
      total,
      page,
      limit,
    };
  }

  async getById(id: string, user: AuthenticatedUser) {
    const purchase = await this.findPurchaseOrThrow(id, user.tenantId);
    return this.toResponse(purchase);
  }

  async create(dto: CreatePurchaseDto, user: AuthenticatedUser) {
    const shopId = await this.resolveShopId(user);
    await this.assertSupplierInTenant(dto.supplierId, user.tenantId);

    const productIds = dto.lineItems.map((l) => l.productId);
    const products = await this.prisma.product.findMany({
      where: {
        id: { in: productIds },
        tenantId: user.tenantId,
        shopId,
        isActive: true,
      },
    });

    if (products.length !== productIds.length) {
      throw new BadRequestException('One or more products not found');
    }

    const totalInPaise = dto.lineItems.reduce(
      (sum, line) => sum + this.lineTotalInPaise(line.quantity, line.costPriceInPaise),
      0,
    );

    const purchasedAt = dto.purchasedAt ? new Date(dto.purchasedAt) : new Date();
    if (Number.isNaN(purchasedAt.getTime())) {
      throw new BadRequestException('Invalid purchasedAt date');
    }

    const purchase = await this.prisma.purchase.create({
      data: {
        tenantId: user.tenantId,
        shopId,
        supplierId: dto.supplierId,
        paymentStatus: dto.paymentStatus ?? PurchasePaymentStatus.UNPAID,
        totalInPaise,
        purchasedAt,
        lineItems: {
          create: dto.lineItems.map((line) => ({
            tenantId: user.tenantId,
            productId: line.productId,
            quantity: line.quantity,
            costPriceInPaise: line.costPriceInPaise,
          })),
        },
      },
      include: {
        supplier: { select: { name: true } },
        lineItems: { include: { product: { select: { name: true } } } },
      },
    });

    return this.toResponse(purchase);
  }

  async markReceived(id: string, user: AuthenticatedUser) {
    const purchase = await this.findPurchaseOrThrow(id, user.tenantId);

    if (purchase.isReceived) {
      throw new BadRequestException('Purchase already received');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      for (const line of purchase.lineItems) {
        const product = await tx.product.findFirst({
          where: {
            id: line.productId,
            tenantId: user.tenantId,
            shopId: purchase.shopId,
          },
        });

        if (!product) {
          throw new BadRequestException('Product no longer available');
        }

        const deltaQty = Number(line.quantity);
        const newQty = Number(product.stockQty) + deltaQty;

        await tx.product.update({
          where: { id: product.id },
          data: {
            stockQty: newQty,
            costPriceInPaise: line.costPriceInPaise,
          },
        });

        await tx.stockAdjustmentLog.create({
          data: {
            tenantId: user.tenantId,
            shopId: purchase.shopId,
            productId: product.id,
            deltaQty,
            reason: StockAdjustmentReason.PURCHASE_RECEIVED,
            reasonNote: `Purchase ${purchase.id}`,
            adjustedById: user.userId,
          },
        });
      }

      return tx.purchase.update({
        where: { id: purchase.id },
        data: { isReceived: true },
        include: {
          supplier: { select: { name: true } },
          lineItems: { include: { product: { select: { name: true } } } },
        },
      });
    });

    return this.toResponse(updated);
  }

  async updatePaymentStatus(
    id: string,
    dto: UpdatePurchasePaymentStatusDto,
    user: AuthenticatedUser,
  ) {
    const existing = await this.tenantPrisma.purchase.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Purchase not found');
    }

    const result = await this.prisma.purchase.updateMany({
      where: { id, tenantId: user.tenantId },
      data: { paymentStatus: dto.paymentStatus },
    });

    if (result.count === 0) {
      throw new NotFoundException('Purchase not found');
    }

    return this.getById(id, user);
  }

  private async findPurchaseOrThrow(id: string, tenantId: string) {
    const purchase = await this.prisma.purchase.findFirst({
      where: { id, tenantId },
      include: {
        supplier: { select: { name: true } },
        lineItems: { include: { product: { select: { name: true } } } },
      },
    });

    if (!purchase) {
      throw new NotFoundException('Purchase not found');
    }

    return purchase;
  }

  private async assertSupplierInTenant(supplierId: string, tenantId: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id: supplierId, tenantId },
    });

    if (!supplier) {
      throw new NotFoundException('Supplier not found');
    }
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

  private lineTotalInPaise(quantity: number, costPriceInPaise: number) {
    return Math.round(quantity * costPriceInPaise);
  }

  private toResponse(purchase: PurchaseWithRelations) {
    return {
      id: purchase.id,
      tenantId: purchase.tenantId,
      shopId: purchase.shopId,
      supplierId: purchase.supplierId,
      supplierName: purchase.supplier.name,
      paymentStatus: purchase.paymentStatus as PurchasePaymentStatus,
      totalInPaise: purchase.totalInPaise,
      isReceived: purchase.isReceived,
      purchasedAt: purchase.purchasedAt.toISOString(),
      createdAt: purchase.createdAt.toISOString(),
      updatedAt: purchase.updatedAt.toISOString(),
      lineItems: purchase.lineItems.map((line) => ({
        id: line.id,
        productId: line.productId,
        productName: line.product.name,
        quantity: line.quantity.toString(),
        costPriceInPaise: line.costPriceInPaise,
        lineTotalInPaise: this.lineTotalInPaise(
          Number(line.quantity),
          line.costPriceInPaise,
        ),
      })),
    };
  }
}
