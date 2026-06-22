import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { SubscriptionStatus } from '@shop-os/shared-types';
import { Subscription, SubscriptionPaymentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RazorpayService } from './razorpay.service';

const GRACE_PERIOD_DAYS = 3;

@Injectable()
export class SubscriptionService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly razorpay: RazorpayService,
  ) {}

  getEffectiveStatus(subscription: Subscription): SubscriptionStatus {
    const now = new Date();

    if (subscription.status === SubscriptionStatus.SUSPENDED) {
      return SubscriptionStatus.SUSPENDED;
    }

    if (
      subscription.status === SubscriptionStatus.EXPIRED ||
      subscription.status === SubscriptionStatus.GRACE
    ) {
      const periodEnd = this.getPeriodEnd(subscription);
      if (periodEnd) {
        const graceEnd = this.addGraceDays(periodEnd);
        if (now >= graceEnd) {
          return SubscriptionStatus.EXPIRED;
        }
        if (now >= periodEnd) {
          return SubscriptionStatus.GRACE;
        }
      }
      return subscription.status as SubscriptionStatus;
    }

    const periodEnd = this.getPeriodEnd(subscription);
    if (periodEnd && periodEnd < now) {
      const graceEnd = this.addGraceDays(periodEnd);
      return now < graceEnd
        ? SubscriptionStatus.GRACE
        : SubscriptionStatus.EXPIRED;
    }

    return subscription.status as SubscriptionStatus;
  }

  canWrite(status: SubscriptionStatus): boolean {
    return (
      status === SubscriptionStatus.TRIAL ||
      status === SubscriptionStatus.ACTIVE
    );
  }

  async assertWriteAccess(tenantId: string): Promise<void> {
    const subscription = await this.prisma.subscription.findUnique({
      where: { tenantId },
    });

    if (!subscription) {
      throw new ForbiddenException('No subscription found for this tenant');
    }

    const effective = this.getEffectiveStatus(subscription);
    if (!this.canWrite(effective)) {
      throw new ForbiddenException(
        `Subscription ${effective.toLowerCase()}: write access disabled. Renew to continue.`,
      );
    }
  }

  async getOwnerStatus(tenantId: string) {
    const subscription = await this.prisma.subscription.findUnique({
      where: { tenantId },
      include: { plan: true },
    });

    if (!subscription) {
      throw new BadRequestException('No subscription found');
    }

    const effectiveStatus = this.getEffectiveStatus(subscription);
    const periodEnd = this.getPeriodEnd(subscription);
    let graceDaysRemaining: number | null = null;

    if (effectiveStatus === SubscriptionStatus.GRACE && periodEnd) {
      const graceEnd = this.addGraceDays(periodEnd);
      graceDaysRemaining = Math.max(
        0,
        Math.ceil((graceEnd.getTime() - Date.now()) / (24 * 60 * 60 * 1000)),
      );
    }

    return {
      status: subscription.status as SubscriptionStatus,
      effectiveStatus,
      canWrite: this.canWrite(effectiveStatus),
      plan: {
        id: subscription.plan.id,
        name: subscription.plan.name,
        maxShops: subscription.plan.maxShops,
        maxStaffPerShop: subscription.plan.maxStaffPerShop,
        maxProducts: subscription.plan.maxProducts,
      },
      trialEndsAt: subscription.trialEndsAt?.toISOString() ?? null,
      currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
      graceDaysRemaining,
      usage: await this.getPlanUsage(tenantId, subscription.plan),
      renewalReminder: this.getRenewalReminder(subscription),
    };
  }

  async listPayments(tenantId: string) {
    const payments = await this.prisma.subscriptionPayment.findMany({
      where: { tenantId, status: SubscriptionPaymentStatus.PAID },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });

    if (payments.length === 0) {
      return [];
    }

    const planIds = [...new Set(payments.map((p) => p.planId))];
    const plans = await this.prisma.subscriptionPlan.findMany({
      where: { id: { in: planIds } },
      select: { id: true, name: true },
    });
    const planNames = new Map(plans.map((p) => [p.id, p.name]));

    return payments.map((payment) => ({
      id: payment.id,
      planId: payment.planId,
      planName: planNames.get(payment.planId) ?? 'Unknown plan',
      amountInPaise: payment.amountInPaise,
      paidAt: payment.updatedAt.toISOString(),
      razorpayPaymentId: payment.razorpayPaymentId,
    }));
  }

  async getPlanUsage(
    tenantId: string,
    plan: {
      maxShops: number;
      maxStaffPerShop: number;
      maxProducts: number | null;
    },
  ) {
    const primaryShop = await this.prisma.shop.findFirst({
      where: { tenantId },
      orderBy: { createdAt: 'asc' },
      select: { id: true },
    });

    const [shopCount, productCount, staffCount] = await Promise.all([
      this.prisma.shop.count({ where: { tenantId } }),
      this.prisma.product.count({ where: { tenantId, isActive: true } }),
      primaryShop
        ? this.prisma.staff.count({
            where: {
              tenantId,
              shopId: primaryShop.id,
              isActive: true,
            },
          })
        : Promise.resolve(0),
    ]);

    return {
      shops: { used: shopCount, limit: plan.maxShops },
      staffPerShop: { used: staffCount, limit: plan.maxStaffPerShop },
      products: { used: productCount, limit: plan.maxProducts },
    };
  }

  async listActivePlans() {
    const plans = await this.prisma.subscriptionPlan.findMany({
      where: { isActive: true },
      orderBy: { priceInPaise: 'asc' },
    });

    return plans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      priceInPaise: plan.priceInPaise,
      billingCycle: plan.billingCycle,
      maxShops: plan.maxShops,
      maxStaffPerShop: plan.maxStaffPerShop,
      maxProducts: plan.maxProducts,
    }));
  }

  getPaymentConfig() {
    return {
      razorpayEnabled: this.razorpay.isConfigured(),
      keyId: this.razorpay.getKeyId(),
    };
  }

  async createCheckout(tenantId: string, planId: string) {
    if (!this.razorpay.isConfigured()) {
      throw new BadRequestException(
        'Online payment is not configured. Use dev renewal in local mode.',
      );
    }

    const plan = await this.prisma.subscriptionPlan.findFirst({
      where: { id: planId, isActive: true },
    });

    if (!plan) {
      throw new BadRequestException('Invalid plan');
    }

    const receipt = `sub_${tenantId.slice(-8)}_${Date.now().toString(36)}`.slice(
      0,
      40,
    );

    const order = await this.razorpay.createOrder(
      plan.priceInPaise,
      receipt,
      { tenantId, planId: plan.id },
    );

    await this.prisma.subscriptionPayment.create({
      data: {
        tenantId,
        planId: plan.id,
        razorpayOrderId: order.id,
        amountInPaise: plan.priceInPaise,
      },
    });

    return {
      orderId: order.id,
      amountInPaise: plan.priceInPaise,
      currency: 'INR',
      keyId: this.razorpay.getKeyId()!,
      planId: plan.id,
      planName: plan.name,
    };
  }

  async verifyPayment(
    tenantId: string,
    planId: string,
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
  ) {
    const payment = await this.prisma.subscriptionPayment.findFirst({
      where: { tenantId, razorpayOrderId, planId },
    });

    if (!payment) {
      throw new BadRequestException('Payment session not found');
    }

    if (payment.status === SubscriptionPaymentStatus.PAID) {
      return this.getOwnerStatus(tenantId);
    }

    if (
      !this.razorpay.verifyPaymentSignature(
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
      )
    ) {
      await this.prisma.subscriptionPayment.update({
        where: { id: payment.id },
        data: { status: SubscriptionPaymentStatus.FAILED },
      });
      throw new BadRequestException('Invalid payment signature');
    }

    await this.prisma.subscriptionPayment.update({
      where: { id: payment.id },
      data: {
        status: SubscriptionPaymentStatus.PAID,
        razorpayPaymentId,
      },
    });

    return this.activatePlan(tenantId, planId);
  }

  async devRenew(tenantId: string, planId: string) {
    return this.activatePlan(tenantId, planId);
  }

  async activatePlan(tenantId: string, planId: string) {
    const plan = await this.prisma.subscriptionPlan.findFirst({
      where: { id: planId, isActive: true },
    });

    if (!plan) {
      throw new BadRequestException('Invalid plan');
    }

    const periodEnd = new Date();
    if (plan.billingCycle === 'monthly') {
      periodEnd.setMonth(periodEnd.getMonth() + 1);
    } else {
      periodEnd.setFullYear(periodEnd.getFullYear() + 1);
    }

    await this.prisma.subscription.update({
      where: { tenantId },
      data: {
        planId: plan.id,
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: periodEnd,
      },
    });

    return this.getOwnerStatus(tenantId);
  }

  private getPeriodEnd(subscription: Subscription): Date | null {
    if (subscription.status === SubscriptionStatus.TRIAL) {
      return subscription.trialEndsAt;
    }
    return subscription.currentPeriodEnd ?? subscription.trialEndsAt;
  }

  private addGraceDays(date: Date): Date {
    return new Date(
      date.getTime() + GRACE_PERIOD_DAYS * 24 * 60 * 60 * 1000,
    );
  }

  private getRenewalReminder(subscription: Subscription) {
    const end =
      subscription.status === SubscriptionStatus.TRIAL
        ? subscription.trialEndsAt
        : subscription.currentPeriodEnd;

    if (!end) {
      return null;
    }

    const daysRemaining = Math.ceil(
      (end.getTime() - Date.now()) / (24 * 60 * 60 * 1000),
    );

    if (daysRemaining < 0 || daysRemaining > 7) {
      return null;
    }

    return {
      daysRemaining,
      urgency: daysRemaining <= 1 ? ('day' as const) : ('week' as const),
    };
  }
}
