import { ReactNode } from 'react';
import { Button } from './button';

export function ErrorState({
  title = 'Something went wrong',
  description,
  onRetry,
  action,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
  action?: ReactNode;
}) {
  return (
    <div className="alert-row-flag rounded-[var(--radius-card)] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-8 text-center">
      <p className="text-sm font-medium text-[var(--accent-alert)]">{title}</p>
      {description && (
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {description}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            Try again
          </Button>
        )}
        {action}
      </div>
    </div>
  );
}
