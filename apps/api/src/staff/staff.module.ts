import { Module } from '@nestjs/common';
import { SubscriptionModule } from '../subscription/subscription.module';
import { StaffController } from './staff.controller';
import { StaffService } from './staff.service';

@Module({
  imports: [SubscriptionModule],
  controllers: [StaffController],
  providers: [StaffService],
})
export class StaffModule {}
