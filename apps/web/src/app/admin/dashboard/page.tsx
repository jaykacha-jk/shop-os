'use client';

import { useEffect, useState } from 'react';
import { SubscriptionStatus } from '@shop-os/shared-types';
import { AdminShell } from '@/components/admin-shell';
import { PageHeader, StatCard } from '@/components/ui/page-header';
import { ErrorState } from '@/components/ui/error-state';
import { StatCardsSkeleton } from '@/components/ui/skeleton';
import { fetchAdminTenants } from '@/lib/api-client';

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState({
    totalTenants: 0,
    activePlans: 0,
    trialCount: 0,
    expiringSoon: 0,
    newSignups: 0,
  });

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminTenants(1, '');
      const items = data.items;
      const now = Date.now();
      const weekAgo = now - 7 * 24 * 60 * 60 * 1000;
      const monthEnd = now + 7 * 24 * 60 * 60 * 1000;

      const activePlans = items.filter(
        (t) => t.subscription?.effectiveStatus === SubscriptionStatus.ACTIVE,
      ).length;
      const trialCount = items.filter(
        (t) => t.subscription?.effectiveStatus === SubscriptionStatus.TRIAL,
      ).length;
      const expiringSoon = items.filter((t) => {
        const end = t.subscription?.currentPeriodEnd;
        if (!end) return false;
        const ts = new Date(end).getTime();
        return ts >= now && ts <= monthEnd;
      }).length;
      const newSignups = items.filter(
        (t) => new Date(t.createdAt).getTime() >= weekAgo,
      ).length;

      setStats({
        totalTenants: data.total,
        activePlans,
        trialCount,
        expiringSoon,
        newSignups,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <AdminShell title="Dashboard">
      <PageHeader
        title="Dashboard"
        subtitle="Platform overview at a glance"
      />

      {loading && <StatCardsSkeleton count={5} />}
      {error && !loading && (
        <ErrorState description={error} onRetry={load} />
      )}

      {!loading && !error && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Total tenants"
              value={String(stats.totalTenants)}
              href="/admin/tenants"
            />
            <StatCard
              label="Active plans"
              value={String(stats.activePlans)}
              sub="Paying customers"
              href="/admin/tenants"
            />
            <StatCard
              label="On trial"
              value={String(stats.trialCount)}
              href="/admin/tenants"
            />
            <StatCard
              label="New signups"
              value={String(stats.newSignups)}
              sub="Last 7 days"
              href="/admin/tenants"
            />
            <StatCard
              label="Expiring soon"
              value={String(stats.expiringSoon)}
              sub="Within 7 days"
              highlight={stats.expiringSoon > 0}
              href="/admin/tenants"
            />
          </div>
        </>
      )}
    </AdminShell>
  );
}
