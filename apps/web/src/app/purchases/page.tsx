'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  PurchasePaymentStatus,
  type Purchase,
} from '@shop-os/shared-types';
import { OwnerShell } from '@/components/owner-shell';
import { useSubscription, WriteGate } from '@/components/subscription-context';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { ErrorState } from '@/components/ui/error-state';
import { EmptyState, PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import {
  DataTable,
  TableBody,
  TableHead,
  Td,
  Th,
} from '@/components/ui/table';
import { useToast } from '@/components/ui/toast';
import {
  fetchPurchases,
  receivePurchase,
  updatePurchasePaymentStatus,
} from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

function formatRupees(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function PurchasesPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { canWrite } = useSubscription();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await fetchPurchases();
      setPurchases(data.items);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleReceive(id: string) {
    if (!canWrite) return;
    setActionId(id);
    setError('');
    try {
      await receivePurchase(id);
      showToast('Purchase marked as received');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to receive');
    } finally {
      setActionId(null);
    }
  }

  async function handlePaymentChange(
    id: string,
    paymentStatus: PurchasePaymentStatus,
  ) {
    if (!canWrite) return;
    setActionId(id);
    setError('');
    try {
      await updatePurchasePaymentStatus(id, paymentStatus);
      showToast('Payment status updated');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update payment');
    } finally {
      setActionId(null);
    }
  }

  return (
    <OwnerShell
      title="Purchases"
      actions={
        <WriteGate>
          <Link href="/purchases/new">
            <Button>New purchase</Button>
          </Link>
        </WriteGate>
      }
    >
      <PageHeader title="Purchases" subtitle={`${total} stock-in entries`} />

      {loading && <TableSkeleton rows={5} />}
      {error && !loading && (
        <ErrorState description={error} onRetry={load} />
      )}

      {!loading && !error && purchases.length === 0 && (
        <EmptyState
          title="No purchases yet"
          description="Record stock received from suppliers to keep inventory accurate."
          action={
            <WriteGate>
              <Link href="/purchases/new">
                <Button>Record stock-in</Button>
              </Link>
            </WriteGate>
          }
        />
      )}

      {!loading && purchases.length > 0 && (
        <>
          <div className="hidden md:block">
            <DataTable>
              <TableHead>
                <tr>
                  <Th>Date</Th>
                  <Th>Supplier</Th>
                  <Th>Items</Th>
                  <Th>Total</Th>
                  <Th>Received</Th>
                  <Th>Payment</Th>
                  <Th>Actions</Th>
                </tr>
              </TableHead>
              <TableBody>
                {purchases.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--bg-surface-raised)]">
                    <Td className="whitespace-nowrap text-[var(--text-secondary)]">
                      {formatDate(p.purchasedAt)}
                    </Td>
                    <Td className="font-medium">{p.supplierName}</Td>
                    <Td className="tabular-nums">{p.lineItems.length}</Td>
                    <Td className="tabular-nums">
                      {formatRupees(p.totalInPaise)}
                    </Td>
                    <Td>
                      <StatusBadge
                        label={p.isReceived ? 'Received' : 'Pending'}
                        tone={p.isReceived ? 'success' : 'warning'}
                      />
                    </Td>
                    <Td className="capitalize">
                      {p.paymentStatus.toLowerCase()}
                    </Td>
                    <Td>
                      <div className="flex flex-col gap-2">
                        {!p.isReceived && (
                          <Button
                            variant="success"
                            size="sm"
                            disabled={!canWrite || actionId === p.id}
                            onClick={() => handleReceive(p.id)}
                          >
                            {actionId === p.id ? '…' : 'Receive'}
                          </Button>
                        )}
                        <select
                          disabled={!canWrite || actionId === p.id}
                          value={p.paymentStatus}
                          onChange={(e) =>
                            handlePaymentChange(
                              p.id,
                              e.target.value as PurchasePaymentStatus,
                            )
                          }
                          className="rounded-lg border border-[var(--border-hairline)] px-2 py-1 text-xs disabled:opacity-50"
                          aria-label="Payment status"
                        >
                          <option value={PurchasePaymentStatus.UNPAID}>
                            Unpaid
                          </option>
                          <option value={PurchasePaymentStatus.PARTIAL}>
                            Partial
                          </option>
                          <option value={PurchasePaymentStatus.PAID}>
                            Paid
                          </option>
                        </select>
                      </div>
                    </Td>
                  </tr>
                ))}
              </TableBody>
            </DataTable>
          </div>

          <ul className="space-y-3 md:hidden">
            {purchases.map((p) => (
              <li
                key={p.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{p.supplierName}</p>
                    <p className="text-sm text-[var(--text-secondary)]">
                      {formatDate(p.purchasedAt)} · {p.lineItems.length} item
                      {p.lineItems.length !== 1 ? 's' : ''} ·{' '}
                      {formatRupees(p.totalInPaise)}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <StatusBadge
                        label={p.isReceived ? 'Received' : 'Pending receipt'}
                        tone={p.isReceived ? 'success' : 'warning'}
                      />
                      <StatusBadge
                        label={p.paymentStatus.toLowerCase()}
                        tone={
                          p.paymentStatus === PurchasePaymentStatus.PAID
                            ? 'success'
                            : p.paymentStatus === PurchasePaymentStatus.PARTIAL
                              ? 'warning'
                              : 'neutral'
                        }
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 sm:items-end">
                    {!p.isReceived && (
                      <Button
                        variant="success"
                        size="sm"
                        disabled={!canWrite || actionId === p.id}
                        onClick={() => handleReceive(p.id)}
                      >
                        {actionId === p.id ? 'Updating…' : 'Mark received'}
                      </Button>
                    )}
                    <select
                      disabled={!canWrite || actionId === p.id}
                      value={p.paymentStatus}
                      onChange={(e) =>
                        handlePaymentChange(
                          p.id,
                          e.target.value as PurchasePaymentStatus,
                        )
                      }
                      className="rounded-lg border border-[var(--border-hairline)] px-2 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label="Payment status"
                    >
                      <option value={PurchasePaymentStatus.UNPAID}>Unpaid</option>
                      <option value={PurchasePaymentStatus.PARTIAL}>
                        Partial
                      </option>
                      <option value={PurchasePaymentStatus.PAID}>Paid</option>
                    </select>
                  </div>
                </div>

                <ul className="mt-3 border-t border-[var(--border-hairline)] pt-2 text-sm text-[var(--text-secondary)]">
                  {p.lineItems.map((line) => (
                    <li key={line.id} className="flex justify-between py-0.5">
                      <span>
                        {line.productName} × {line.quantity}
                      </span>
                      <span>{formatRupees(line.lineTotalInPaise)}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </>
      )}

      {!canWrite && !loading && (
        <p className="mt-4 text-sm text-[var(--accent-alert)]">
          Read-only mode — renew in Settings to update purchases.
        </p>
      )}
    </OwnerShell>
  );
}
