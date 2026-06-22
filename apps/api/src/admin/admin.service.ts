import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SubscriptionStatus } from '@shop-os/shared-types';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { PrismaService } from '../prisma/prisma.service';
import { SubscriptionService } from '../subscription/subscription.service';
import { AdminAuditService } from './admin-audit.service';
import {
  CreateSubscriptionPlanDto,
  ListAdminTenantsQueryDto,
  ListAuditLogsQueryDto,
  UpdateSubscriptionPlanDto,
  UpdateTenantSubscriptionDto,
} from './dto/admin.dto';

@Injectable()
export class AdminService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AdminAuditService,
    private readonly subscriptionService: SubscriptionService,
  ) {}

  async listTenants(query: ListAdminTenantsQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(query.limit ?? 20, 100);
    const skip = (page - 1) * limit;

    const where: Prisma.TenantWhereInput = query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { phone: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [tenants, total] = await Promise.all([
      this.prisma.tenant.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          shops: { select: { id: true } },
          subscription: { include: { plan: true } },
        },
      }),
      this.prisma.tenant.count({ where }),
    ]);

    return {
      items: tenants.map((tenant) => ({
        id: tenant.id,
        phone: tenant.phone,
        name: tenant.name,
        shopCount: tenant.shops.length,
        createdAt: tenant.createdAt.toISOString(),
        subscription: tenant.subscription
          ? {
              id: tenant.subscription.id,
              status: tenant.subscription.status as SubscriptionStatus,
              planId: tenant.subscription.planId,
              planName: tenant.subscription.plan.name,
              trialEndsAt:
                tenant.subscription.trialEndsAt?.toISOString() ?? null,
              currentPeriodEnd:
                tenant.subscription.currentPeriodEnd?.toISOString() ?? null,
              effectiveStatus: this.subscriptionService.getEffectiveStatus(
                tenant.subscription,
              ),
            }
          : null,
      })),
      total,
      page,
      limit,
    };
  }

  async getTenant(id: string) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id },
      include: {
        shops: { select: { id: true, name: true, shopType: true } },
        subscription: { include: { plan: true } },
      },
    });

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return {
      id: tenant.id,
      phone: tenant.phone,
      name: tenant.name,
      shopCount: tenant.shops.length,
      shops: tenant.shops,
      createdAt: tenant.createdAt.toISOString(),
      subscription: tenant.subscription
        ? {
            id: tenant.subscription.id,
            status: tenant.subscription.status as SubscriptionStatus,
            planId: tenant.subscription.planId,
            planName: tenant.subscription.plan.name,
            trialEndsAt: tenant.subscription.trialEndsAt?.toISOString() ?? null,
            currentPeriodEnd:
              tenant.subscription.currentPeriodEnd?.toISOString() ?? null,
            effectiveStatus: this.subscriptionService.getEffectiveStatus(
              tenant.subscription,
            ),
          }
        : null,
    };
  }

  async updateTenantSubscription(
    tenantId: string,
    dto: UpdateTenantSubscriptionDto,
    admin: AuthenticatedUser,
    reason: string,
  ) {
    const tenant = await this.prisma.tenant.findUnique({
      where: { id: tenantId },
      include: { subscription: true },
    });

    if (!tenant?.subscription) {
      throw new NotFoundException('Tenant subscription not found');
    }

    if (dto.planId) {
      const plan = await this.prisma.subscriptionPlan.findFirst({
        where: { id: dto.planId, isActive: true },
      });
      if (!plan) {
        throw new BadRequestException('Invalid plan');
      }
    }

    const updated = await this.prisma.subscription.update({
      where: { tenantId },
      data: {
        planId: dto.planId,
        status: dto.status,
        trialEndsAt: dto.trialEndsAt ? new Date(dto.trialEndsAt) : undefined,
        currentPeriodEnd: dto.currentPeriodEnd
          ? new Date(dto.currentPeriodEnd)
          : undefined,
      },
      include: { plan: true },
    });

    await this.audit.log({
      superAdminId: admin.userId,
      tenantId,
      action: 'subscription.update',
      reason,
      metadata: { ...dto } as Prisma.InputJsonValue,
    });

    return {
      id: updated.id,
      status: updated.status as SubscriptionStatus,
      planId: updated.planId,
      planName: updated.plan.name,
      trialEndsAt: updated.trialEndsAt?.toISOString() ?? null,
      currentPeriodEnd: updated.currentPeriodEnd?.toISOString() ?? null,
      effectiveStatus: this.subscriptionService.getEffectiveStatus(updated),
    };
  }

  listPlans() {
    return this.prisma.subscriptionPlan.findMany({
      orderBy: { priceInPaise: 'asc' },
    }).then((plans) =>
      plans.map((plan) => ({
        id: plan.id,
        name: plan.name,
        priceInPaise: plan.priceInPaise,
        billingCycle: plan.billingCycle,
        maxShops: plan.maxShops,
        maxStaffPerShop: plan.maxStaffPerShop,
        maxProducts: plan.maxProducts,
        isActive: plan.isActive,
        createdAt: plan.createdAt.toISOString(),
        updatedAt: plan.updatedAt.toISOString(),
      })),
    );
  }

  async createPlan(dto: CreateSubscriptionPlanDto, admin: AuthenticatedUser) {
    const plan = await this.prisma.subscriptionPlan.create({ data: dto });

    await this.audit.log({
      superAdminId: admin.userId,
      tenantId: 'platform',
      action: 'plan.create',
      reason: `Created plan ${plan.name}`,
      metadata: { planId: plan.id },
    });

    return {
      id: plan.id,
      name: plan.name,
      priceInPaise: plan.priceInPaise,
      billingCycle: plan.billingCycle,
      maxShops: plan.maxShops,
      maxStaffPerShop: plan.maxStaffPerShop,
      maxProducts: plan.maxProducts,
      isActive: plan.isActive,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
    };
  }

  async updatePlan(
    id: string,
    dto: UpdateSubscriptionPlanDto,
    admin: AuthenticatedUser,
  ) {
    const existing = await this.prisma.subscriptionPlan.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException('Plan not found');
    }

    const plan = await this.prisma.subscriptionPlan.update({
      where: { id },
      data: dto,
    });

    await this.audit.log({
      superAdminId: admin.userId,
      tenantId: 'platform',
      action: 'plan.update',
      reason: `Updated plan ${plan.name}`,
      metadata: { planId: plan.id, changes: dto as Prisma.InputJsonValue },
    });

    return {
      id: plan.id,
      name: plan.name,
      priceInPaise: plan.priceInPaise,
      billingCycle: plan.billingCycle,
      maxShops: plan.maxShops,
      maxStaffPerShop: plan.maxStaffPerShop,
      maxProducts: plan.maxProducts,
      isActive: plan.isActive,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
    };
  }

  listAuditLogs(query: ListAuditLogsQueryDto) {
    return this.audit.list(query.page, query.limit);
  }
}
