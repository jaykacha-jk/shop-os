import Link from 'next/link';
import { ReactNode } from 'react';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-heading text-[var(--text-primary)]">{title}</h1>
        {subtitle && (
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  highlight,
  href,
}: {
  label: string;
  value: string;
  sub?: string;
  highlight?: boolean;
  href?: string;
}) {
  const inner = (
    <div
      className={`surface-card p-4 ${
        highlight ? 'alert-row-flag' : ''
      }`}
    >
      <p className="text-label">{label}</p>
      <p
        className={`font-data mt-2 text-2xl font-semibold ${
          highlight ? 'text-[var(--accent-alert)]' : 'text-[var(--text-primary)]'
        }`}
      >
        {value}
      </p>
      {sub && (
        <p className="mt-1 text-xs text-[var(--text-tertiary)]">{sub}</p>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block transition hover:opacity-90">
        {inner}
      </Link>
    );
  }
  return inner;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="rounded-[var(--radius-card)] border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
      <p className="text-base font-medium text-[var(--text-primary)]">
        {title}
      </p>
      {description && (
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
