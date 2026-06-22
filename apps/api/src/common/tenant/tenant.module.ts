import { Global, Module } from '@nestjs/common';
import { TenantContext } from './tenant-context.service';
import { TenantScopedPrisma } from './tenant-scoped-prisma.service';

@Global()
@Module({
  providers: [TenantContext, TenantScopedPrisma],
  exports: [TenantContext, TenantScopedPrisma],
})
export class TenantModule {}
