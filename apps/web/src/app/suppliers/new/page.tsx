'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import { OwnerShell } from '@/components/owner-shell';
import { useSubscription } from '@/components/subscription-context';
import { Button } from '@/components/ui/button';
import { Field, inputClassName } from '@/components/ui/field';
import { EmptyState, PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';
import { createSupplier } from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

export default function NewSupplierPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { canWrite, loading: subLoading } = useSubscription();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [gstin, setGstin] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!getToken()) router.replace('/login');
  }, [router]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canWrite) return;
    setLoading(true);
    setError('');
    try {
      await createSupplier({
        name,
        phone: phone || undefined,
        gstin: gstin || undefined,
        address: address || undefined,
      });
      showToast('Supplier saved');
      router.push('/suppliers');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save');
    } finally {
      setLoading(false);
    }
  }

  if (subLoading) {
    return (
      <OwnerShell title="Add supplier">
        <p className="text-sm text-[var(--text-secondary)]">Loading…</p>
      </OwnerShell>
    );
  }

  if (!canWrite) {
    return (
      <OwnerShell title="Add supplier">
        <EmptyState
          title="Read-only mode"
          description="Renew your subscription in Settings to add suppliers."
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
      title="Add supplier"
      actions={
        <Link
          href="/suppliers"
          className="inline-flex h-9 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-surface-raised)]"
        >
          Cancel
        </Link>
      }
    >
      <PageHeader
        title="Add supplier"
        subtitle="Track purchases and payments against this supplier"
      />
      <form
        onSubmit={handleSubmit}
        className="mx-auto max-w-lg space-y-4"
      >
        <Field label="Name" required>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClassName()}
          />
        </Field>
        <Field label="Phone" hint="10-digit mobile number">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={inputClassName()}
          />
        </Field>
        <Field label="GSTIN" hint="Optional — for GST records">
          <input
            value={gstin}
            onChange={(e) => setGstin(e.target.value)}
            className={inputClassName()}
          />
        </Field>
        <Field label="Address">
          <textarea
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows={3}
            className={`${inputClassName()} h-auto py-2`}
          />
        </Field>
        {error && <p className="text-sm text-[var(--accent-alert)]">{error}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? 'Saving…' : 'Save supplier'}
        </Button>
      </form>
    </OwnerShell>
  );
}
