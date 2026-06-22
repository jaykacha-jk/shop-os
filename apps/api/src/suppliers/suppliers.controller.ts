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
  CreateSupplierDto,
  ListSuppliersQueryDto,
  RecordSupplierPaymentDto,
  UpdateSupplierDto,
} from './dto/supplier.dto';
import { SuppliersService } from './suppliers.service';

@Controller('suppliers')
@UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard)
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.STAFF)
  list(
    @Query() query: ListSuppliersQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.suppliersService.list(query, user);
  }

  @Post()
  @Roles(UserRole.OWNER)
  create(
    @Body() dto: CreateSupplierDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.suppliersService.create(dto, user);
  }

  @Get(':id/ledger')
  @Roles(UserRole.OWNER, UserRole.STAFF)
  getLedger(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.suppliersService.getLedger(id, user);
  }

  @Post(':id/payments')
  @Roles(UserRole.OWNER)
  recordPayment(
    @Param('id') id: string,
    @Body() dto: RecordSupplierPaymentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.suppliersService.recordPayment(id, dto, user);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateSupplierDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.suppliersService.update(id, dto, user);
  }
}
