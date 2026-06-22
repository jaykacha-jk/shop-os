'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import type { Supplier } from '@shop-os/shared-types';
import { OwnerShell } from '@/components/owner-shell';
import { WriteGate } from '@/components/subscription-context';
import { Button } from '@/components/ui/button';
import { ErrorState } from '@/components/ui/error-state';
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
import { fetchSuppliers } from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

function formatRupees(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

export default function SuppliersPage() {
  const router = useRouter();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(
    async (q = search) => {
      if (!getToken()) {
        router.replace('/login');
        return;
      }
      setLoading(true);
      setError('');
      try {
        const data = await fetchSuppliers(1, q);
        setSuppliers(data.items);
        setTotal(data.total);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load');
      } finally {
        setLoading(false);
      }
    },
    [router, search],
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      load(search);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, load]);

  return (
    <OwnerShell
      title="Suppliers"
      actions={
        <WriteGate>
          <Link href="/suppliers/new">
            <Button>Add supplier</Button>
          </Link>
        </WriteGate>
      }
    >
      <PageHeader
        title="Suppliers"
        subtitle={
          total > 0
            ? `${total} suppliers · tap a row to view ledger and dues`
            : 'Add suppliers to track purchases and payables'
        }
      />

      <TableToolbar>
        <TableSearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search suppliers…"
        />
      </TableToolbar>

      {loading && <TableSkeleton rows={6} />}
      {error && !loading && (
        <ErrorState description={error} onRetry={() => load(search)} />
      )}

      {!loading && !error && suppliers.length === 0 && (
        <EmptyState
          title="No suppliers yet"
          description="Add suppliers to track purchases and outstanding dues."
          action={
            <WriteGate>
              <Link href="/suppliers/new">
                <Button>Add supplier</Button>
              </Link>
            </WriteGate>
          }
        />
      )}

      {!loading && suppliers.length > 0 && (
        <>
          <div className="hidden md:block">
            <DataTable>
              <TableHead>
                <tr>
                  <Th>Name</Th>
                  <Th>Phone</Th>
                  <Th>GSTIN</Th>
                  <Th>Due</Th>
                  <Th>Actions</Th>
                </tr>
              </TableHead>
              <TableBody>
                {suppliers.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--bg-surface-raised)]">
                    <Td className="font-medium">{s.name}</Td>
                    <Td className="text-[var(--text-secondary)]">{s.phone ?? '—'}</Td>
                    <Td className="font-data text-xs text-[var(--text-secondary)]">
                      {s.gstin ?? '—'}
                    </Td>
                    <Td
                      className={`tabular-nums ${
                        (s.outstandingInPaise ?? 0) > 0
                          ? 'font-medium text-[var(--accent-alert)]'
                          : ''
                      }`}
                    >
                      {s.outstandingInPaise != null && s.outstandingInPaise > 0
                        ? formatRupees(s.outstandingInPaise)
                        : '—'}
                    </Td>
                    <Td>
                      <Link
                        href={`/suppliers/${s.id}/ledger`}
                        className="text-sm font-medium text-[var(--accent-flow-start)] hover:underline"
                      >
                        View ledger
                      </Link>
                    </Td>
                  </tr>
                ))}
              </TableBody>
            </DataTable>
          </div>

          <ul className="space-y-2 md:hidden">
            {suppliers.map((s) => (
              <li
                key={s.id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-sm text-[var(--text-secondary)]">
                      {[s.phone, s.gstin].filter(Boolean).join(' · ') ||
                        'No contact'}
                    </p>
                    {s.outstandingInPaise != null &&
                      s.outstandingInPaise > 0 && (
                        <p className="mt-1 text-sm font-medium text-[var(--accent-alert)]">
                          Due: {formatRupees(s.outstandingInPaise)}
                        </p>
                      )}
                  </div>
                  <Link
                    href={`/suppliers/${s.id}/ledger`}
                    className="text-sm text-[var(--accent-flow-start)]"
                  >
                    Ledger →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </OwnerShell>
  );
}
