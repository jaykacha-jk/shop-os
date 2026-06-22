'use client';



import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

import type { OwnerDashboard, OwnerSubscriptionStatus, SalesSummary } from '@shop-os/shared-types';

import { OwnerShell } from '@/components/owner-shell';

import { RenewalReminderBanner } from '@/components/plan-usage-summary';

import { SetupChecklist } from '@/components/setup-checklist';

import { Card, Section } from '@/components/ui/card';

import { ErrorState } from '@/components/ui/error-state';

import { AttentionBanner, HeroMetric } from '@/components/ui/hero-metric';

import { PageHeader } from '@/components/ui/page-header';

import {

  IconCart,

  IconPlus,

  IconReport,

  IconTruck,

  IconUsers,

  QuickActions,

} from '@/components/ui/quick-actions';

import { StatCardsSkeleton } from '@/components/ui/skeleton';

import {

  fetchDailyReport,

  fetchDashboard,

  fetchOwnerSubscription,

} from '@/lib/api-client';

import { getToken } from '@/lib/auth-storage';



function formatRupees(paise: number) {

  return `₹${(paise / 100).toFixed(2)}`;

}



function formatTime(iso: string) {

  return new Date(iso).toLocaleTimeString('en-IN', {

    hour: '2-digit',

    minute: '2-digit',

  });

}



function getGreeting() {

  const hour = new Date().getHours();

  if (hour < 12) return 'Good morning';

  if (hour < 17) return 'Good afternoon';

  return 'Good evening';

}



