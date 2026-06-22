'use client';

import { useRouter } from 'next/navigation';
import { ReactNode, useEffect, useState } from 'react';
import { UserRole } from '@shop-os/shared-types';
import { AdminTopBar } from '@/components/admin-topbar';
import { clearToken, getToken, getUser } from '@/lib/auth-storage';

export function AdminShell({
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
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const user = getUser();
    if (!getToken() || user?.role !== UserRole.SUPER_ADMIN) {
      router.replace('/admin/login');
      return;
    }
    setReady(true);
  }, [router]);

  function signOut() {
    clearToken();
    router.replace('/admin/login');
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-base)]">
        <p className="text-sm text-[var(--text-secondary)]">Loading…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-base)]">
      <AdminTopBar onSignOut={signOut} />
      {actions && (
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 lg:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap justify-end gap-2">
            {actions}
          </div>
        </div>
      )}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 lg:px-6">
        {children}
      </main>
    </div>
  );
}
