import { ReactNode } from 'react';

export function Card({
  children,
  className = '',
  padding = true,
  id,
}: {
  children: ReactNode;
  className?: string;
  padding?: boolean;
  id?: string;
}) {
  return (
    <div
      id={id}
      className={`surface-card ${padding ? 'p-4' : ''} ${className}`}
    >
      {children}
    </div>
  );
}

export function Section({
  title,
  description,
  actions,
  children,
  className = '',
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`space-y-4 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-subheading text-[var(--text-primary)]">
            {title}
          </h2>
          {description && (
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {description}
            </p>
          )}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}
