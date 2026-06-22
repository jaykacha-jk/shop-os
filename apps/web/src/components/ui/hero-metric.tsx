import Link from 'next/link';
import { ReactNode } from 'react';
import { PulseMetric } from '@/components/ui/pulse-metric';

/** @deprecated Use PulseMetric for primary dashboard metrics */
export function HeroMetric({
  label,
  value,
  meta,
  href,
  footer,
}: {
  label: string;
  value: string;
  meta?: string;
  href?: string;
  footer?: ReactNode;
}) {
  return (
    <PulseMetric
      label={label}
      value={value}
      meta={meta}
      href={href}
      footer={footer}
    />
  );
}

export function AttentionBanner({
  title,
  description,
  href,
  hrefLabel,
  variant = 'warning',
}: {
  title: string;
  description: string;
  href: string;
  hrefLabel: string;
  variant?: 'warning' | 'danger';
}) {
  const isDanger = variant === 'danger';

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 ${
        isDanger ? 'alert-row-flag' : ''
      }`}
      style={
        !isDanger
          ? { borderLeft: '3px solid var(--accent-flow-end)' }
          : undefined
      }
    >
      <div>
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {title}
        </p>
        <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
          {description}
        </p>
      </div>
      <Link
        href={href}
        className="shrink-0 text-sm font-medium text-[var(--accent-flow-start)] hover:underline"
      >
        {hrefLabel} →
      </Link>
    </div>
  );
}
