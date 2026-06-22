import { Module } from '@nestjs/common';
import { RazorpayService } from './razorpay.service';
import { SubscriptionController } from './subscription.controller';
import { SubscriptionGuard } from './subscription.guard';
import { SubscriptionService } from './subscription.service';

@Module({
  controllers: [SubscriptionController],
  providers: [SubscriptionService, SubscriptionGuard, RazorpayService],
  exports: [SubscriptionService, SubscriptionGuard],
})
export class SubscriptionModule {}
