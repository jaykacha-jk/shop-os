'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  NavIconAnnouncements,
  NavIconAudit,
  NavIconDashboard,
  NavIconPayments,
  NavIconPlans,
  NavIconSettings,
  NavIconTenants,
} from '@/components/ui/nav-icons';

const links = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: NavIconDashboard },
  { href: '/admin/tenants', label: 'Tenants', icon: NavIconTenants },
  { href: '/admin/plans', label: 'Plans', icon: NavIconPlans },
  { href: '/admin/payments', label: 'Payments', icon: NavIconPayments },
  {
    href: '/admin/announcements',
    label: 'Announcements',
    icon: NavIconAnnouncements,
  },
  { href: '/admin/audit-logs', label: 'Audit logs', icon: NavIconAudit },
  { href: '/admin/settings', label: 'Settings', icon: NavIconSettings },
];

/** @deprecated Use AdminTopBar */
export function AdminSidebar({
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
        <div className="flex items-center gap-2">
          <div className="bg-gradient-flow flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white">
            S
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Shop OS
            </p>
            <p className="text-xs text-[var(--text-tertiary)]">
              Platform admin
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-0.5">
        {links.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== '/admin/dashboard' &&
              pathname.startsWith(link.href));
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
