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
import { SubscriptionGuard } from '../subscription/subscription.guard';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import {
  CreatePurchaseDto,
  ListPurchasesQueryDto,
  UpdatePurchasePaymentStatusDto,
} from './dto/purchase.dto';
import { PurchasesService } from './purchases.service';

@Controller('purchases')
@UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard)
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  @Get()
  @Roles(UserRole.OWNER)
  list(
    @Query() query: ListPurchasesQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.purchasesService.list(query, user);
  }

  @Get(':id')
  @Roles(UserRole.OWNER)
  getById(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.purchasesService.getById(id, user);
  }

  @Post()
  @Roles(UserRole.OWNER)
  create(
    @Body() dto: CreatePurchaseDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.purchasesService.create(dto, user);
  }

  @Patch(':id/receive')
  @Roles(UserRole.OWNER)
  markReceived(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.purchasesService.markReceived(id, user);
  }

  @Patch(':id/payment-status')
  @Roles(UserRole.OWNER)
  updatePaymentStatus(
    @Param('id') id: string,
    @Body() dto: UpdatePurchasePaymentStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.purchasesService.updatePaymentStatus(id, dto, user);
  }
}
