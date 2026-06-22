import { ReactNode } from 'react';

export function DataTable({ children }: { children: ReactNode }) {
  return (
    <div className="surface-card overflow-x-auto p-0">
      <table className="w-full text-sm">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface-raised)] text-left">
      {children}
    </thead>
  );
}

export function TableBody({ children }: { children: ReactNode }) {
  return (
    <tbody className="divide-y divide-[var(--border-hairline)]">
      {children}
    </tbody>
  );
}

export function Th({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`px-4 py-3 text-xs font-medium uppercase tracking-wide text-[var(--text-tertiary)] ${className}`}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <td className={`px-4 py-3 text-[var(--text-secondary)] ${className}`}>
      {children}
    </td>
  );
}

export function Tr({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <tr className={`tr-hover ${className}`}>{children}</tr>;
}

export function MobileCard({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={`mobile-card ${className}`}>{children}</div>;
}

export function TableToolbar({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">{children}</div>
  );
}

export function TableSearchInput({
  value,
  onChange,
  placeholder = 'Search…',
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="input-slot h-9 min-w-[200px] flex-1 sm:max-w-xs"
    />
  );
}
