'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import type { SupplierLedger } from '@shop-os/shared-types';
import { OwnerShell } from '@/components/owner-shell';
import { WriteGate } from '@/components/subscription-context';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, inputClassName } from '@/components/ui/field';
import { EmptyState, PageHeader, StatCard } from '@/components/ui/page-header';
import {
  DataTable,
  MobileCard,
  TableBody,
  TableHead,
  Th,
  Tr,
} from '@/components/ui/table';
import { StatCardsSkeleton, TableSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { fetchSupplierLedger, recordSupplierPayment } from '@/lib/api-client';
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

export default function SupplierLedgerPage() {
  const router = useRouter();
  const params = useParams();
  const supplierId = params.id as string;
  const { showToast } = useToast();

  const [ledger, setLedger] = useState<SupplierLedger | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [purchaseId, setPurchaseId] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    setLoading(true);
    setError('');
    try {
      setLedger(await fetchSupplierLedger(supplierId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load ledger');
    } finally {
      setLoading(false);
    }
  }, [router, supplierId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handlePayment(e: FormEvent) {
    e.preventDefault();
    const amount = parseFloat(amountRupees);
    if (Number.isNaN(amount) || amount <= 0) {
      setError('Enter a valid amount');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await recordSupplierPayment(supplierId, {
        amountInPaise: Math.round(amount * 100),
        purchaseId: purchaseId || undefined,
        note: note || undefined,
      });
      setAmountRupees('');
      setPurchaseId('');
      setNote('');
      showToast('Payment recorded');
      await load();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to record payment';
      setError(message);
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  }

  const unpaidPurchases =
    ledger?.purchases.filter((p) => p.paidInPaise < p.totalInPaise) ?? [];

  return (
    <OwnerShell>
      <Link href="/suppliers" className="text-link text-sm font-medium">
        ← Back to suppliers
      </Link>

      {loading && (
        <div className="mt-6 space-y-6">
          <StatCardsSkeleton count={3} />
          <TableSkeleton rows={5} />
        </div>
      )}

      {error && !ledger && !loading && (
        <p className="mt-4 text-sm text-[var(--accent-alert)]">{error}</p>
      )}

      {ledger && !loading && (
        <>
          <PageHeader
            title={ledger.supplierName}
            subtitle="Supplier ledger"
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total purchased"
              value={formatRupees(ledger.totalPurchasedInPaise)}
            />
            <StatCard
              label="Total paid"
              value={formatRupees(ledger.totalPaidInPaise)}
            />
            <StatCard
              label="Outstanding"
              value={formatRupees(ledger.outstandingInPaise)}
              highlight={ledger.outstandingInPaise > 0}
            />
          </div>

          {ledger.outstandingInPaise > 0 && (
            <Card className="mt-6 space-y-4">
              <h2 className="text-subheading text-[var(--text-primary)]">
                Record payment
              </h2>
              <form onSubmit={handlePayment} className="space-y-4">
                <Field label="Amount (₹)" required>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    value={amountRupees}
                    onChange={(e) => setAmountRupees(e.target.value)}
                    className={inputClassName('', { mono: true })}
                    required
                  />
                </Field>
                <Field label="Apply to">
                  <select
                    value={purchaseId}
                    onChange={(e) => setPurchaseId(e.target.value)}
                    className={inputClassName()}
                  >
                    <option value="">Overall balance</option>
                    {unpaidPurchases.map((p) => (
                      <option key={p.id} value={p.id}>
                        Purchase {formatDate(p.purchasedAt)} — due{' '}
                        {formatRupees(p.totalInPaise - p.paidInPaise)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Note">
                  <input
                    placeholder="Optional note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className={inputClassName()}
                  />
                </Field>
                {error && (
                  <p className="text-sm text-[var(--accent-alert)]">{error}</p>
                )}
                <WriteGate>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving…' : 'Record payment'}
                  </Button>
                </WriteGate>
              </form>
            </Card>
          )}

          <section className="mt-8">
            <h2 className="text-subheading text-[var(--text-secondary)]">
              Purchases
            </h2>
            {ledger.purchases.length === 0 ? (
              <EmptyState
                title="No purchases yet"
                description="Purchases from this supplier will appear here."
              />
            ) : (
              <>
                <div className="mt-3 hidden md:block">
                  <DataTable>
                    <TableHead>
                      <tr>
                        <Th>Date</Th>
                        <Th>Status</Th>
                        <Th className="text-right">Paid / Total</Th>
                      </tr>
                    </TableHead>
                    <TableBody>
                      {ledger.purchases.map((p) => (
                        <Tr key={p.id}>
                          <td className="px-4 py-3 text-[var(--text-primary)]">
                            {formatDate(p.purchasedAt)}
                          </td>
                          <td className="px-4 py-3 capitalize text-[var(--text-secondary)]">
                            {p.paymentStatus.toLowerCase()}
                          </td>
                          <td className="font-data px-4 py-3 text-right tabular-nums text-[var(--text-primary)]">
                            {formatRupees(p.paidInPaise)} /{' '}
                            {formatRupees(p.totalInPaise)}
                          </td>
                        </Tr>
                      ))}
                    </TableBody>
                  </DataTable>
                </div>
                <ul className="mt-3 space-y-2 md:hidden">
                  {ledger.purchases.map((p) => (
                    <li key={p.id}>
                      <MobileCard className="flex justify-between text-sm">
                        <span>
                          {formatDate(p.purchasedAt)} ·{' '}
                          <span className="capitalize text-[var(--text-secondary)]">
                            {p.paymentStatus.toLowerCase()}
                          </span>
                        </span>
                        <span className="font-data tabular-nums">
                          {formatRupees(p.paidInPaise)} /{' '}
                          {formatRupees(p.totalInPaise)}
                        </span>
                      </MobileCard>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="mt-8">
            <h2 className="text-subheading text-[var(--text-secondary)]">
              Payments
            </h2>
            {ledger.payments.length === 0 ? (
              <EmptyState title="No payments recorded yet" />
            ) : (
              <>
                <div className="mt-3 hidden md:block">
                  <DataTable>
                    <TableHead>
                      <tr>
                        <Th>Date</Th>
                        <Th>Note</Th>
                        <Th className="text-right">Amount</Th>
                      </tr>
                    </TableHead>
                    <TableBody>
                      {ledger.payments.map((p) => (
                        <Tr key={p.id}>
                          <td className="px-4 py-3 text-[var(--text-primary)]">
                            {formatDate(p.paidAt)}
                          </td>
                          <td className="px-4 py-3 text-[var(--text-secondary)]">
                            {p.note ?? '—'}
                          </td>
                          <td className="font-data px-4 py-3 text-right font-medium tabular-nums text-[var(--accent-flow-end)]">
                            −{formatRupees(p.amountInPaise)}
                          </td>
                        </Tr>
                      ))}
                    </TableBody>
                  </DataTable>
                </div>
                <ul className="mt-3 space-y-2 md:hidden">
                  {ledger.payments.map((p) => (
                    <li key={p.id}>
                      <MobileCard className="text-sm">
                        <div className="flex justify-between">
                          <span>{formatDate(p.paidAt)}</span>
                          <span className="font-data font-medium tabular-nums text-[var(--accent-flow-end)]">
                            −{formatRupees(p.amountInPaise)}
                          </span>
                        </div>
                        {p.note && (
                          <p className="mt-1 text-xs text-[var(--text-secondary)]">
                            {p.note}
                          </p>
                        )}
                      </MobileCard>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        </>
      )}
    </OwnerShell>
  );
}
