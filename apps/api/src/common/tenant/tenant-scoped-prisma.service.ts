import {
  Inject,
  Injectable,
  Scope,
  UnauthorizedException,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Prisma } from '@prisma/client';
import { Request } from 'express';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedUser } from '../types/authenticated-user.type';

/**
 * Request-scoped Prisma wrapper that injects tenantId on every query.
 * Use this instead of PrismaService directly for tenant-scoped models.
 */
@Injectable({ scope: Scope.REQUEST })
export class TenantScopedPrisma {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(REQUEST) private readonly request: Request & { user?: AuthenticatedUser },
  ) {}

  private get tenantId(): string {
    if (!this.request.user?.tenantId) {
      throw new UnauthorizedException('Tenant context required');
    }
    return this.request.user.tenantId;
  }

  private scopedWhere<T extends Record<string, unknown>>(
    where?: T,
  ): T & { tenantId: string } {
    return { ...where, tenantId: this.tenantId } as T & { tenantId: string };
  }

  get shop() {
    return {
      findMany: (args?: Prisma.ShopFindManyArgs) =>
        this.prisma.shop.findMany({
          ...args,
          where: this.scopedWhere(args?.where),
        }),
      findFirst: (args?: Prisma.ShopFindFirstArgs) =>
        this.prisma.shop.findFirst({
          ...args,
          where: this.scopedWhere(args?.where),
        }),
    };
  }

  get product() {
    return {
      findMany: (args?: Prisma.ProductFindManyArgs) =>
        this.prisma.product.findMany({
          ...args,
          where: this.scopedWhere(args?.where),
        }),
      findFirst: (args?: Prisma.ProductFindFirstArgs) =>
        this.prisma.product.findFirst({
          ...args,
          where: this.scopedWhere(args?.where),
        }),
      create: (args: Omit<Prisma.ProductCreateArgs, 'data'> & {
        data: Omit<Prisma.ProductCreateInput, 'tenantId'>;
      }) =>
        this.prisma.product.create({
          ...args,
          data: { ...args.data, tenantId: this.tenantId },
        }),
    };
  }

  get supplier() {
    return {
      findMany: (args?: Prisma.SupplierFindManyArgs) =>
        this.prisma.supplier.findMany({
          ...args,
          where: this.scopedWhere(args?.where),
        }),
      findFirst: (args?: Prisma.SupplierFindFirstArgs) =>
        this.prisma.supplier.findFirst({
          ...args,
          where: this.scopedWhere(args?.where),
        }),
    };
  }

  get purchase() {
    return {
      findFirst: (args?: Prisma.PurchaseFindFirstArgs) =>
        this.prisma.purchase.findFirst({
          ...args,
          where: this.scopedWhere(args?.where),
        }),
    };
  }

  get staff() {
    return {
      findFirst: (args?: Prisma.StaffFindFirstArgs) =>
        this.prisma.staff.findFirst({
          ...args,
          where: this.scopedWhere(args?.where),
        }),
    };
  }
}
