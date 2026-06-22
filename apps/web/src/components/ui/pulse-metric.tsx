import Link from 'next/link';
import { ReactNode } from 'react';

export function PulseMetric({
  label,
  value,
  meta,
  href,
  footer,
  className = '',
}: {
  label: string;
  value: string;
  meta?: string;
  href?: string;
  footer?: ReactNode;
  className?: string;
}) {
  const inner = (
    <div className={`surface-card p-6 ${className}`}>
      <p className="text-label">{label}</p>
      <p className="font-data mt-2 text-[length:var(--text-display)] font-semibold tracking-tight text-[var(--text-primary)]">
        {value}
      </p>
      <div className="pulse-line mt-3" aria-hidden />
      {meta && (
        <p className="mt-3 text-sm text-[var(--text-secondary)]">{meta}</p>
      )}
      {footer && (
        <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
          {footer}
        </div>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block transition hover:opacity-95">
        {inner}
      </Link>
    );
  }
  return inner;
}
