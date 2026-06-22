'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import type { GstSlabOption } from '@shop-os/shared-types';
import { OwnerShell } from '@/components/owner-shell';
import { useSubscription } from '@/components/subscription-context';
import { Button } from '@/components/ui/button';
import { Card, Section } from '@/components/ui/card';
import { Field, inputClassName } from '@/components/ui/field';
import { EmptyState, PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';
import { createProduct, fetchGstSlabs } from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

export default function NewProductPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { canWrite, loading: subLoading } = useSubscription();
  const [slabs, setSlabs] = useState<GstSlabOption[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [category, setCategory] = useState('');
  const [unit, setUnit] = useState('piece');
  const [costRupees, setCostRupees] = useState('');
  const [sellingRupees, setSellingRupees] = useState('');
  const [gstSlabId, setGstSlabId] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [lowStockThreshold, setLowStockThreshold] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    fetchGstSlabs()
      .then((data) => {
        setSlabs(data);
        if (data[0]) setGstSlabId(data[0].id);
      })
      .catch(() => setError('Failed to load GST slabs'));
  }, [router]);

  function rupeesToPaise(value: string) {
    const num = parseFloat(value);
    if (Number.isNaN(num) || num < 0) return null;
    return Math.round(num * 100);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canWrite) return;
    setError('');

    const costPriceInPaise = rupeesToPaise(costRupees);
    const sellingPriceInPaise = rupeesToPaise(sellingRupees);
    const stock = parseFloat(stockQty);

    if (costPriceInPaise === null || sellingPriceInPaise === null) {
      setError('Enter valid prices');
      return;
    }
    if (Number.isNaN(stock) || stock < 0) {
      setError('Enter valid stock quantity');
      return;
    }
    if (!gstSlabId) {
      setError('Select a GST slab');
      return;
    }

    setLoading(true);
    try {
      await createProduct({
        name,
        sku: sku || undefined,
        category: category || undefined,
        unit,
        costPriceInPaise,
        sellingPriceInPaise,
        gstSlabId,
        stockQty: stock,
        lowStockThreshold: lowStockThreshold
          ? parseFloat(lowStockThreshold)
          : undefined,
      });
      showToast('Product saved');
      router.push('/products');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product');
    } finally {
      setLoading(false);
    }
  }

  if (subLoading) {
    return (
      <OwnerShell title="Add product">
        <p className="text-sm text-[var(--text-secondary)]">Loading…</p>
      </OwnerShell>
    );
  }

  if (!canWrite) {
    return (
      <OwnerShell title="Add product">
        <EmptyState
          title="Read-only mode"
          description="Renew your subscription in Settings to add products."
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
      title="Add product"
      actions={
        <Link href="/products">
          <Button variant="secondary">Cancel</Button>
        </Link>
      }
    >
      <PageHeader title="Add product" subtitle="Add to your shop catalog" />
      <div className="max-w-lg">
        <form onSubmit={handleSubmit} className="space-y-8">
          <Section title="Basic info" description="Name and identification">
            <Card className="space-y-4">
              <Field label="Name" required>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClassName()}
                  required
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="SKU">
                  <input
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    className={inputClassName()}
                    placeholder="Optional"
                  />
                </Field>
                <Field label="Category">
                  <input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={inputClassName()}
                    placeholder="Optional"
                  />
                </Field>
              </div>
              <Field label="Unit" required hint="e.g. piece, kg, packet">
                <input
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className={inputClassName()}
                  required
                />
              </Field>
            </Card>
          </Section>

          <Section title="Pricing" description="Cost, selling price, and tax">
            <Card className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Cost price (₹)" required>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={costRupees}
                    onChange={(e) => setCostRupees(e.target.value)}
                    className={inputClassName()}
                    required
                  />
                </Field>
                <Field label="Selling price (₹)" required>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={sellingRupees}
                    onChange={(e) => setSellingRupees(e.target.value)}
                    className={inputClassName()}
                    required
                  />
                </Field>
              </div>
              <Field label="GST slab" required>
                <select
                  value={gstSlabId}
                  onChange={(e) => setGstSlabId(e.target.value)}
                  className={inputClassName()}
                  required
                >
                  {slabs.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </Field>
            </Card>
          </Section>

          <Section title="Inventory" description="Current stock and alerts">
            <Card className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Stock qty" required>
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className={inputClassName()}
                    required
                  />
                </Field>
                <Field label="Low stock alert at" hint="Optional">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={lowStockThreshold}
                    onChange={(e) => setLowStockThreshold(e.target.value)}
                    className={inputClassName()}
                  />
                </Field>
              </div>
            </Card>
          </Section>

          {error && <p className="text-sm text-[var(--accent-alert)]">{error}</p>}

          <Button type="submit" disabled={loading} className="w-full sm:w-auto">
            {loading ? 'Saving…' : 'Save product'}
          </Button>
        </form>
      </div>
    </OwnerShell>
  );
}
