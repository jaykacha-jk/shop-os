import { ReactNode } from 'react';

export function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label className="text-label block">
        {label}
        {required && ' *'}
      </label>
      <div className="mt-1.5">{children}</div>
      {hint && !error && (
        <p className="mt-1 text-xs text-[var(--text-tertiary)]">{hint}</p>
      )}
      {error && (
        <p className="mt-1 text-xs text-[var(--accent-alert)]">{error}</p>
      )}
    </div>
  );
}

export function inputClassName(
  extra = '',
  options?: { mono?: boolean },
) {
  const mono = options?.mono ? 'input-slot-mono' : '';
  return `input-slot ${mono} ${extra}`.trim();
}
