import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { UserRole } from '@shop-os/shared-types';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { SubscriptionGuard } from '../subscription/subscription.guard';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { SyncBillsDto } from './dto/sync-bills.dto';
import { SalesService } from './sales.service';

@Controller('sales')
@UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard)
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  @Post('sync')
  @HttpCode(200)
  @Roles(UserRole.OWNER, UserRole.STAFF)
  syncBills(
    @Body() dto: SyncBillsDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.salesService.syncBills(dto, user);
  }

  /** Staff: own shift today. Owner: all shop bills today. */
  @Get('shift-summary')
  @Roles(UserRole.OWNER, UserRole.STAFF)
  shiftSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.salesService.getShiftSummary(user);
  }
}
