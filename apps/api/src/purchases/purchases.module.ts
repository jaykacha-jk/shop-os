import { Module } from '@nestjs/common';
import { SubscriptionModule } from '../subscription/subscription.module';
import { PurchasesController } from './purchases.controller';
import { PurchasesService } from './purchases.service';

@Module({
  imports: [SubscriptionModule],
  controllers: [PurchasesController],
  providers: [PurchasesService],
})
export class PurchasesModule {}