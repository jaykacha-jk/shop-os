'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import type { OwnerDashboard } from '@shop-os/shared-types';
import { Button } from '@/components/ui/button';
import { WriteGate } from '@/components/subscription-context';
import {
  fetchProducts,
  fetchShops,
  fetchStaff,
  fetchSuppliers,
} from '@/lib/api-client';

const DISMISS_KEY = 'shop-os-setup-dismissed';

type ChecklistItem = {
  id: string;
  label: string;
  done: boolean;
  href: string;
  cta: string;
};

export function SetupChecklist({ dashboard }: { dashboard: OwnerDashboard }) {
  const [dismissed, setDismissed] = useState(false);
  const [productTotal, setProductTotal] = useState(0);
  const [supplierTotal, setSupplierTotal] = useState(0);
  const [staffCount, setStaffCount] = useState(0);
  const [shopComplete, setShopComplete] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setDismissed(localStorage.getItem(DISMISS_KEY) === '1');
  }, []);

  useEffect(() => {
    Promise.all([
      fetchProducts(1, ''),
      fetchSuppliers(1, ''),
      fetchStaff(),
      fetchShops(),
    ])
      .then(([products, suppliers, staff, shops]) => {
        setProductTotal(products.total);
        setSupplierTotal(suppliers.total);
        setStaffCount(staff.length);
        const shop = shops[0];
        setShopComplete(
          Boolean(
            shop?.address?.trim() ||
              shop?.gstin?.trim() ||
              (shop?.name && shop.name !== 'My Shop'),
          ),
        );
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const items: ChecklistItem[] = useMemo(
    () => [
      {
        id: 'account',
        label: 'Create account',
        done: true,
        href: '/settings',
        cta: 'View profile',
      },
      {
        id: 'shop',
        label: 'Complete shop profile',
        done: shopComplete,
        href: '/settings',
        cta: 'Edit shop',
      },
      {
        id: 'products',
        label: 'Add products to catalog',
        done: productTotal >= 1,
        href: '/products/new',
        cta: 'Add product',
      },
      {
        id: 'supplier',
        label: 'Add a supplier',
        done: supplierTotal >= 1,
        href: '/suppliers/new',
        cta: 'Add supplier',
      },
      {
        id: 'bill',
        label: 'Record a test sale (mobile POS)',
        done: dashboard.todaySales.totalBills >= 1,
        href: '/products',
        cta: 'View products',
      },
      {
        id: 'staff',
        label: 'Invite a cashier (optional)',
        done: staffCount >= 1,
        href: '/staff',
        cta: 'Invite staff',
      },
    ],
    [
      shopComplete,
      productTotal,
      supplierTotal,
      dashboard.todaySales.totalBills,
      staffCount,
    ],
  );

  const completed = items.filter((i) => i.done).length;
  const allDone = completed === items.length;

  if (dismissed || !loaded || allDone) return null;

  function dismiss() {
    localStorage.setItem(DISMISS_KEY, '1');
    setDismissed(true);
  }

  return (
    <section className="surface-info mb-8 rounded-[var(--radius-card)] p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Getting started
          </h2>
          <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
            {completed} of {items.length} complete — finish setup to start
            billing smoothly
          </p>
        </div>
        <button
          type="button"
          onClick={dismiss}
          className="text-link text-xs"
        >
          Dismiss
        </button>
      </div>

      <ul className="mt-4 space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-3 py-2 text-sm"
          >
            <span className="flex items-center gap-2">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${
                  item.done ? 'badge-success' : 'badge-neutral'
                }`}
                aria-hidden
              >
                {item.done ? '✓' : '○'}
              </span>
              <span
                className={
                  item.done
                    ? 'text-[var(--text-tertiary)] line-through'
                    : 'text-[var(--text-primary)]'
                }
              >
                {item.label}
              </span>
            </span>
            {!item.done && item.id !== 'bill' && (
              <WriteGate
                fallback={
                  <span className="text-xs text-[var(--accent-alert)]">
                    Renew to unlock
                  </span>
                }
              >
                <Link href={item.href}>
                  <Button size="sm" variant="secondary">
                    {item.cta}
                  </Button>
                </Link>
              </WriteGate>
            )}
            {!item.done && item.id === 'bill' && (
              <span className="text-xs text-[var(--text-secondary)]">
                Use Flutter app → Billing
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
