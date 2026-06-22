import {
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import Razorpay from 'razorpay';

@Injectable()
export class RazorpayService {
  constructor(private readonly config: ConfigService) {}

  isConfigured(): boolean {
    return !!(
      this.config.get('RAZORPAY_KEY_ID') &&
      this.config.get('RAZORPAY_KEY_SECRET')
    );
  }

  getKeyId(): string | null {
    return this.config.get<string>('RAZORPAY_KEY_ID') ?? null;
  }

  async createOrder(
    amountInPaise: number,
    receipt: string,
    notes: Record<string, string>,
  ) {
    const client = this.getClient();
    return client.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt,
      notes,
    });
  }

  verifyPaymentSignature(
    orderId: string,
    paymentId: string,
    signature: string,
  ): boolean {
    const keySecret = this.config.get<string>('RAZORPAY_KEY_SECRET');
    if (!keySecret) {
      return false;
    }

    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    return expected === signature;
  }

  private getClient(): Razorpay {
    const keyId = this.config.get<string>('RAZORPAY_KEY_ID');
    const keySecret = this.config.get<string>('RAZORPAY_KEY_SECRET');

    if (!keyId || !keySecret) {
      throw new ServiceUnavailableException('Razorpay is not configured');
    }

    return new Razorpay({ key_id: keyId, key_secret: keySecret });
  }
}
