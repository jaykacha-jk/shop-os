import { PurchasePaymentStatus } from '@shop-os/shared-types';
import { PrismaService } from '../prisma/prisma.service';

export async function sumPaymentsForPurchase(
  prisma: PrismaService,
  purchaseId: string,
  tenantId: string,
): Promise<number> {
  const result = await prisma.supplierPayment.aggregate({
    where: { purchaseId, tenantId },
    _sum: { amountInPaise: true },
  });
  return result._sum.amountInPaise ?? 0;
}

export function derivePurchasePaymentStatus(
  totalInPaise: number,
  paidInPaise: number,
): PurchasePaymentStatus {
  if (paidInPaise <= 0) return PurchasePaymentStatus.UNPAID;
  if (paidInPaise >= totalInPaise) return PurchasePaymentStatus.PAID;
  return PurchasePaymentStatus.PARTIAL;
}

export async function syncPurchasePaymentStatus(
  prisma: PrismaService,
  purchaseId: string,
  tenantId: string,
): Promise<void> {
  const purchase = await prisma.purchase.findFirst({
    where: { id: purchaseId, tenantId },
  });
  if (!purchase) return;

  const paidInPaise = await sumPaymentsForPurchase(prisma, purchaseId, tenantId);
  const paymentStatus = derivePurchasePaymentStatus(
    purchase.totalInPaise,
    paidInPaise,
  );

  await prisma.purchase.update({
    where: { id: purchaseId },
    data: { paymentStatus },
  });
}

export async function getSupplierOutstanding(
  prisma: PrismaService,
  supplierId: string,
  tenantId: string,
): Promise<number> {
  const [purchased, paid] = await Promise.all([
    prisma.purchase.aggregate({
      where: { supplierId, tenantId },
      _sum: { totalInPaise: true },
    }),
    prisma.supplierPayment.aggregate({
      where: { supplierId, tenantId },
      _sum: { amountInPaise: true },
    }),
  ]);

  return (
    (purchased._sum.totalInPaise ?? 0) - (paid._sum.amountInPaise ?? 0)
  );
}
