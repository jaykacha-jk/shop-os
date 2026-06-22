'use client';

import { AdminShell } from '@/components/admin-shell';
import { Card, Section } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';

export default function AdminSettingsPage() {
  return (
    <AdminShell title="Settings">
      <PageHeader
        title="Settings"
        subtitle="Platform configuration"
      />

      <div className="space-y-8">
        <Section
          title="Platform"
          description="General platform settings"
        >
          <Card>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--text-secondary)]">Environment</dt>
                <dd className="font-medium text-[var(--text-primary)]">Development</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[var(--text-secondary)]">Payment provider</dt>
                <dd className="font-medium text-[var(--text-primary)]">Razorpay</dd>
              </div>
            </dl>
          </Card>
        </Section>

        <Section
          title="Security"
          description="Admin access and audit preferences"
        >
          <Card>
            <p className="text-sm text-[var(--text-secondary)]">
              Admin actions are logged automatically. Review the audit log
              for impersonation and subscription changes.
            </p>
          </Card>
        </Section>
      </div>
    </AdminShell>
  );
}
