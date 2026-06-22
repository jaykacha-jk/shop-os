import {
  CanActivate,
  ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '@shop-os/shared-types';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { SKIP_SUBSCRIPTION_CHECK_KEY } from './skip-subscription-check.decorator';
import { SubscriptionService } from './subscription.service';

@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(
    private readonly subscriptionService: SubscriptionService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const skip = this.reflector.getAllAndOverride<boolean>(
      SKIP_SUBSCRIPTION_CHECK_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (skip) return true;

    const request = context.switchToHttp().getRequest<{
      method: string;
      user?: AuthenticatedUser;
    }>();

    if (!request.user) return true;

    if (request.user.role === UserRole.SUPER_ADMIN) return true;

    const method = request.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      return true;
    }

    await this.subscriptionService.assertWriteAccess(request.user.tenantId);
    return true;
  }
}
