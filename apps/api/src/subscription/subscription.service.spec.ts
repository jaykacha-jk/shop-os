import { Test, TestingModule } from '@nestjs/testing';
import { SubscriptionStatus } from '@shop-os/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { RazorpayService } from './razorpay.service';
import { SubscriptionService } from './subscription.service';

const razorpayMock = {
  isConfigured: jest.fn().mockReturnValue(false),
  getKeyId: jest.fn().mockReturnValue(null),
  createOrder: jest.fn(),
  verifyPaymentSignature: jest.fn(),
};

describe('SubscriptionService', () => {
  let service: SubscriptionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionService,
        { provide: PrismaService, useValue: {} },
        { provide: RazorpayService, useValue: razorpayMock },
      ],
    }).compile();

    service = module.get(SubscriptionService);
  });

  it('returns GRACE for 2 days after trial ends', () => {
    const trialEndsAt = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const status = service.getEffectiveStatus({
      status: SubscriptionStatus.TRIAL,
      trialEndsAt,
      currentPeriodEnd: null,
    } as never);

    expect(status).toBe(SubscriptionStatus.GRACE);
  });

  it('returns EXPIRED after grace window', () => {
    const trialEndsAt = new Date(Date.now() - 5 * 24 * 60 * 60 * 1000);
    const status = service.getEffectiveStatus({
      status: SubscriptionStatus.TRIAL,
      trialEndsAt,
      currentPeriodEnd: null,
    } as never);

    expect(status).toBe(SubscriptionStatus.EXPIRED);
  });

  it('allows writes only for TRIAL and ACTIVE', () => {
    expect(service.canWrite(SubscriptionStatus.TRIAL)).toBe(true);
    expect(service.canWrite(SubscriptionStatus.ACTIVE)).toBe(true);
    expect(service.canWrite(SubscriptionStatus.GRACE)).toBe(false);
    expect(service.canWrite(SubscriptionStatus.EXPIRED)).toBe(false);
  });
});

describe('SubscriptionService devRenew', () => {
  let service: SubscriptionService;

  const prismaMock = {
    subscriptionPlan: { findFirst: jest.fn() },
    subscription: { update: jest.fn() },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SubscriptionService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: RazorpayService, useValue: razorpayMock },
      ],
    }).compile();

    service = module.get(SubscriptionService);
    jest.clearAllMocks();
  });

  it('activates subscription with yearly period end', async () => {
    prismaMock.subscriptionPlan.findFirst.mockResolvedValue({
      id: 'plan-1',
      billingCycle: 'yearly',
    });
    prismaMock.subscription.update.mockResolvedValue({});
    jest.spyOn(service, 'getOwnerStatus').mockResolvedValue({
      status: SubscriptionStatus.ACTIVE,
      effectiveStatus: SubscriptionStatus.ACTIVE,
      canWrite: true,
      plan: {
        id: 'plan-1',
        name: 'Starter',
        maxShops: 1,
        maxStaffPerShop: 2,
        maxProducts: 500,
      },
      trialEndsAt: null,
      currentPeriodEnd: '2027-01-01T00:00:00.000Z',
      graceDaysRemaining: null,
      usage: {
        shops: { used: 1, limit: 1 },
        staffPerShop: { used: 1, limit: 2 },
        products: { used: 10, limit: 500 },
      },
      renewalReminder: null,
    });

    const result = await service.devRenew('tenant-1', 'plan-1');

    expect(result.canWrite).toBe(true);
    expect(prismaMock.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tenantId: 'tenant-1' },
        data: expect.objectContaining({
          planId: 'plan-1',
          status: SubscriptionStatus.ACTIVE,
        }),
      }),
    );
  });
});
