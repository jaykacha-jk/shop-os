import { BadRequestException } from '@nestjs/common';
import { PurchasePaymentStatus } from '@shop-os/shared-types';
import {
  derivePurchasePaymentStatus,
  getSupplierOutstanding,
} from './supplier-ledger.util';

describe('supplier-ledger.util', () => {
  describe('derivePurchasePaymentStatus', () => {
    it('returns PAID when fully paid', () => {
      expect(derivePurchasePaymentStatus(1000, 1000)).toBe(
        PurchasePaymentStatus.PAID,
      );
    });

    it('returns PARTIAL when partially paid', () => {
      expect(derivePurchasePaymentStatus(1000, 400)).toBe(
        PurchasePaymentStatus.PARTIAL,
      );
    });

    it('returns UNPAID when nothing paid', () => {
      expect(derivePurchasePaymentStatus(1000, 0)).toBe(
        PurchasePaymentStatus.UNPAID,
      );
    });
  });

  describe('getSupplierOutstanding', () => {
    it('computes purchased minus paid', async () => {
      const prisma = {
        purchase: {
          aggregate: jest.fn().mockResolvedValue({
            _sum: { totalInPaise: 5000 },
          }),
        },
        supplierPayment: {
          aggregate: jest.fn().mockResolvedValue({
            _sum: { amountInPaise: 2000 },
          }),
        },
      };

      const outstanding = await getSupplierOutstanding(
        prisma as never,
        'sup-1',
        'tenant-1',
      );

      expect(outstanding).toBe(3000);
    });
  });
});
