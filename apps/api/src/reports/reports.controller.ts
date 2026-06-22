import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { UserRole } from '@shop-os/shared-types';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { SubscriptionGuard } from '../subscription/subscription.guard';
import { SalesService } from '../sales/sales.service';
import { DailyReportQueryDto } from './dto/report.dto';
import { ReportsService } from './reports.service';

@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard)
export class ReportsController {
  constructor(
    private readonly salesService: SalesService,
    private readonly reportsService: ReportsService,
  ) {}

  @Get('dashboard')
  @Roles(UserRole.OWNER)
  dashboard(@CurrentUser() user: AuthenticatedUser) {
    return this.reportsService.getDashboard(user);
  }

  @Get('daily')
  @Roles(UserRole.OWNER)
  daily(
    @Query() query: DailyReportQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.salesService.getDailyReport(user, query.date);
  }
}
