'use client';

import {
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { OwnerSubscriptionStatus } from '@shop-os/shared-types';
import { fetchOwnerSubscription } from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';

type SubscriptionContextValue = {
  status: OwnerSubscriptionStatus | null;
  loading: boolean;
  canWrite: boolean;
  refresh: () => void;
};

const SubscriptionContext = createContext<SubscriptionContextValue>({
  status: null,
  loading: true,
  canWrite: true,
  refresh: () => {},
});

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<OwnerSubscriptionStatus | null>(null);
  const [loading, setLoading] = useState(true);

  function load() {
    if (!getToken()) {
      setStatus(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchOwnerSubscription()
      .then(setStatus)
      .catch(() => setStatus(null))
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <SubscriptionContext.Provider
      value={{
        status,
        loading,
        canWrite: status?.canWrite ?? true,
        refresh: load,
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  return useContext(SubscriptionContext);
}

export function WriteGate({
  children,
  fallback,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const { canWrite, loading } = useSubscription();

  if (loading) return null;
  if (!canWrite) {
    return (
      fallback ?? (
        <span className="text-sm text-[var(--accent-alert)]">
          Renew in{' '}
          <a href="/settings" className="font-medium underline">
            Settings
          </a>{' '}
          to unlock
        </span>
      )
    );
  }

  return children;
}
