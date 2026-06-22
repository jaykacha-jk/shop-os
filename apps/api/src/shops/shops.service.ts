import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@shop-os/shared-types';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateShopDto } from './dto/shop.dto';

@Injectable()
export class ShopsService {
  constructor(
    private readonly tenantPrisma: TenantScopedPrisma,
    private readonly prisma: PrismaService,
  ) {}

  async list(user: AuthenticatedUser) {
    const where =
      user.role === UserRole.STAFF && user.shopId
        ? { id: user.shopId }
        : undefined;

    const shops = await this.tenantPrisma.shop.findMany({
      where,
      orderBy: { createdAt: 'asc' },
    });

    return shops.map((shop) => this.toResponse(shop));
  }

  async findOne(id: string, user: AuthenticatedUser) {
    if (user.role === UserRole.STAFF && user.shopId !== id) {
      throw new NotFoundException('Shop not found');
    }

    const shop = await this.tenantPrisma.shop.findFirst({ where: { id } });

    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    return this.toResponse(shop);
  }

  async update(id: string, dto: UpdateShopDto, user: AuthenticatedUser) {
    const existing = await this.tenantPrisma.shop.findFirst({ where: { id } });

    if (!existing) {
      throw new NotFoundException('Shop not found');
    }

    const result = await this.prisma.shop.updateMany({
      where: { id, tenantId: user.tenantId },
      data: dto,
    });

    if (result.count === 0) {
      throw new NotFoundException('Shop not found');
    }

    const updated = await this.tenantPrisma.shop.findFirst({ where: { id } });
    return this.toResponse(updated!);
  }

  private toResponse(shop: {
    id: string;
    tenantId: string;
    name: string;
    shopType: string;
    address: string | null;
    gstin: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) {
    return {
      id: shop.id,
      tenantId: shop.tenantId,
      name: shop.name,
      shopType: shop.shopType,
      address: shop.address,
      gstin: shop.gstin,
      createdAt: shop.createdAt.toISOString(),
      updatedAt: shop.updatedAt.toISOString(),
    };
  }
}
