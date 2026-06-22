'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/products', label: 'Products' },
  { href: '/reports', label: 'Reports' },
];

/** @deprecated Use OwnerSidebar — kept for reference */
export function OwnerNav() {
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
