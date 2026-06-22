import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminAuditService {
  constructor(private readonly prisma: PrismaService) {}

  async log(params: {
    superAdminId: string;
    tenantId: string;
    action: string;
    reason: string;
    metadata?: Prisma.InputJsonValue;
  }) {
    return this.prisma.auditLog.create({ data: params });
  }

  async list(page = 1, limit = 50) {
    const take = Math.min(limit, 100);
    const skip = (page - 1) * take;

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          superAdmin: { select: { email: true } },
        },
      }),
      this.prisma.auditLog.count(),
    ]);

    return {
      items: items.map((entry) => ({
        id: entry.id,
        superAdminId: entry.superAdminId,
        superAdminEmail: entry.superAdmin.email,
        tenantId: entry.tenantId,
        action: entry.action,
        reason: entry.reason,
        metadata: entry.metadata as Record<string, unknown> | null,
        createdAt: entry.createdAt.toISOString(),
      })),
      total,
      page,
      limit: take,
    };
  }
}
