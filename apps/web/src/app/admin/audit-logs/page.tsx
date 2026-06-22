'use client';

import { useEffect, useState } from 'react';
import type { AuditLogEntry } from '@shop-os/shared-types';
import { AdminShell } from '@/components/admin-shell';
import { EmptyState, PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { fetchAuditLogs } from '@/lib/api-client';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchAuditLogs()
      .then((data) => setLogs(data.items))
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load logs'),
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell title="Audit log">
      <PageHeader
        title="Audit log"
        subtitle="Super-admin actions on tenant data"
      />

      {loading && <TableSkeleton rows={8} />}
      {error && <p className="text-sm text-[var(--accent-alert)]">{error}</p>}

      {!loading && !error && logs.length === 0 && (
        <EmptyState title="No audit entries yet" />
      )}

      {!loading && logs.length > 0 && (
        <>
          <div className="hidden overflow-x-auto rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface-raised)] text-left">
                <tr>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">When</th>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Action</th>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Admin</th>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Tenant</th>
                  <th className="px-4 py-3 font-medium text-[var(--text-secondary)]">Reason</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-[var(--border-hairline)] hover:bg-[var(--bg-surface-raised)]"
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-[var(--text-secondary)]">
                      {new Date(log.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 font-medium">{log.action}</td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">
                      {log.superAdminEmail}
                    </td>
                    <td className="px-4 py-3 font-data text-xs text-[var(--text-secondary)]">
                      {log.tenantId.slice(0, 8)}…
                    </td>
                    <td className="px-4 py-3 text-[var(--text-secondary)]">{log.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="space-y-2 md:hidden">
            {logs.map((log) => (
              <li
                key={log.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 text-sm"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <span className="font-medium">{log.action}</span>
                  <span className="text-[var(--text-secondary)]">
                    {new Date(log.createdAt).toLocaleString('en-IN')}
                  </span>
                </div>
                <p className="mt-1 text-[var(--text-secondary)]">{log.reason}</p>
                <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                  {log.superAdminEmail} · tenant {log.tenantId}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminShell>
  );
}
