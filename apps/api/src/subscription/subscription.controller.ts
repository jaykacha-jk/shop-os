import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UserRole } from '@shop-os/shared-types';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { SkipSubscriptionCheck } from './skip-subscription-check.decorator';
import { SubscriptionGuard } from './subscription.guard';
import {
  CheckoutSubscriptionDto,
  RenewSubscriptionDto,
  VerifySubscriptionPaymentDto,
} from './dto/subscription.dto';
import { SubscriptionService } from './subscription.service';

@Controller('subscription')
@UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard)
export class SubscriptionController {
  constructor(
    private readonly subscriptionService: SubscriptionService,
    private readonly config: ConfigService,
  ) {}

  @Get('me')
  @Roles(UserRole.OWNER)
  me(@CurrentUser() user: AuthenticatedUser) {
    return this.subscriptionService.getOwnerStatus(user.tenantId);
  }

  @Get('plans')
  @Roles(UserRole.OWNER)
  listPlans() {
    return this.subscriptionService.listActivePlans();
  }

  @Get('payment-config')
  @Roles(UserRole.OWNER)
  paymentConfig() {
    return this.subscriptionService.getPaymentConfig();
  }

  @Get('payments')
  @Roles(UserRole.OWNER)
  payments(@CurrentUser() user: AuthenticatedUser) {
    return this.subscriptionService.listPayments(user.tenantId);
  }

  @Post('checkout')
  @Roles(UserRole.OWNER)
  @SkipSubscriptionCheck()
  checkout(
    @Body() dto: CheckoutSubscriptionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.subscriptionService.createCheckout(user.tenantId, dto.planId);
  }

  @Post('verify-payment')
  @Roles(UserRole.OWNER)
  @SkipSubscriptionCheck()
  verifyPayment(
    @Body() dto: VerifySubscriptionPaymentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.subscriptionService.verifyPayment(
      user.tenantId,
      dto.planId,
      dto.razorpayOrderId,
      dto.razorpayPaymentId,
      dto.razorpaySignature,
    );
  }

  /** Dev-only simulated renewal when Razorpay keys are not set. */
  @Post('renew')
  @Roles(UserRole.OWNER)
  @SkipSubscriptionCheck()
  renew(
    @Body() dto: RenewSubscriptionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    if (this.config.get('NODE_ENV') === 'production') {
      throw new ForbiddenException(
        'Dev renewal is disabled in production. Use Razorpay checkout.',
      );
    }

    return this.subscriptionService.devRenew(user.tenantId, dto.planId);
  }
}