export default function DashboardPage() {

  const router = useRouter();

  const [data, setData] = useState<OwnerDashboard | null>(null);

  const [todayReport, setTodayReport] = useState<SalesSummary | null>(null);

  const [subscription, setSubscription] =

    useState<OwnerSubscriptionStatus | null>(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState('');



  const load = useCallback(async () => {

    if (!getToken()) {

      router.replace('/login');

      return;

    }

    setLoading(true);

    setError('');

    try {

      const [dashboard, sub, report] = await Promise.all([

        fetchDashboard(),

        fetchOwnerSubscription(),

        fetchDailyReport(),

      ]);

      setData(dashboard);

      setSubscription(sub);

      setTodayReport(report);

    } catch (err) {

      setError(err instanceof Error ? err.message : 'Failed to load dashboard');

    } finally {

      setLoading(false);

    }

  }, [router]);



  useEffect(() => {

    load();

  }, [load]);



  const recentBills = todayReport?.bills.slice(0, 5) ?? [];

  const cashInPaise = todayReport?.cashInPaise ?? data?.todaySales.cashInPaise ?? 0;

  const digitalInPaise =

    todayReport?.digitalInPaise ?? data?.todaySales.digitalInPaise ?? 0;



  const attentionItems = [];

  if (data && data.lowStockCount > 0) {

    attentionItems.push({

      key: 'stock',

      title: `${data.lowStockCount} product${data.lowStockCount > 1 ? 's' : ''} running low`,

      description: 'Reorder before you run out during peak hours',

      href: '/products',

      hrefLabel: 'View products',

    });

  }

  if (data && (data.supplierOutstandingInPaise ?? 0) > 0) {

    attentionItems.push({

      key: 'dues',

      title: `${formatRupees(data.supplierOutstandingInPaise!)} owed to suppliers`,

      description: 'Outstanding payables that need attention',

      href: '/suppliers',

      hrefLabel: 'View suppliers',

      variant: 'danger' as const,

    });

  }



  return (

    <OwnerShell>

      <PageHeader

        title={`${getGreeting()}`}

        subtitle="Here's what needs your attention today"

      />



      {loading && <StatCardsSkeleton />}

      {error && !loading && (

        <ErrorState description={error} onRetry={load} />

      )}



      {subscription?.renewalReminder && !loading && (

        <div className="mb-6">

          <RenewalReminderBanner {...subscription.renewalReminder} />

        </div>

      )}



      {data && !loading && (

        <>

          <SetupChecklist dashboard={data} />



          <div className="grid gap-6 lg:grid-cols-3">

            <div className="lg:col-span-2">

              <HeroMetric

                label="Today's sales"

                value={formatRupees(data.todaySales.totalSalesInPaise)}

                meta={`${data.todaySales.totalBills} bill${data.todaySales.totalBills !== 1 ? 's' : ''} today`}

                href="/reports"

                footer={

                  <div className="flex flex-wrap gap-4 text-sm text-[var(--text-secondary)]">
                    <span>
                      Cash{' '}
                      <strong className="font-data font-medium text-[var(--text-primary)]">
                        {formatRupees(cashInPaise)}
                      </strong>
                    </span>
                    <span>
                      UPI / Card{' '}
                      <strong className="font-data font-medium text-[var(--text-primary)]">
                        {formatRupees(digitalInPaise)}
                      </strong>
                    </span>
                  </div>

                }

              />

            </div>



            <div className="space-y-3">

              {attentionItems.length === 0 ? (

                <div className="surface-card flex h-full min-h-[140px] items-center p-5">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      All clear
                    </p>
                    <p className="mt-1 text-sm text-[var(--text-secondary)]">
                      No stock alerts or supplier dues right now.
                    </p>
                  </div>
                </div>

              ) : (

                attentionItems.map((item) => (

                  <AttentionBanner

                    key={item.key}

                    title={item.title}

                    description={item.description}

                    href={item.href}

                    hrefLabel={item.hrefLabel}

                    variant={item.variant}

                  />

                ))

              )}

            </div>

          </div>



          <Section

            title="Quick actions"

            description="Common tasks — one click away"

            className="mt-8"

          >

            <QuickActions

              actions={[

                {

                  href: '/products/new',

                  label: 'Add product',

                  description: 'Expand your catalog',

                  icon: <IconPlus />,

                },

                {

                  href: '/purchases/new',

                  label: 'Record purchase',

                  description: 'Stock in from supplier',

                  icon: <IconTruck />,

                },

                {

                  href: '/reports',

                  label: 'View sales report',

                  description: 'Daily breakdown & export',

                  icon: <IconReport />,

                },

                {

                  href: '/staff',

                  label: 'Manage staff',

                  description: 'Invite cashiers',

                  icon: <IconUsers />,

                },

              ]}

            />

          </Section>



          {data.lowStockCount > 0 && (

            <div className="mt-8">

              <Section

                title="Low stock"

                description={`${data.lowStockCount} product(s) below threshold`}

                actions={

                  <Link
                    href="/products"
                    className="text-sm font-medium text-[var(--accent-flow-start)] hover:underline"
                  >

                    View all

                  </Link>

                }

              >

                <ul className="space-y-2">

                  {data.lowStockItems.map((p) => (

                    <li
                      key={p.id}
                      className="alert-row-flag surface-card flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <span className="font-medium text-[var(--text-primary)]">
                        {p.name}
                      </span>
                      <span className="font-data text-[var(--accent-alert)]">
                        {p.stockQty} {p.unit} left
                      </span>
                    </li>

                  ))}

                </ul>

              </Section>

            </div>

          )}



          <div className="mt-8">

            <Section

              title="Recent sales"

              description="Latest bills from today"

              actions={

                <Link
                  href="/reports"
                  className="text-sm font-medium text-[var(--accent-flow-start)] hover:underline"
                >

                  Full report

                </Link>

              }

            >

              {recentBills.length === 0 ? (

                <Card>

                  <div className="flex flex-col items-center py-6 text-center">

                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--bg-surface-raised)] text-[var(--text-secondary)]">
                      <IconCart className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-[var(--text-primary)]">
                      No sales yet today
                    </p>
                    <p className="mt-1 max-w-xs text-sm text-[var(--text-secondary)]">

                      Bills created on the mobile POS app will appear here.

                    </p>

                  </div>

                </Card>

              ) : (

                <ul className="surface-card divide-y divide-[var(--border-hairline)] overflow-hidden p-0">
                  {recentBills.map((bill) => (
                    <li
                      key={bill.id}
                      className="flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <div>
                        <p className="font-data font-medium text-[var(--text-primary)]">
                          {formatRupees(bill.totalInPaise)}
                        </p>
                        <p className="text-[var(--text-secondary)]">
                          {formatTime(bill.createdAt)} · {bill.paymentMethod}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>

              )}

            </Section>

          </div>

        </>

      )}

    </OwnerShell>

  );

}

