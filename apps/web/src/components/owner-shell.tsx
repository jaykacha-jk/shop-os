'use client';

import { useRouter } from 'next/navigation';
import { ReactNode, useState } from 'react';
import { OwnerSidebar } from '@/components/owner-sidebar';
import { SubscriptionBanner } from '@/components/subscription-banner';
import { SubscriptionProvider } from '@/components/subscription-context';
import { MobileMenuButton } from '@/components/ui/mobile-menu-button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { clearToken } from '@/lib/auth-storage';

export function OwnerShell({
  children,
  actions,
  title: _title,
}: {
  children: ReactNode;
  actions?: ReactNode;
  /** @deprecated Page title belongs in PageHeader only */
  title?: string;
}) {
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  function signOut() {
    clearToken();
    router.replace('/login');
  }

  return (
    <SubscriptionProvider>
      <div className="flex min-h-screen flex-col bg-[var(--bg-base)]">
        <div className="gradient-hairline" aria-hidden />
        <div className="flex flex-1">
          <aside className="hidden w-60 shrink-0 border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] md:block">
            <OwnerSidebar onSignOut={signOut} />
          </aside>

          {mobileNavOpen && (
            <div className="fixed inset-0 z-40 md:hidden">
              <button
                type="button"
                aria-label="Close menu"
                className="absolute inset-0 bg-[var(--overlay-scrim)]"
                onClick={() => setMobileNavOpen(false)}
              />
              <aside className="relative h-full w-60 bg-[var(--bg-surface)] shadow-[var(--elevation-modal)]">
                <OwnerSidebar
                  onNavigate={() => setMobileNavOpen(false)}
                  onSignOut={signOut}
                />
              </aside>
            </div>
          )}

          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]">
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
                <MobileMenuButton onClick={() => setMobileNavOpen(true)} />
                <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
                  {actions}
                  <ThemeToggle />
                </div>
              </div>
            </header>
            <SubscriptionBanner />
            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 lg:px-6">
              {children}
            </main>
          </div>
        </div>
      </div>
    </SubscriptionProvider>
  );
}
