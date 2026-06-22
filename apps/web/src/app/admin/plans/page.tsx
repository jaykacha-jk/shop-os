'use client';

import { useEffect, useState } from 'react';
import type { SubscriptionPlan } from '@shop-os/shared-types';
import { AdminShell } from '@/components/admin-shell';
import { EmptyState, PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { fetchAdminPlans } from '@/lib/api-client';

function formatRupees(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

export default function AdminPlansPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAdminPlans()
      .then(setPlans)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load plans'),
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell title="Plans">
      <PageHeader
        title="Subscription plans"
        subtitle="Pricing tiers and feature limits"
      />

      {loading && <TableSkeleton rows={4} />}
      {error && <p className="text-sm text-[var(--accent-alert)]">{error}</p>}

      {!loading && !error && plans.length === 0 && (
        <EmptyState title="No plans configured" />
      )}

      {!loading && plans.length > 0 && (
        <>
          <div className="hidden overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface-raised)] text-left">
                <tr>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Plan</th>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Price</th>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Shops</th>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Staff/shop</th>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Products</th>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Status</th>
                </tr>
              </thead>
              <tbody>
                {plans.map((plan) => (
                  <tr
                    key={plan.id}
                    className="border-b border-[var(--border-hairline)] hover:bg-[var(--bg-surface-raised)]"
                  >
                    <td className="px-4 py-3 font-medium">{plan.name}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatRupees(plan.priceInPaise)} / {plan.billingCycle}
                    </td>
                    <td className="px-4 py-3 tabular-nums">{plan.maxShops}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {plan.maxStaffPerShop}
                    </td>
                    <td className="px-4 py-3">
                      {plan.maxProducts ?? 'Unlimited'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          plan.isActive
                            ? 'badge-success'
                            : 'badge-neutral'
                        }`}
                      >
                        {plan.isActive ? 'Active' : 'Retired'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-3 md:hidden">
            {plans.map((plan) => (
              <li
                key={plan.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{plan.name}</p>
                    <p className="text-sm text-[var(--text-secondary)]">
                      {formatRupees(plan.priceInPaise)} / {plan.billingCycle}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      plan.isActive ? 'badge-success' : 'badge-neutral'
                    }`}
                  >
                    {plan.isActive ? 'Active' : 'Retired'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminShell>
  );
}
