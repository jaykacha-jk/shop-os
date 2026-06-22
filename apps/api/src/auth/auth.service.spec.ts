import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { UserRole } from '@shop-os/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  const prismaMock = {
    tenant: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    staff: {
      findFirst: jest.fn(),
    },
    subscriptionPlan: {
      findFirst: jest.fn(),
    },
    $transaction: jest.fn(async (fn: (tx: typeof txMock) => Promise<unknown>) =>
      fn(txMock),
    ),
  };

  const txMock = {
    tenant: {
      create: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: JwtService, useValue: { signAsync: jest.fn().mockResolvedValue('token') } },
        {
          provide: ConfigService,
          useValue: { get: jest.fn().mockReturnValue('test') },
        },
      ],
    }).compile();

    service = module.get(AuthService);
    jest.clearAllMocks();
  });

  describe('verifyOtp', () => {
    it('issues JWT for owner', async () => {
      prismaMock.tenant.findUnique.mockResolvedValue({
        id: 'tenant-1',
        phone: '9000000001',
      });

      const result = await service.verifyOtp({
        phone: '9000000001',
        otp: '123456',
      });

      expect(result.accessToken).toBe('token');
      expect(result.user.role).toBe(UserRole.OWNER);
      expect(result.user.tenantId).toBe('tenant-1');
    });

    it('rejects invalid OTP', async () => {
      await expect(
        service.verifyOtp({ phone: '9000000001', otp: '000000' }),
      ).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('signup', () => {
    it('provisions tenant with trial subscription', async () => {
      prismaMock.tenant.findUnique.mockResolvedValue(null);
      prismaMock.staff.findFirst.mockResolvedValue(null);
      prismaMock.subscriptionPlan.findFirst.mockResolvedValue({
        id: 'plan-starter',
      });
      txMock.tenant.create.mockResolvedValue({
        id: 'new-tenant',
        phone: '9000000099',
      });

      const result = await service.signup({
        phone: '9000000099',
        otp: '123456',
        ownerName: 'New Owner',
        shopName: 'My Shop',
        shopType: 'general_store',
      });

      expect(result.user.tenantId).toBe('new-tenant');
      expect(result.user.role).toBe(UserRole.OWNER);
      expect(txMock.tenant.create).toHaveBeenCalled();
    });
  });

  describe('me', () => {
    it('returns checkpoint message', () => {
      const result = service.me({
        userId: 'u1',
        tenantId: 't1',
        role: UserRole.OWNER,
      });

      expect(result.message).toContain('t1');
      expect(result.message).toContain(UserRole.OWNER);
    });
  });
});
