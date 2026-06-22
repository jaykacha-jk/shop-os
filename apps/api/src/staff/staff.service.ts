import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@shop-os/shared-types';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { TenantScopedPrisma } from '../common/tenant/tenant-scoped-prisma.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateStaffDto,
  ListStaffQueryDto,
  UpdateStaffDto,
} from './dto/staff.dto';

@Injectable()
export class StaffService {
  constructor(
    private readonly tenantPrisma: TenantScopedPrisma,
    private readonly prisma: PrismaService,
  ) {}

  async list(query: ListStaffQueryDto, user: AuthenticatedUser) {
    const where: Prisma.StaffWhereInput = {
      tenantId: user.tenantId,
      ...(query.shopId ? { shopId: query.shopId } : {}),
    };

    const staff = await this.prisma.staff.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: { shop: { select: { name: true } } },
    });

    return staff.map((member) => this.toResponse(member));
  }

  async create(dto: CreateStaffDto, user: AuthenticatedUser) {
    const shopId = dto.shopId ?? (await this.resolveShopId(user));

    const shop = await this.tenantPrisma.shop.findFirst({
      where: { id: shopId },
    });
    if (!shop) {
      throw new NotFoundException('Shop not found');
    }

    await this.assertStaffLimit(shopId, user.tenantId);

    const existingPhone = await this.prisma.staff.findFirst({
      where: { shopId, phone: dto.phone },
    });
    if (existingPhone) {
      throw new BadRequestException('Staff with this phone already exists');
    }

    const tenantPhone = await this.prisma.tenant.findFirst({
      where: { phone: dto.phone },
    });
    if (tenantPhone) {
      throw new BadRequestException('Phone belongs to an owner account');
    }

    const member = await this.prisma.staff.create({
      data: {
        tenantId: user.tenantId,
        shopId,
        phone: dto.phone,
        name: dto.name,
        canViewStock: dto.canViewStock ?? false,
        canViewSupplier: dto.canViewSupplier ?? false,
      },
      include: { shop: { select: { name: true } } },
    });

    return this.toResponse(member);
  }

  async update(id: string, dto: UpdateStaffDto, user: AuthenticatedUser) {
    const existing = await this.tenantPrisma.staff.findFirst({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Staff not found');
    }

    const result = await this.prisma.staff.updateMany({
      where: { id, tenantId: user.tenantId },
      data: dto,
    });

    if (result.count === 0) {
      throw new NotFoundException('Staff not found');
    }

    const updated = await this.prisma.staff.findFirstOrThrow({
      where: { id, tenantId: user.tenantId },
      include: { shop: { select: { name: true } } },
    });

    return this.toResponse(updated);
  }

  private async assertStaffLimit(shopId: string, tenantId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { tenantId },
      include: { plan: true },
    });

    if (!subscription) {
      throw new BadRequestException('No subscription found');
    }

    const activeCount = await this.prisma.staff.count({
      where: { shopId, tenantId, isActive: true },
    });

    if (activeCount >= subscription.plan.maxStaffPerShop) {
      throw new BadRequestException(
        `Staff limit reached (${subscription.plan.maxStaffPerShop} per shop on ${subscription.plan.name} plan)`,
      );
    }
  }

  private async resolveShopId(user: AuthenticatedUser): Promise<string> {
    const shop = await this.tenantPrisma.shop.findFirst({
      orderBy: { createdAt: 'asc' },
    });

    if (!shop) {
      throw new BadRequestException('No shop found for this tenant');
    }

    return shop.id;
  }

  private toResponse(
    member: {
      id: string;
      tenantId: string;
      shopId: string;
      phone: string;
      name: string | null;
      canViewStock: boolean;
      canViewSupplier: boolean;
      isActive: boolean;
      createdAt: Date;
      updatedAt: Date;
      shop: { name: string };
    },
  ) {
    return {
      id: member.id,
      tenantId: member.tenantId,
      shopId: member.shopId,
      shopName: member.shop.name,
      phone: member.phone,
      name: member.name,
      canViewStock: member.canViewStock,
      canViewSupplier: member.canViewSupplier,
      isActive: member.isActive,
      createdAt: member.createdAt.toISOString(),
      updatedAt: member.updatedAt.toISOString(),
    };
  }
}
