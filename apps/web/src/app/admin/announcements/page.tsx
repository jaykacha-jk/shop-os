'use client';

import { AdminShell } from '@/components/admin-shell';
import { EmptyState, PageHeader } from '@/components/ui/page-header';

export default function AdminAnnouncementsPage() {
  return (
    <AdminShell title="Announcements">
      <PageHeader
        title="Announcements"
        subtitle="Broadcast messages to shop owners"
      />
      <EmptyState
        title="No announcements yet"
        description="Send maintenance notices, feature updates, or billing reminders to all tenants from this page."
      />
    </AdminShell>
  );
}
