'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/admin/tenants', label: 'Tenants' },
  { href: '/admin/plans', label: 'Plans' },
  { href: '/admin/audit-logs', label: 'Audit log' },
];

/** @deprecated Use AdminTopBar — kept for reference */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav className="flex gap-1 text-sm">
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          className={`rounded-lg px-3 py-1.5 ${
            pathname.startsWith(link.href)
              ? 'chip-active'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-raised)]'
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
