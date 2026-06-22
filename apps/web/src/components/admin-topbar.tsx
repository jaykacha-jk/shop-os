'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ThemeToggle } from '@/components/ui/theme-toggle';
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

export function AdminTopBar({
  onSignOut,
}: {
  onSignOut?: () => void;
}) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="gradient-hairline" aria-hidden />
      <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 lg:px-6">
        <div className="flex items-center gap-2.5 pr-4">
          <div className="bg-gradient-flow flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white">
            S
          </div>
          <div className="hidden sm:block">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Shop OS
            </p>
            <p className="text-xs text-[var(--text-tertiary)]">
              Platform admin
            </p>
          </div>
        </div>

        <nav className="flex flex-1 flex-wrap items-center gap-0.5 overflow-x-auto">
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
                className={`relative flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? 'font-medium text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-raised)] hover:text-[var(--text-primary)]'
                }`}
              >
                {active && (
                  <span
                    className="bg-gradient-flow absolute inset-x-2 bottom-0 h-0.5 rounded-full"
                    aria-hidden
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">{link.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] transition hover:bg-[var(--bg-surface-raised)] hover:text-[var(--text-primary)]"
            >
              Sign out
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
