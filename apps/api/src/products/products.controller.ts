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
  CreateProductDto,
  AdjustStockDto,
  ListProductsQueryDto,
  SyncProductsQueryDto,
  UpdateProductDto,
} from './dto/product.dto';
import { ProductsService } from './products.service';

@Controller('products')
@UseGuards(JwtAuthGuard, RolesGuard, SubscriptionGuard)
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @Roles(UserRole.OWNER, UserRole.STAFF)
  list(
    @Query() query: ListProductsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.list(query, user);
  }

  @Get('sync')
  @Roles(UserRole.OWNER, UserRole.STAFF)
  syncForPos(
    @Query() query: SyncProductsQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.syncForPos(query.since, user);
  }

  @Get('gst-slabs')
  @Roles(UserRole.OWNER)
  listGstSlabs() {
    return this.productsService.listGstSlabs();
  }

  @Get('low-stock')
  @Roles(UserRole.OWNER, UserRole.STAFF)
  listLowStock(@CurrentUser() user: AuthenticatedUser) {
    return this.productsService.listLowStock(user);
  }

  @Post()
  @Roles(UserRole.OWNER)
  create(
    @Body() dto: CreateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.create(dto, user);
  }

  @Patch(':id')
  @Roles(UserRole.OWNER)
  update(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.update(id, dto, user);
  }

  @Post(':id/adjust-stock')
  @Roles(UserRole.OWNER)
  adjustStock(
    @Param('id') id: string,
    @Body() dto: AdjustStockDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.productsService.adjustStock(id, dto, user);
  }
}
