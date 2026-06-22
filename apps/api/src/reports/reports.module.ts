import { Module } from '@nestjs/common';
import { ProductsModule } from '../products/products.module';
import { SalesModule } from '../sales/sales.module';
import { SubscriptionModule } from '../subscription/subscription.module';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';

@Module({
  imports: [SalesModule, ProductsModule, SubscriptionModule],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
