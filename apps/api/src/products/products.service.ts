import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@shop-os/shared-types';
import { Prisma, StockAdjustmentReason } from '@prisma/client';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  AdjustStockDto,
  CreateProductDto,
  ListProductsQueryDto,
  UpdateProductDto,
} from './dto/product.dto';

@Injectable()
export class ProductsService {
  constructor(
    private readonly tenantPrisma: TenantScopedPrisma,
    private readonly prisma: PrismaService,
  ) {}

  async list(query: ListProductsQueryDto, user: AuthenticatedUser) {
    await this.assertStaffCanView(user);

    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      tenantId: user.tenantId,
      isActive: true,
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { sku: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    if (user.role === UserRole.STAFF && user.shopId) {
      where.shopId = user.shopId;
    }

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: { gstSlab: true },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: items.map((p) => this.toResponse(p, user)),
      total,
      page,
      limit,
    };
  }

  async create(dto: CreateProductDto, user: AuthenticatedUser) {
    const shopId = await this.resolveShopId(user);
    await this.validateGstSlab(dto.gstSlabId);
    await this.assertProductLimit(user.tenantId);

    const product = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          tenantId: user.tenantId,
          shopId,
          name: dto.name,
          category: dto.category,
          sku: dto.sku,
          unit: dto.unit ?? 'piece',
          costPriceInPaise: dto.costPriceInPaise,
          sellingPriceInPaise: dto.sellingPriceInPaise,
          gstSlabId: dto.gstSlabId,
          stockQty: dto.stockQty,
          lowStockThreshold: dto.lowStockThreshold ?? 0,
        },
        include: { gstSlab: true },
      });

      if (dto.stockQty > 0) {
        await tx.stockAdjustmentLog.create({
          data: {
            tenantId: user.tenantId,
            shopId,
            productId: created.id,
            deltaQty: dto.stockQty,
            reason: StockAdjustmentReason.MANUAL_CORRECTION,
            reasonNote: 'Initial stock on product create',
            adjustedById: user.userId,
          },
        });
      }

      return created;
    });

    return this.toResponse(product, user);
  }

  async update(id: string, dto: UpdateProductDto, user: AuthenticatedUser) {
    const existing = await this.tenantPrisma.product.findFirst({
      where: { id },
      include: { gstSlab: true },
    });

    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    const product = await this.prisma.$transaction(async (tx) => {
      const updateResult = await tx.product.updateMany({
        where: { id, tenantId: user.tenantId },
        data: {
          name: dto.name,
          category: dto.category,
          sku: dto.sku,
          unit: dto.unit,
          costPriceInPaise: dto.costPriceInPaise,
          sellingPriceInPaise: dto.sellingPriceInPaise,
          gstSlabId: dto.gstSlabId,
          stockQty: dto.stockQty,
          lowStockThreshold: dto.lowStockThreshold,
          isActive: dto.isActive,
        },
      });

      if (updateResult.count === 0) {
        throw new NotFoundException('Product not found');
      }

      const updated = await tx.product.findFirstOrThrow({
        where: { id, tenantId: user.tenantId },
        include: { gstSlab: true },
      });

      const priceChanged =
        (dto.costPriceInPaise !== undefined &&
          dto.costPriceInPaise !== existing.costPriceInPaise) ||
        (dto.sellingPriceInPaise !== undefined &&
          dto.sellingPriceInPaise !== existing.sellingPriceInPaise);

      if (priceChanged) {
        await tx.stockAdjustmentLog.create({
          data: {
            tenantId: user.tenantId,
            shopId: existing.shopId,
            productId: existing.id,
            deltaQty: 0,
            reason: StockAdjustmentReason.OTHER,
            reasonNote: `Price updated — cost: ${existing.costPriceInPaise}→${updated.costPriceInPaise} paise, selling: ${existing.sellingPriceInPaise}→${updated.sellingPriceInPaise} paise`,
            adjustedById: user.userId,
          },
        });
      }

      if (dto.stockQty !== undefined) {
        const delta = dto.stockQty - Number(existing.stockQty);
        if (delta !== 0) {
          await tx.stockAdjustmentLog.create({
            data: {
              tenantId: user.tenantId,
              shopId: existing.shopId,
              productId: existing.id,
              deltaQty: delta,
              reason: StockAdjustmentReason.MANUAL_CORRECTION,
              reasonNote: 'Stock quantity updated',
              adjustedById: user.userId,
            },
          });
        }
      }

      return updated;
    });

    return this.toResponse(product, user);
  }

  async adjustStock(id: string, dto: AdjustStockDto, user: AuthenticatedUser) {
    if (
      (dto.reason === StockAdjustmentReason.DAMAGE ||
        dto.reason === StockAdjustmentReason.EXPIRY ||
        dto.reason === StockAdjustmentReason.OTHER) &&
      !dto.reasonNote?.trim()
    ) {
      throw new BadRequestException('Reason note is required for this adjustment');
    }

    const existing = await this.tenantPrisma.product.findFirst({
      where: { id },
      include: { gstSlab: true },
    });

    if (!existing) {
      throw new NotFoundException('Product not found');
    }

    const newQty = Number(existing.stockQty) + dto.deltaQty;
    if (newQty < 0) {
      throw new BadRequestException('Stock cannot go below zero');
    }

    const product = await this.prisma.$transaction(async (tx) => {
      await tx.product.updateMany({
        where: { id, tenantId: user.tenantId },
        data: { stockQty: newQty },
      });

      await tx.stockAdjustmentLog.create({
        data: {
          tenantId: user.tenantId,
          shopId: existing.shopId,
          productId: existing.id,
          deltaQty: dto.deltaQty,
          reason: dto.reason,
          reasonNote: dto.reasonNote?.trim(),
          adjustedById: user.userId,
        },
      });

      return tx.product.findFirstOrThrow({
        where: { id, tenantId: user.tenantId },
        include: { gstSlab: true },
      });
    });

    return this.toResponse(product, user);
  }

  async syncForPos(since: string | undefined, user: AuthenticatedUser) {
    await this.assertStaffCanView(user);

    const sinceDate = since ? new Date(since) : new Date(0);
    if (since && Number.isNaN(sinceDate.getTime())) {
      throw new BadRequestException('Invalid since timestamp');
    }

    const where: Prisma.ProductWhereInput = {
      tenantId: user.tenantId,
      isActive: true,
      updatedAt: { gt: sinceDate },
    };

    if (user.role === UserRole.STAFF && user.shopId) {
      where.shopId = user.shopId;
    }

    const products = await this.prisma.product.findMany({
      where,
      orderBy: { updatedAt: 'asc' },
      include: { gstSlab: true },
    });

    return {
      syncedAt: new Date().toISOString(),
      items: products.map((p) => ({
        id: p.id,
        shopId: p.shopId,
        name: p.name,
        sku: p.sku,
        sellingPriceInPaise: p.sellingPriceInPaise,
        gstRate: p.gstSlab.rate,
        stockQty: p.stockQty.toString(),
        updatedAt: p.updatedAt.toISOString(),
      })),
    };
  }

  async listGstSlabs() {
    return this.prisma.gstSlab.findMany({
      where: { isActive: true },
      orderBy: { rate: 'asc' },
      select: { id: true, rate: true, label: true },
    });
  }

  async listLowStock(user: AuthenticatedUser, limit = 20) {
    await this.assertStaffCanView(user);

    const shopFilter =
      user.role === UserRole.STAFF && user.shopId
        ? Prisma.sql`AND "shopId" = ${user.shopId}`
        : Prisma.empty;

    const rows = await this.prisma.$queryRaw<
      {
        id: string;
        name: string;
        sku: string | null;
        stockQty: Prisma.Decimal;
        lowStockThreshold: Prisma.Decimal;
        unit: string;
      }[]
    >`
      SELECT id, name, sku, "stockQty", "lowStockThreshold", unit
      FROM "Product"
      WHERE "tenantId" = ${user.tenantId}
        AND "isActive" = true
        AND "lowStockThreshold" > 0
        AND "stockQty" <= "lowStockThreshold"
        ${shopFilter}
      ORDER BY "stockQty" ASC
      LIMIT ${limit}
    `;

    const countResult = await this.prisma.$queryRaw<{ count: bigint }[]>`
      SELECT COUNT(*)::bigint AS count
      FROM "Product"
      WHERE "tenantId" = ${user.tenantId}
        AND "isActive" = true
        AND "lowStockThreshold" > 0
        AND "stockQty" <= "lowStockThreshold"
        ${shopFilter}
    `;

    const items = rows.map((p) => ({
      id: p.id,
      name: p.name,
      sku: p.sku,
      stockQty: p.stockQty.toString(),
      lowStockThreshold: p.lowStockThreshold.toString(),
      unit: p.unit,
    }));

    return {
      items,
      total: Number(countResult[0]?.count ?? 0),
    };
  }

  private async assertProductLimit(tenantId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { tenantId },
      include: { plan: true },
    });

    if (!subscription) {
      throw new BadRequestException('No subscription found');
    }

    const limit = subscription.plan.maxProducts;
    if (limit == null) {
      return;
    }

    const productCount = await this.prisma.product.count({
      where: { tenantId, isActive: true },
    });

    if (productCount >= limit) {
      throw new BadRequestException(
        `Product limit reached (${limit} on ${subscription.plan.name} plan)`,
      );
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

  private async assertStaffCanView(user: AuthenticatedUser) {
    if (user.role !== UserRole.STAFF) return;

    const staff = await this.prisma.staff.findFirst({
      where: { id: user.userId, tenantId: user.tenantId, isActive: true },
    });

    if (!staff?.canViewStock) {
      throw new NotFoundException('Product not found');
    }
  }

  private async validateGstSlab(gstSlabId: string) {
    const slab = await this.prisma.gstSlab.findFirst({
      where: { id: gstSlabId, isActive: true },
    });
    if (!slab) {
      throw new BadRequestException('Invalid GST slab');
    }
  }

  private toResponse(
    product: {
      id: string;
      tenantId: string;
      shopId: string;
      name: string;
      category: string | null;
      sku: string | null;
      unit: string;
      costPriceInPaise: number;
      sellingPriceInPaise: number;
      gstSlabId: string;
      stockQty: Prisma.Decimal;
      lowStockThreshold: Prisma.Decimal;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
      gstSlab: { rate: number };
    },
    user: AuthenticatedUser,
  ) {
    const base = {
      id: product.id,
      tenantId: product.tenantId,
      shopId: product.shopId,
      name: product.name,
      category: product.category,
      sku: product.sku,
      unit: product.unit,
      sellingPriceInPaise: product.sellingPriceInPaise,
      gstSlabId: product.gstSlabId,
      gstRate: product.gstSlab.rate,
      stockQty: product.stockQty.toString(),
      lowStockThreshold: product.lowStockThreshold.toString(),
      isActive: product.isActive,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    };

    if (user.role === UserRole.STAFF) {
      return base;
    }

    return { ...base, costPriceInPaise: product.costPriceInPaise };
  }
}
