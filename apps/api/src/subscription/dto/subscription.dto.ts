import { IsNotEmpty, IsString } from 'class-validator';

export class RenewSubscriptionDto {
  @IsString()
  @IsNotEmpty()
  planId: string;
}

export class CheckoutSubscriptionDto {
  @IsString()
  @IsNotEmpty()
  planId: string;
}

export class VerifySubscriptionPaymentDto {
  @IsString()
  @IsNotEmpty()
  planId: string;

  @IsString()
  @IsNotEmpty()
  razorpayOrderId: string;

  @IsString()
  @IsNotEmpty()
  razorpayPaymentId: string;

  @IsString()
  @IsNotEmpty()
  razorpaySignature: string;
}
