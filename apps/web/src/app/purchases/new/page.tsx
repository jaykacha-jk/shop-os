'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import {
  PurchasePaymentStatus,
  type Product,
  type Supplier,
} from '@shop-os/shared-types';
import { OwnerShell } from '@/components/owner-shell';
import { WriteGate } from '@/components/subscription-context';
import { Button } from '@/components/ui/button';
import { Field, inputClassName } from '@/components/ui/field';
import { EmptyState, PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';
import { useSubscription } from '@/components/subscription-context';
import {
  createPurchase,
  fetchProducts,
  fetchSuppliers,
} from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

type LineDraft = {
  key: string;
  productId: string;
  quantity: string;
  costRupees: string;
};

function rupeesToPaise(value: string) {
  const num = parseFloat(value);
  if (Number.isNaN(num) || num < 0) return null;
  return Math.round(num * 100);
}

export default function NewPurchasePage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { canWrite, loading: subLoading } = useSubscription();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [supplierId, setSupplierId] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<PurchasePaymentStatus>(
    PurchasePaymentStatus.UNPAID,
  );
  const [lines, setLines] = useState<LineDraft[]>([
    { key: '1', productId: '', quantity: '', costRupees: '' },
  ]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }

    Promise.all([fetchSuppliers(1, ''), fetchProducts(1, '')])
      .then(([supplierData, productData]) => {
        setSuppliers(supplierData.items);
        setProducts(productData.items);
        if (supplierData.items[0]) {
          setSupplierId(supplierData.items[0].id);
        }
        if (productData.items[0]) {
          setLines([
            {
              key: '1',
              productId: productData.items[0].id,
              quantity: '1',
              costRupees: productData.items[0].costPriceInPaise
                ? (productData.items[0].costPriceInPaise / 100).toFixed(2)
                : '',
            },
          ]);
        }
      })
      .catch(() => setError('Failed to load suppliers or products'));
  }, [router]);

  function addLine() {
    const product = products[0];
    setLines((prev) => [
      ...prev,
      {
        key: String(Date.now()),
        productId: product?.id ?? '',
        quantity: '1',
        costRupees: product?.costPriceInPaise
          ? (product.costPriceInPaise / 100).toFixed(2)
          : '',
      },
    ]);
  }

  function removeLine(key: string) {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((l) => l.key !== key)));
  }

  function updateLine(key: string, patch: Partial<LineDraft>) {
    setLines((prev) =>
      prev.map((line) => {
        if (line.key !== key) return line;
        const updated = { ...line, ...patch };
        if (patch.productId) {
          const product = products.find((p) => p.id === patch.productId);
          if (product?.costPriceInPaise != null && !line.costRupees) {
            updated.costRupees = (product.costPriceInPaise / 100).toFixed(2);
          }
        }
        return updated;
      }),
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canWrite) return;
    setError('');

    if (!supplierId) {
      setError('Select a supplier');
      return;
    }

    const lineItems = [];
    for (const line of lines) {
      const quantity = parseFloat(line.quantity);
      const costPriceInPaise = rupeesToPaise(line.costRupees);
      if (!line.productId || Number.isNaN(quantity) || quantity <= 0) {
        setError('Enter valid product and quantity for each line');
        return;
      }
      if (costPriceInPaise === null) {
        setError('Enter valid cost price for each line');
        return;
      }
      lineItems.push({
        productId: line.productId,
        quantity,
        costPriceInPaise,
      });
    }

    setLoading(true);
    try {
      await createPurchase({
        supplierId,
        paymentStatus,
        lineItems,
      });
      showToast('Purchase saved');
      router.push('/purchases');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save purchase');
    } finally {
      setLoading(false);
    }
  }

  if (subLoading) {
    return (
      <OwnerShell title="New purchase">
        <p className="text-sm text-[var(--text-secondary)]">Loading…</p>
      </OwnerShell>
    );
  }

  if (!canWrite) {
    return (
      <OwnerShell title="New purchase">
        <EmptyState
          title="Read-only mode"
          description="Renew your subscription in Settings to record purchases."
          action={
            <Link href="/settings">
              <Button>Go to Settings</Button>
            </Link>
          }
        />
      </OwnerShell>
    );
  }

  return (
    <OwnerShell
      title="New purchase"
      actions={
        <Link
          href="/purchases"
          className="inline-flex h-9 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-surface-raised)]"
        >
          Cancel
        </Link>
      }
    >
      <PageHeader
        title="New purchase"
        subtitle="Record stock received from a supplier"
      />
      <div className="mx-auto max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <Field label="Supplier" required>
            <select
              value={supplierId}
              onChange={(e) => setSupplierId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm"
              required
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Payment status">
            <select
              value={paymentStatus}
              onChange={(e) =>
                setPaymentStatus(e.target.value as PurchasePaymentStatus)
              }
              className="mt-1 w-full rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm"
            >
              <option value={PurchasePaymentStatus.UNPAID}>Unpaid</option>
              <option value={PurchasePaymentStatus.PARTIAL}>Partial</option>
              <option value={PurchasePaymentStatus.PAID}>Paid</option>
            </select>
          </Field>

          <div>
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-[var(--text-secondary)]">Line items</p>
              <button
                type="button"
                onClick={addLine}
                className="text-sm text-[var(--accent-flow-start)]"
              >
                + Add line
              </button>
            </div>

            <div className="mt-2 space-y-3">
              {lines.map((line) => (
                <div
                  key={line.key}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3"
                >
                  <select
                    value={line.productId}
                    onChange={(e) =>
                      updateLine(line.key, { productId: e.target.value })
                    }
                    className="w-full rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm"
                    required
                  >
                    <option value="">Select product</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>

                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="any"
                      min="0.001"
                      placeholder="Qty"
                      value={line.quantity}
                      onChange={(e) =>
                        updateLine(line.key, { quantity: e.target.value })
                      }
                      className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm"
                      required
                    />
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="Cost (₹)"
                      value={line.costRupees}
                      onChange={(e) =>
                        updateLine(line.key, { costRupees: e.target.value })
                      }
                      className="rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm"
                      required
                    />
                  </div>

                  {lines.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeLine(line.key)}
                      className="mt-2 text-xs text-[var(--accent-alert)]"
                    >
                      Remove line
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <p className="text-sm text-[var(--text-secondary)]">
            Stock updates when you mark the purchase as received on the list page.
          </p>

          {error && <p className="text-sm text-[var(--accent-alert)]">{error}</p>}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? 'Saving…' : 'Save purchase'}
          </Button>
        </form>
      </div>
    </OwnerShell>
  );
}
