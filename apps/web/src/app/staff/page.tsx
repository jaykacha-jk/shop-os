'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import type { StaffMember } from '@shop-os/shared-types';
import { OwnerShell } from '@/components/owner-shell';
import { PlanUsageSummary } from '@/components/plan-usage-summary';
import { useSubscription, WriteGate } from '@/components/subscription-context';
import { Button } from '@/components/ui/button';
import { Card, Section } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Field, inputClassName } from '@/components/ui/field';
import { EmptyState, PageHeader } from '@/components/ui/page-header';
import { TableSkeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { createStaff, fetchStaff, updateStaff } from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

export default function StaffPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { canWrite, status: subscription, loading: subLoading } =
    useSubscription();
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [canViewStock, setCanViewStock] = useState(false);
  const [canViewSupplier, setCanViewSupplier] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const staffList = await fetchStaff();
      setMembers(staffList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load staff');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!canWrite) return;
    setSaving(true);
    setError('');
    try {
      await createStaff({
        phone,
        name: name || undefined,
        canViewStock,
        canViewSupplier,
      });
      showToast(`Staff invited · ${phone}`);
      setShowForm(false);
      setPhone('');
      setName('');
      setCanViewStock(false);
      setCanViewSupplier(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add staff');
    } finally {
      setSaving(false);
    }
  }

  async function togglePermission(
    id: string,
    field: 'canViewStock' | 'canViewSupplier' | 'isActive',
    value: boolean,
  ) {
    if (!canWrite) return;
    setActionId(id);
    setError('');
    try {
      await updateStaff(id, { [field]: value });
      showToast('Staff updated');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update');
    } finally {
      setActionId(null);
    }
  }

  return (
    <OwnerShell
      title="Staff"
      actions={
        <WriteGate>
          <Button onClick={() => setShowForm((v) => !v)}>
            {showForm ? 'Cancel' : 'Add staff'}
          </Button>
        </WriteGate>
      }
    >
      <PageHeader
        title="Staff"
        subtitle="Manage cashiers and their permissions"
      />

      {subscription && (
        <div className="mb-4">
          <PlanUsageSummary usage={subscription.usage} compact />
        </div>
      )}

      {showForm && canWrite && (
        <Section title="Invite staff" description="Add a cashier for the mobile POS app">
          <form onSubmit={handleCreate}>
            <Card className="space-y-4">
              <Field label="Phone number" required hint="10-digit mobile">
                <input
                  required
                  type="tel"
                  maxLength={10}
                  placeholder="9000000002"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  className={inputClassName()}
                />
              </Field>
              <Field label="Name" hint="Optional display name">
                <input
                  placeholder="Staff name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={inputClassName()}
                />
              </Field>
              <div className="space-y-2 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={canViewStock}
                    onChange={(e) => setCanViewStock(e.target.checked)}
                  />
                  Can view stock and products
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={canViewSupplier}
                    onChange={(e) => setCanViewSupplier(e.target.checked)}
                  />
                  Can view suppliers
                </label>
              </div>
              <Button type="submit" disabled={saving || phone.length !== 10}>
                {saving ? 'Saving…' : 'Save staff member'}
              </Button>
            </Card>
          </form>
        </Section>
      )}

      {loading && <TableSkeleton rows={4} />}
      {error && !loading && (
        <ErrorState description={error} onRetry={load} />
      )}

      {!loading && !error && members.length === 0 && (
        <EmptyState
          title="No staff yet"
          description="Invite a cashier so they can use the mobile POS app."
          action={
            <WriteGate>
              <Button onClick={() => setShowForm(true)}>Invite staff</Button>
            </WriteGate>
          }
        />
      )}

      <ul className="mt-4 space-y-3">
        {members.map((member) => (
          <li key={member.id}>
            <Card>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">
                  {member.name ?? member.phone}
                  {!member.isActive && (
                    <span className="ml-2 text-xs font-normal text-[var(--text-secondary)]">
                      (inactive)
                    </span>
                  )}
                </p>
                <p className="text-sm text-[var(--text-secondary)]">
                  {member.phone} · {member.shopName}
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-4 text-sm">
              <Toggle
                label="View stock"
                checked={member.canViewStock}
                disabled={
                  !canWrite || actionId === member.id || !member.isActive
                }
                onChange={(v) =>
                  togglePermission(member.id, 'canViewStock', v)
                }
              />
              <Toggle
                label="View suppliers"
                checked={member.canViewSupplier}
                disabled={
                  !canWrite || actionId === member.id || !member.isActive
                }
                onChange={(v) =>
                  togglePermission(member.id, 'canViewSupplier', v)
                }
              />
              <Toggle
                label="Active"
                checked={member.isActive}
                disabled={!canWrite || actionId === member.id}
                onChange={(v) => togglePermission(member.id, 'isActive', v)}
              />
            </div>
            </Card>
          </li>
        ))}
      </ul>

      {!canWrite && !subLoading && (
        <p className="mt-4 text-sm text-[var(--accent-alert)]">
          Read-only mode — renew in Settings to change staff.
        </p>
      )}
    </OwnerShell>
  );
}

function Toggle({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <label
      className={`flex items-center gap-2 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}
    >
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}
