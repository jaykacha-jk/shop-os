'use client';

import Link from 'next/link';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  StockAdjustmentReason,
  type OwnerSubscriptionStatus,
  type Product,
} from '@shop-os/shared-types';
import { OwnerShell } from '@/components/owner-shell';
import { PlanUsageSummary } from '@/components/plan-usage-summary';
import { WriteGate } from '@/components/subscription-context';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/ui/badge';
import { ErrorState } from '@/components/ui/error-state';
import { Field, inputClassName } from '@/components/ui/field';
import { EmptyState, PageHeader } from '@/components/ui/page-header';
import { TablePagination } from '@/components/ui/pagination';
import { TableSkeleton } from '@/components/ui/skeleton';
import {
  DataTable,
  TableBody,
  TableHead,
  TableSearchInput,
  TableToolbar,
  Td,
  Th,
} from '@/components/ui/table';
import {
  adjustProductStock,
  fetchOwnerSubscription,
  fetchProducts,
} from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

const ADJUST_REASONS = [
  { value: StockAdjustmentReason.MANUAL_CORRECTION, label: 'Manual correction' },
  { value: StockAdjustmentReason.DAMAGE, label: 'Damage' },
  { value: StockAdjustmentReason.EXPIRY, label: 'Expiry' },
  { value: StockAdjustmentReason.OTHER, label: 'Other' },
];

