import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { SubscriptionStatus, UserRole } from '@shop-os/shared-types';
import { verifyPassword } from '../common/crypto/password';
import { PLATFORM_TENANT_ID } from '../common/constants/platform';
import { PrismaService } from '../prisma/prisma.service';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { AdminLoginDto } from './dto/admin-login.dto';
import { RequestOtpDto, SignupDto, VerifyOtpDto } from './dto/auth.dto';

/** Dev OTP stub — set DEV_OTP in .env; replace with MSG91 in production. */
const DEFAULT_DEV_OTP = '123456';
const TRIAL_DAYS = 14;
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private devOtp(): string {
    return this.config.get<string>('DEV_OTP') ?? DEFAULT_DEV_OTP;
  }

  async requestOtp(dto: RequestOtpDto): Promise<{ message: string }> {
    const phone = dto.phone;

    const tenant = await this.prisma.tenant.findUnique({ where: { phone } });
    const staff = tenant
      ? null
      : await this.prisma.staff.findFirst({ where: { phone, isActive: true } });

    if (!tenant && !staff) {
      throw new UnauthorizedException('Phone number not registered');
    }

    // Stub: always accept DEV_OTP on verify. Log for local dev.
    if (this.config.get('NODE_ENV') !== 'production') {
      console.log(`[OTP stub] phone=${phone} otp=${this.devOtp()}`);
    }

    return { message: 'OTP sent' };
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<{ accessToken: string; user: AuthenticatedUser }> {
    if (dto.otp !== this.devOtp()) {
      throw new UnauthorizedException('Invalid OTP');
    }

    const user = await this.resolveUser(dto.phone);
    const payload: AuthenticatedUser = user;

    const accessToken = await this.jwtService.signAsync(payload);

    return { accessToken, user };
  }

  async requestSignupOtp(dto: RequestOtpDto): Promise<{ message: string }> {
    await this.assertPhoneAvailable(dto.phone);

    if (this.config.get('NODE_ENV') !== 'production') {
      console.log(`[Signup OTP stub] phone=${dto.phone} otp=${this.devOtp()}`);
    }

    return { message: 'OTP sent' };
  }

  async signup(
    dto: SignupDto,
  ): Promise<{ accessToken: string; user: AuthenticatedUser }> {
    if (dto.otp !== this.devOtp()) {
      throw new UnauthorizedException('Invalid OTP');
    }

    await this.assertPhoneAvailable(dto.phone);

    const plan = dto.planId
      ? await this.prisma.subscriptionPlan.findFirst({
          where: { id: dto.planId, isActive: true },
        })
      : await this.prisma.subscriptionPlan.findFirst({
          where: { isActive: true },
          orderBy: { priceInPaise: 'asc' },
        });

    if (!plan) {
      throw new BadRequestException('No subscription plan available');
    }

    const trialEndsAt = new Date();
    trialEndsAt.setDate(trialEndsAt.getDate() + TRIAL_DAYS);

    const tenant = await this.prisma.$transaction(async (tx) => {
      const created = await tx.tenant.create({
        data: {
          phone: dto.phone,
          name: dto.ownerName,
          shops: {
            create: {
              name: dto.shopName,
              shopType: dto.shopType,
            },
          },
          subscription: {
            create: {
              planId: plan.id,
              status: SubscriptionStatus.TRIAL,
              trialEndsAt,
            },
          },
        },
        include: { shops: true },
      });

      return created;
    });

    const user: AuthenticatedUser = {
      userId: tenant.id,
      tenantId: tenant.id,
      role: UserRole.OWNER,
    };

    const accessToken = await this.jwtService.signAsync(user);
    return { accessToken, user };
  }

  async adminLogin(
    dto: AdminLoginDto,
  ): Promise<{ accessToken: string; user: AuthenticatedUser }> {
    const admin = await this.prisma.superAdmin.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!admin || !verifyPassword(dto.password, admin.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const user: AuthenticatedUser = {
      userId: admin.id,
      tenantId: PLATFORM_TENANT_ID,
      role: UserRole.SUPER_ADMIN,
    };

    const accessToken = await this.jwtService.signAsync(user);
    return { accessToken, user };
  }

  me(user: AuthenticatedUser): AuthenticatedUser & { message: string } {
    return {
      ...user,
      message: `Your tenantId is ${user.tenantId}, your role is ${user.role}`,
    };
  }

  private async resolveUser(phone: string): Promise<AuthenticatedUser> {
    const tenant = await this.prisma.tenant.findUnique({ where: { phone } });

    if (tenant) {
      return {
        userId: tenant.id,
        tenantId: tenant.id,
        role: UserRole.OWNER,
      };
    }

    const staff = await this.prisma.staff.findFirst({
      where: { phone, isActive: true },
    });

    if (staff) {
      return {
        userId: staff.id,
        tenantId: staff.tenantId,
        role: UserRole.STAFF,
        shopId: staff.shopId,
      };
    }

    throw new UnauthorizedException('Phone number not registered');
  }

  private async assertPhoneAvailable(phone: string) {
    const tenant = await this.prisma.tenant.findUnique({ where: { phone } });
    if (tenant) {
      throw new ConflictException('Phone number already registered');
    }

    const staff = await this.prisma.staff.findFirst({
      where: { phone, isActive: true },
    });
    if (staff) {
      throw new ConflictException('Phone number already registered');
    }
  }
}
