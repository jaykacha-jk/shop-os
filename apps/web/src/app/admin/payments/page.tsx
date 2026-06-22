'use client';

import { AdminShell } from '@/components/admin-shell';
import { EmptyState, PageHeader } from '@/components/ui/page-header';

export default function AdminPaymentsPage() {
  return (
    <AdminShell title="Payments">
      <PageHeader
        title="Payments"
        subtitle="Platform-wide payment records"
      />
      <EmptyState
        title="Payment records coming soon"
        description="Subscription payments from all tenants will appear here. For now, review individual tenant subscriptions from the Tenants page."
      />
    </AdminShell>
  );
}