function formatRupees(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

export default function ProductsPage() {
  const router = useRouter();
  const [products, setProducts] = useState<Product[]>([]);
  const [subscription, setSubscription] =
    useState<OwnerSubscriptionStatus | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [adjustId, setAdjustId] = useState<string | null>(null);
  const [deltaQty, setDeltaQty] = useState('');
  const [reason, setReason] = useState<StockAdjustmentReason>(
    StockAdjustmentReason.MANUAL_CORRECTION,
  );
  const [reasonNote, setReasonNote] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  const load = useCallback(async () => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [data, sub] = await Promise.all([
        fetchProducts(page, search),
        fetchOwnerSubscription(),
      ]);
      setProducts(data.items);
      setTotal(data.total);
      setSubscription(sub);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [page, search, router]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdjustStock(e: FormEvent, productId: string) {
    e.preventDefault();
    if (subscription && !subscription.canWrite) return;

    const parsedDelta = Number(deltaQty);
    if (!parsedDelta || Number.isNaN(parsedDelta)) {
      setError('Enter a non-zero quantity change (+ or -)');
      return;
    }

    setAdjusting(true);
    setError('');
    try {
      await adjustProductStock(productId, {
        deltaQty: parsedDelta,
        reason,
        reasonNote: reasonNote || undefined,
      });
      setAdjustId(null);
      setDeltaQty('');
      setReasonNote('');
      setReason(StockAdjustmentReason.MANUAL_CORRECTION);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Stock adjustment failed');
    } finally {
      setAdjusting(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / 20));
  const canWrite = subscription?.canWrite ?? true;

  return (
    <OwnerShell
      title="Products"
      actions={
        <WriteGate>
          <Link href="/products/new">
            <Button>Add product</Button>
          </Link>
        </WriteGate>
      }
    >
      <PageHeader
        title="Products"
        subtitle={
          total > 0
            ? `${total} items · search by name or SKU`
            : 'Add your first product to start billing'
        }
      />

      {subscription && (
        <div className="mb-4">
          <PlanUsageSummary usage={subscription.usage} compact />
        </div>
      )}

      <TableToolbar>
        <TableSearchInput
          value={search}
          onChange={(v) => {
            setPage(1);
            setSearch(v);
          }}
          placeholder="Search by name or SKU…"
        />
      </TableToolbar>

      {error && !loading && (
        <ErrorState description={error} onRetry={load} />
      )}

      {loading && <TableSkeleton rows={8} />}

      {!loading && !error && products.length === 0 && (
        <EmptyState
          title="No products yet"
          description="Add your first item to start billing and tracking stock."
          action={
            <WriteGate>
              <Link href="/products/new">
                <Button>Add product</Button>
              </Link>
            </WriteGate>
          }
        />
      )}

      {!loading && products.length > 0 && (
        <>
          <div className="hidden md:block">
            <DataTable>
              <TableHead>
                <tr>
                  <Th>Name</Th>
                  <Th>SKU</Th>
                  <Th>Stock</Th>
                  <Th>Price</Th>
                  <Th>GST</Th>
                  <Th>Actions</Th>
                </tr>
              </TableHead>
              <TableBody>
                {products.map((p) => (
                  <ProductTableRow
                    key={p.id}
                    product={p}
                    canWrite={canWrite}
                    adjustId={adjustId}
                    deltaQty={deltaQty}
                    reason={reason}
                    reasonNote={reasonNote}
                    adjusting={adjusting}
                    onStartAdjust={() => {
                      setAdjustId(p.id);
                      setDeltaQty('');
                      setReasonNote('');
                      setReason(StockAdjustmentReason.MANUAL_CORRECTION);
                    }}
                    onCancelAdjust={() => setAdjustId(null)}
                    onDeltaChange={setDeltaQty}
                    onReasonChange={setReason}
                    onReasonNoteChange={setReasonNote}
                    onSubmitAdjust={(e) => handleAdjustStock(e, p.id)}
                  />
                ))}
              </TableBody>
            </DataTable>
          </div>

          <ul className="space-y-2 md:hidden">
            {products.map((p) => (
              <li
                key={p.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3"
              >
                <ProductCardBody product={p} />
                {adjustId === p.id ? (
                  <AdjustStockForm
                    deltaQty={deltaQty}
                    reason={reason}
                    reasonNote={reasonNote}
                    adjusting={adjusting}
                    onDeltaChange={setDeltaQty}
                    onReasonChange={setReason}
                    onReasonNoteChange={setReasonNote}
                    onCancel={() => setAdjustId(null)}
                    onSubmit={(e) => handleAdjustStock(e, p.id)}
                  />
                ) : canWrite ? (
                  <button
                    type="button"
                    onClick={() => {
                      setAdjustId(p.id);
                      setDeltaQty('');
                      setReasonNote('');
                      setReason(StockAdjustmentReason.MANUAL_CORRECTION);
                    }}
                    className="mt-2 text-sm text-[var(--accent-flow-start)]"
                  >
                    Adjust stock
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )}

      <TablePagination
        page={page}
        totalPages={totalPages}
        totalItems={total}
        onPageChange={setPage}
      />
    </OwnerShell>
  );
}

function ProductCardBody({ product: p }: { product: Product }) {
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-medium">{p.name}</p>
          <p className="text-sm text-[var(--text-secondary)]">
            {p.sku ? `SKU: ${p.sku} · ` : ''}
            Stock: {p.stockQty} {p.unit} · GST {p.gstRate}%
          </p>
        </div>
        <div className="text-right text-sm">
          <p className="font-medium tabular-nums">
            {formatRupees(p.sellingPriceInPaise)}
          </p>
        </div>
      </div>
    </>
  );
}

function ProductTableRow({
  product: p,
  canWrite,
  adjustId,
  deltaQty,
  reason,
  reasonNote,
  adjusting,
  onStartAdjust,
  onCancelAdjust,
  onDeltaChange,
  onReasonChange,
  onReasonNoteChange,
  onSubmitAdjust,
}: {
  product: Product;
  canWrite: boolean;
  adjustId: string | null;
  deltaQty: string;
  reason: StockAdjustmentReason;
  reasonNote: string;
  adjusting: boolean;
  onStartAdjust: () => void;
  onCancelAdjust: () => void;
  onDeltaChange: (v: string) => void;
  onReasonChange: (v: StockAdjustmentReason) => void;
  onReasonNoteChange: (v: string) => void;
  onSubmitAdjust: (e: FormEvent) => void;
}) {
  const lowStock =
    p.lowStockThreshold != null && p.stockQty <= p.lowStockThreshold;

  if (adjustId === p.id) {
    return (
      <tr className="border-b border-[var(--border-hairline)] bg-[var(--nav-active-bg)]">
        <td colSpan={6} className="px-4 py-3">
          <AdjustStockForm
            deltaQty={deltaQty}
            reason={reason}
            reasonNote={reasonNote}
            adjusting={adjusting}
            onDeltaChange={onDeltaChange}
            onReasonChange={onReasonChange}
            onReasonNoteChange={onReasonNoteChange}
            onCancel={onCancelAdjust}
            onSubmit={onSubmitAdjust}
          />
        </td>
      </tr>
    );
  }

  return (
    <tr className="hover:bg-[var(--bg-surface-raised)]">
      <Td className="font-medium">{p.name}</Td>
      <Td className="font-data text-xs text-[var(--text-secondary)]">{p.sku ?? '—'}</Td>
      <Td
        className={`tabular-nums ${lowStock ? 'font-medium text-[var(--accent-alert)]' : ''}`}
      >
        <span className="flex items-center gap-2">
          {p.stockQty} {p.unit}
          {lowStock && <StatusBadge label="Low" tone="warning" />}
        </span>
      </Td>
      <Td className="tabular-nums">{formatRupees(p.sellingPriceInPaise)}</Td>
      <Td>{p.gstRate}%</Td>
      <Td>
        {canWrite ? (
          <button
            type="button"
            onClick={onStartAdjust}
            className="text-sm text-[var(--accent-flow-start)] hover:underline"
          >
            Adjust stock
          </button>
        ) : (
          <span className="text-xs text-[var(--text-tertiary)]">Read-only</span>
        )}
      </Td>
    </tr>
  );
}

function AdjustStockForm({
  deltaQty,
  reason,
  reasonNote,
  adjusting,
  onDeltaChange,
  onReasonChange,
  onReasonNoteChange,
  onCancel,
  onSubmit,
}: {
  deltaQty: string;
  reason: StockAdjustmentReason;
  reasonNote: string;
  adjusting: boolean;
  onDeltaChange: (v: string) => void;
  onReasonChange: (v: StockAdjustmentReason) => void;
  onReasonNoteChange: (v: string) => void;
  onCancel: () => void;
  onSubmit: (e: FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-2">
      <p className="text-xs font-medium text-[var(--text-secondary)]">
        Adjust stock (use + or - quantity)
      </p>
      <input
        required
        type="number"
        step="any"
        placeholder="e.g. -2 or +10"
        value={deltaQty}
        onChange={(e) => onDeltaChange(e.target.value)}
        className={inputClassName('max-w-xs')}
      />
      <select
        value={reason}
        onChange={(e) =>
          onReasonChange(e.target.value as StockAdjustmentReason)
        }
        className={inputClassName('max-w-xs')}
      >
        {ADJUST_REASONS.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
      <input
        placeholder="Note (required for damage/expiry/other)"
        value={reasonNote}
        onChange={(e) => onReasonNoteChange(e.target.value)}
        className={inputClassName('max-w-md')}
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={adjusting}>
          {adjusting ? 'Saving…' : 'Save adjustment'}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
