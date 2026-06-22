import { Module } from '@nestjs/common';
import { SubscriptionModule } from '../subscription/subscription.module';
import { ShopsController } from './shops.controller';
import { ShopsService } from './shops.service';

@Module({
  imports: [SubscriptionModule],
  controllers: [ShopsController],
  providers: [ShopsService],
})
export class ShopsModule {}
