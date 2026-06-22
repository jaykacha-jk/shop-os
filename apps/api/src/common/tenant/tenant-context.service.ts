import {
  Inject,
  Injectable,
  Scope,
  UnauthorizedException,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Request } from 'express';
import { AuthenticatedUser } from '../types/authenticated-user.type';

/** Request-scoped access to the authenticated tenant context from JWT. */
@Injectable({ scope: Scope.REQUEST })
export class TenantContext {
  constructor(
    @Inject(REQUEST) private readonly request: Request & { user?: AuthenticatedUser },
  ) {}

  get user(): AuthenticatedUser {
    if (!this.request.user) {
      throw new UnauthorizedException('Not authenticated');
    }
    return this.request.user;
  }

  get tenantId(): string {
    return this.user.tenantId;
  }

  get userId(): string {
    return this.user.userId;
  }

  get shopId(): string | undefined {
    return this.user.shopId;
  }
}
