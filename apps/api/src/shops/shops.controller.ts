import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { UserRole } from '@shop-os/shared-types';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AuthenticatedUser } from '../common/types/authenticated-user.type';
import { SubscriptionGuard } from '../subscription/subscription.guard';
import { UpdateShopDto } from './dto/shop.dto';
import { ShopsService } from './shops.service';

@Controller('shops')
@UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard)
export class ShopsController {
  constructor(private readonly shopsService: ShopsService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.STAFF)
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.shopsService.list(user);
  }

  @Get(':id')
  @Roles(UserRole.OWNER, UserRole.STAFF)
  findOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    return this.shopsService.findOne(id, user);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateShopDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.shopsService.update(id, dto, user);
  }
}
