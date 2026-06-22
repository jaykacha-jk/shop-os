'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ComponentType } from 'react';
import {
  NavIconDashboard,
  NavIconProducts,
  NavIconPurchases,
  NavIconReports,
  NavIconSettings,
  NavIconStaff,
  NavIconSuppliers,
} from '@/components/ui/nav-icons';

type NavLink = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  match?: (pathname: string) => boolean;
};

type NavGroup = {
  label: string;
  links: NavLink[];
};

const navGroups: NavGroup[] = [
  {
    label: 'Overview',
    links: [
      {
        href: '/dashboard',
        label: 'Dashboard',
        icon: NavIconDashboard,
      },
    ],
  },
  {
    label: 'Inventory',
    links: [
      {
        href: '/products',
        label: 'Products',
        icon: NavIconProducts,
      },
      {
        href: '/purchases',
        label: 'Purchases',
        icon: NavIconPurchases,
      },
      {
        href: '/suppliers',
        label: 'Suppliers',
        icon: NavIconSuppliers,
      },
    ],
  },
  {
    label: 'Business',
    links: [
      {
        href: '/reports',
        label: 'Sales & reports',
        icon: NavIconReports,
        match: (p) => p.startsWith('/reports'),
      },
      {
        href: '/staff',
        label: 'Staff',
        icon: NavIconStaff,
      },
    ],
  },
  {
    label: 'Account',
    links: [
      {
        href: '/settings',
        label: 'Settings',
        icon: NavIconSettings,
        match: (p) => p.startsWith('/settings'),
      },
    ],
  },
];

function isLinkActive(pathname: string, link: NavLink) {
  if (link.match) return link.match(pathname);
  const basePath = link.href.split('#')[0] ?? link.href;
  return (
    pathname === link.href ||
    (link.href !== '/dashboard' && pathname.startsWith(basePath))
  );
}

export function OwnerSidebar({
  onNavigate,
  onSignOut,
}: {
  onNavigate?: () => void;
  onSignOut?: () => void;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex h-full flex-col p-3">
      <div className="mb-6 px-3 pt-2">
        <div className="flex items-center gap-2.5">
          <div className="bg-gradient-flow flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white">
            S
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Shop OS
            </p>
            <p className="text-xs text-[var(--text-tertiary)]">Back-office</p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto">
        {navGroups.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-tertiary)]">
              {group.label}
            </p>
            <div className="flex flex-col gap-0.5">
              {group.links.map((link) => {
                const active = isLinkActive(pathname, link);
                const Icon = link.icon;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={onNavigate}
                    className={`relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                      active
                        ? 'bg-[var(--nav-active-bg)] font-medium text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-raised)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {active && (
                      <span className="nav-active-indicator" aria-hidden />
                    )}
                    <Icon className="h-4 w-4 shrink-0" />
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {onSignOut && (
        <div className="mt-4 border-t border-[var(--border-hairline)] pt-3">
          <button
            type="button"
            onClick={() => {
              onSignOut();
              onNavigate?.();
            }}
            className="w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-raised)] hover:text-[var(--text-primary)]"
          >
            Sign out
          </button>
        </div>
      )}
    </nav>
  );
}
