import type { PlanUsageLimit, SubscriptionPlanUsage } from '@shop-os/shared-types';

function formatLimit(limit: PlanUsageLimit) {
  const limitLabel = limit.limit == null ? '∞' : String(limit.limit);
  return `${limit.used}/${limitLabel}`;
}

function usageTone(limit: PlanUsageLimit) {
  if (limit.limit == null) return 'text-[var(--text-secondary)]';
  if (limit.used >= limit.limit) return 'text-[var(--accent-alert)]';
  if (limit.used >= limit.limit * 0.8) return 'text-[var(--accent-alert)]';
  return 'text-[var(--text-secondary)]';
}

export function PlanUsageSummary({
  usage,
  compact = false,
}: {
  usage: SubscriptionPlanUsage;
  compact?: boolean;
}) {
  const rows = [
    { label: 'Shops', value: usage.shops },
    { label: 'Staff (this shop)', value: usage.staffPerShop },
    { label: 'Products', value: usage.products },
  ];

  if (compact) {
    return (
      <p className="text-sm text-[var(--text-secondary)]">
        Plan usage: {formatLimit(usage.staffPerShop)} staff ·{' '}
        {formatLimit(usage.products)} products
      </p>
    );
  }

  return (
    <dl className="mt-3 space-y-2 text-sm">
      {rows.map((row) => (
        <div key={row.label} className="flex justify-between">
          <dt className="text-[var(--text-secondary)]">{row.label}</dt>
          <dd className={`font-data font-medium ${usageTone(row.value)}`}>
            {formatLimit(row.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function RenewalReminderBanner({
  daysRemaining,
  urgency,
}: {
  daysRemaining: number;
  urgency: 'week' | 'day';
}) {
  const isUrgent = urgency === 'day';

  return (
    <div
      className={`rounded-[var(--radius-card)] px-4 py-3 text-sm ${
        isUrgent ? 'surface-warning' : 'surface-info'
      }`}
    >
      <p className="font-medium text-[var(--text-primary)]">
        {isUrgent
          ? 'Your trial or subscription ends tomorrow'
          : `Your trial or subscription ends in ${daysRemaining} day${daysRemaining !== 1 ? 's' : ''}`}
      </p>
      <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
        Renew in Settings to avoid read-only mode after expiry.
      </p>
    </div>
  );
}
