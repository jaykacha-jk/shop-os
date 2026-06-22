'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { SubscriptionStatus } from '@shop-os/shared-types';
import { AdminShell } from '@/components/admin-shell';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
import { FilterChips } from '@/components/ui/filter-chips';
import { EmptyState, PageHeader } from '@/components/ui/page-header';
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
import { useToast } from '@/components/ui/toast';
import {
  fetchAdminTenants,
  updateTenantSubscription,
} from '@/lib/api-client';

type StatusFilter = 'all' | SubscriptionStatus;

const STATUS_CHIPS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: SubscriptionStatus.ACTIVE, label: 'Active' },
  { value: SubscriptionStatus.TRIAL, label: 'Trial' },
  { value: SubscriptionStatus.GRACE, label: 'Grace' },
  { value: SubscriptionStatus.EXPIRED, label: 'Expired' },
  { value: SubscriptionStatus.SUSPENDED, label: 'Suspended' },
];

export default function AdminTenantsPage() {
  const { showToast } = useToast();
  const [tenants, setTenants] = useState<
    Awaited<ReturnType<typeof fetchAdminTenants>>['items']
  >([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState<string | null>(null);

  const load = useCallback(async (q: string) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminTenants(1, q);
      setTenants(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tenants');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => load(search), 300);
    return () => window.clearTimeout(timer);
  }, [search, load]);

  const filtered = useMemo(() => {
    if (statusFilter === 'all') return tenants;
    return tenants.filter(
      (t) => t.subscription?.effectiveStatus === statusFilter,
    );
  }, [tenants, statusFilter]);

  async function activateTenant(tenantId: string) {
    setActionId(tenantId);
    try {
      const end = new Date();
      end.setFullYear(end.getFullYear() + 1);
      await updateTenantSubscription(tenantId, {
        status: SubscriptionStatus.ACTIVE,
        currentPeriodEnd: end.toISOString(),
        reason: 'Manual renewal via admin panel',
      });
      showToast('Tenant activated for 1 year');
      await load(search);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update');
    } finally {
      setActionId(null);
    }
  }

  return (
    <AdminShell title="Tenants">
      <PageHeader
        title="Tenants"
        subtitle="Platform shop owners and subscription status"
      />

      <TableToolbar>
        <TableSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search by name or phone…"
        />
      </TableToolbar>

      <div className="mb-4">
        <FilterChips
          options={STATUS_CHIPS}
          value={statusFilter}
          onChange={setStatusFilter}
          variant="admin"
        />
      </div>

      {loading && <TableSkeleton rows={6} />}
      {error && !loading && (
        <ErrorState description={error} onRetry={() => load(search)} />
      )}

      {!loading && !error && filtered.length === 0 && (
        <EmptyState
          title="No tenants match"
          description="Try a different search or status filter."
        />
      )}

      {!loading && filtered.length > 0 && (
        <>
          <div className="hidden md:block">
            <DataTable>
              <TableHead>
                <tr>
                  <Th>Owner</Th>
                  <Th>Phone</Th>
                  <Th>Shops</Th>
                  <Th>Plan</Th>
                  <Th>Status</Th>
                  <Th>Actions</Th>
                </tr>
              </TableHead>
              <TableBody>
                {filtered.map((tenant) => (
                  <tr key={tenant.id} className="hover:bg-[var(--bg-surface-raised)]">
                    <Td className="font-medium">
                      {tenant.name ?? 'Unnamed tenant'}
                    </Td>
                    <Td className="text-[var(--text-secondary)]">{tenant.phone ?? '—'}</Td>
                    <Td className="tabular-nums">{tenant.shopCount}</Td>
                    <Td>{tenant.subscription?.planName ?? '—'}</Td>
                    <Td className="capitalize">
                      {tenant.subscription?.effectiveStatus.toLowerCase() ??
                        '—'}
                    </Td>
                    <Td>
                      <Button
                        size="sm"
                        variant="admin"
                        disabled={actionId === tenant.id}
                        onClick={() => activateTenant(tenant.id)}
                      >
                        {actionId === tenant.id ? 'Saving…' : 'Mark active (1yr)'}
                      </Button>
                    </Td>
                  </tr>
                ))}
              </TableBody>
            </DataTable>
          </div>

          <ul className="space-y-3 md:hidden">
            {filtered.map((tenant) => (
              <li
                key={tenant.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3"
              >
                <p className="font-medium">{tenant.name ?? 'Unnamed tenant'}</p>
                <p className="text-sm text-[var(--text-secondary)]">
                  {tenant.phone ?? 'No phone'} · {tenant.shopCount} shop
                  {tenant.shopCount !== 1 ? 's' : ''}
                </p>
                {tenant.subscription && (
                  <p className="mt-1 text-sm capitalize">
                    {tenant.subscription.planName} ·{' '}
                    {tenant.subscription.effectiveStatus.toLowerCase()}
                  </p>
                )}
                <Button
                  size="sm"
                  variant="admin"
                  className="mt-3"
                  disabled={actionId === tenant.id}
                  onClick={() => activateTenant(tenant.id)}
                >
                  {actionId === tenant.id ? 'Saving…' : 'Mark active (1yr)'}
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminShell>
  );
}
