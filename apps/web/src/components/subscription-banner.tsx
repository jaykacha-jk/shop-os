'use client';

import { useEffect, useState } from 'react';
import {
  SubscriptionStatus,
  type OwnerSubscriptionStatus,
} from '@shop-os/shared-types';
import { fetchOwnerSubscription } from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

export function SubscriptionBanner() {
  const [status, setStatus] = useState<OwnerSubscriptionStatus | null>(null);

  useEffect(() => {
    if (!getToken()) return;
    fetchOwnerSubscription()
      .then(setStatus)
      .catch(() => setStatus(null));
  }, []);

  if (!status || status.canWrite) return null;

  const isGrace = status.effectiveStatus === SubscriptionStatus.GRACE;
  const isExpired = status.effectiveStatus === SubscriptionStatus.EXPIRED;
  const isSuspended = status.effectiveStatus === SubscriptionStatus.SUSPENDED;

  let message = 'Your subscription needs renewal. You can view data but cannot make changes.';
  if (isGrace && status.graceDaysRemaining != null) {
    message = `Trial/subscription ended — read-only mode for ${status.graceDaysRemaining} more day${status.graceDaysRemaining !== 1 ? 's' : ''}. Renew to restore full access.`;
  } else if (isExpired) {
    message =
      'Subscription expired. You can still view your records, but new entries and edits are disabled until you renew.';
  } else if (isSuspended) {
    message = 'Account suspended. Contact support to restore access.';
  }

  const surfaceClass = isGrace
    ? 'surface-warning border-b'
    : isExpired || isSuspended
      ? 'surface-danger border-b'
      : 'border-b border-[var(--border-hairline)] bg-[var(--bg-surface-raised)] text-[var(--text-primary)]';

  return (
    <div className={`px-4 py-3 text-sm ${surfaceClass}`}>
      <p className="mx-auto max-w-7xl font-medium">{message}</p>
      <p className="mx-auto mt-0.5 max-w-7xl text-xs text-[var(--text-secondary)]">
        Plan: {status.plan.name} · Status:{' '}
        {status.effectiveStatus.toLowerCase()}
      </p>
    </div>
  );
}
