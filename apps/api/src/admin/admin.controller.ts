import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@shop-os/shared-types';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { SkipSubscriptionCheck } from '../subscription/skip-subscription-check.decorator';
import { AdminService } from './admin.service';
import {
  CreateSubscriptionPlanDto,
  ListAdminTenantsQueryDto,
  ListAuditLogsQueryDto,
  UpdateSubscriptionPlanDto,
  UpdateTenantSubscriptionDto,
} from './dto/admin.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.SUPER_ADMIN)
@SkipSubscriptionCheck()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('tenants')
  listTenants(@Query() query: ListAdminTenantsQueryDto) {
    return this.adminService.listTenants(query);
  }

  @Get('tenants/:id')
  getTenant(@Param('id') id: string) {
    return this.adminService.getTenant(id);
  }

  @Patch('tenants/:id/subscription')
  updateTenantSubscription(
    @Param('id') id: string,
    @Body() dto: UpdateTenantSubscriptionDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.adminService.updateTenantSubscription(
      id,
      dto,
      admin,
      dto.reason,
    );
  }

  @Get('plans')
  listPlans() {
    return this.adminService.listPlans();
  }

  @Post('plans')
  createPlan(
    @Body() dto: CreateSubscriptionPlanDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.adminService.createPlan(dto, admin);
  }

  @Patch('plans/:id')
  updatePlan(
    @Param('id') id: string,
    @Body() dto: UpdateSubscriptionPlanDto,
    @CurrentUser() admin: AuthenticatedUser,
  ) {
    return this.adminService.updatePlan(id, dto, admin);
  }

  @Get('audit-logs')
  listAuditLogs(@Query() query: ListAuditLogsQueryDto) {
    return this.adminService.listAuditLogs(query);
  }
}
