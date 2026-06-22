'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SalesSummary } from '@shop-os/shared-types';
import { OwnerShell } from '@/components/owner-shell';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { ErrorState } from '@/components/ui/error-state';
import { FilterChips } from '@/components/ui/filter-chips';
import { inputClassName } from '@/components/ui/field';
import { EmptyState, PageHeader, StatCard } from '@/components/ui/page-header';
import { StatCardsSkeleton } from '@/components/ui/skeleton';
import {
  DataTable,
  TableBody,
  TableHead,
  Td,
  Th,
} from '@/components/ui/table';
import { fetchDailyReport } from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

type DatePreset = 'today' | 'yesterday' | 'custom';

function formatRupees(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

function formatRupeesDecimal(paise: number) {
  return (paise / 100).toFixed(2);
}

function toDateParam(d: Date) {
  return d.toISOString().slice(0, 10);
}

function presetDate(preset: DatePreset, custom: string): string {
  if (preset === 'custom' && custom) return custom;
  const d = new Date();
  if (preset === 'yesterday') d.setDate(d.getDate() - 1);
  return toDateParam(d);
}

function exportBillsCsv(summary: SalesSummary, dateLabel: string) {
  const header = ['Bill ID', 'Time', 'Payment method', 'Amount (INR)'];
  const rows = summary.bills.map((b) => [
    b.id,
    new Date(b.createdAt).toLocaleString('en-IN'),
    b.paymentMethod,
    formatRupeesDecimal(b.totalInPaise),
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shop-os-sales-${dateLabel}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const router = useRouter();
  const [preset, setPreset] = useState<DatePreset>('today');
  const [customDate, setCustomDate] = useState('');
  const [summary, setSummary] = useState<SalesSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const dateParam = useMemo(
    () => presetDate(preset, customDate),
    [preset, customDate],
  );

  const load = useCallback(async () => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await fetchDailyReport(dateParam);
      setSummary(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  }, [router, dateParam]);

  useEffect(() => {
    load();
  }, [load]);

  const dateLabel =
    preset === 'today'
      ? 'Today'
      : preset === 'yesterday'
        ? 'Yesterday'
        : customDate || dateParam;

  return (
    <OwnerShell title="Reports">
      <PageHeader
        title="Sales report"
        subtitle={
          summary
            ? `${summary.totalBills} bills · ${summary.totalSalesInPaise > 0 ? `₹${(summary.totalSalesInPaise / 100).toFixed(2)} total` : 'no sales'} for ${dateLabel.toLowerCase()}`
            : `Daily breakdown for ${dateLabel.toLowerCase()}`
        }
        actions={
          summary && summary.bills.length > 0 ? (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => exportBillsCsv(summary, dateParam)}
            >
              Export CSV
            </Button>
          ) : undefined
        }
      />

      <div className="mb-6 flex flex-wrap items-end gap-3">
        <FilterChips
          options={[
            { value: 'today' as const, label: 'Today' },
            { value: 'yesterday' as const, label: 'Yesterday' },
            { value: 'custom' as const, label: 'Custom' },
          ]}
          value={preset}
          onChange={setPreset}
        />
        {preset === 'custom' && (
          <input
            type="date"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
            className={inputClassName('w-auto')}
          />
        )}
      </div>

      {loading && <StatCardsSkeleton count={4} />}
      {error && !loading && (
        <ErrorState description={error} onRetry={load} />
      )}

      {summary && !loading && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total bills" value={String(summary.totalBills)} />
            <StatCard
              label="Total sales"
              value={formatRupees(summary.totalSalesInPaise)}
            />
            <StatCard label="Cash" value={formatRupees(summary.cashInPaise)} />
            <StatCard
              label="Digital"
              value={formatRupees(summary.digitalInPaise)}
            />
          </div>

          {summary.bills.length === 0 ? (
            <div className="mt-8">
              <EmptyState
                title="No sales in this period"
                description="Bills recorded on the selected day will appear here."
              />
            </div>
          ) : (
            <>
              <div className="mt-8 hidden md:block">
                <DataTable>
                  <TableHead>
                    <tr>
                      <Th>Time</Th>
                      <Th>Payment</Th>
                      <Th className="text-right">Amount</Th>
                    </tr>
                  </TableHead>
                  <TableBody>
                    {summary.bills.map((b) => (
                      <tr key={b.id} className="hover:bg-[var(--bg-surface-raised)]">
                        <Td className="text-[var(--text-secondary)]">
                          {new Date(b.createdAt).toLocaleString('en-IN')}
                        </Td>
                        <Td className="capitalize">{b.paymentMethod}</Td>
                        <Td className="text-right font-medium tabular-nums">
                          {formatRupees(b.totalInPaise)}
                        </Td>
                      </tr>
                    ))}
                  </TableBody>
                </DataTable>
              </div>

              <ul className="mt-8 space-y-2 md:hidden">
                {summary.bills.map((b) => (
                  <li
                    key={b.id}
                    className="flex justify-between rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm"
                  >
                    <div>
                      <p className="capitalize font-medium">
                        {b.paymentMethod}
                      </p>
                      <p className="text-xs text-[var(--text-secondary)]">
                        {new Date(b.createdAt).toLocaleString('en-IN')}
                      </p>
                    </div>
                    <span className="font-medium tabular-nums">
                      {formatRupees(b.totalInPaise)}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </OwnerShell>
  );
}
