'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useEffect, useState } from 'react';
import {
  SubscriptionStatus,
  type OwnerSubscriptionStatus,
  type Shop,
  type SubscriptionPaymentRecord,
  type SubscriptionPlan,
} from '@shop-os/shared-types';
import { OwnerShell } from '@/components/owner-shell';
import { SettingsNav } from '@/components/settings-nav';
import { PlanUsageSummary } from '@/components/plan-usage-summary';
import {
  useSubscription,
  WriteGate,
} from '@/components/subscription-context';
import { Button } from '@/components/ui/button';
import { Card, Section } from '@/components/ui/card';
import { ErrorState } from '@/components/ui/error-state';
import { Field, inputClassName } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { useToast } from '@/components/ui/toast';
import {
  createSubscriptionCheckout,
  fetchOwnerSubscription,
  fetchShops,
  fetchSubscriptionPaymentConfig,
  fetchSubscriptionPayments,
  fetchSubscriptionPlans,
  renewSubscription,
  updateShop,
  verifySubscriptionPayment,
} from '@/lib/api-client';
import { getToken } from '@/lib/auth-storage';
import { loadRazorpayScript } from '@/lib/razorpay';

const SHOP_TYPES = [
  { value: 'general_store', label: 'General store' },
  { value: 'pan_shop', label: 'Pan shop' },
  { value: 'medical', label: 'Medical' },
  { value: 'stationery', label: 'Stationery' },
  { value: 'custom', label: 'Custom' },
];

function formatRupees(paise: number) {
  return `₹${(paise / 100).toFixed(2)}`;
}

function SettingsSkeleton() {
  return (
    <div className="mt-6 animate-pulse space-y-6 lg:grid lg:grid-cols-2 lg:gap-8 lg:space-y-0">
      <div className="h-80 rounded-xl bg-[var(--bg-surface-raised)]" />
      <div className="h-96 rounded-xl bg-[var(--bg-surface-raised)]" />
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { canWrite, refresh: refreshSubscription } = useSubscription();

  const [shop, setShop] = useState<Shop | null>(null);
  const [subscription, setSubscription] =
    useState<OwnerSubscriptionStatus | null>(null);
  const [plans, setPlans] = useState<
    Pick<
      SubscriptionPlan,
      | 'id'
      | 'name'
      | 'priceInPaise'
      | 'billingCycle'
      | 'maxShops'
      | 'maxStaffPerShop'
      | 'maxProducts'
    >[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shopSaving, setShopSaving] = useState(false);
  const [renewing, setRenewing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [razorpayEnabled, setRazorpayEnabled] = useState(false);
  const [payments, setPayments] = useState<SubscriptionPaymentRecord[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState('');

  const [name, setName] = useState('');
  const [shopType, setShopType] = useState('general_store');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }

    Promise.all([
      fetchShops(),
      fetchOwnerSubscription(),
      fetchSubscriptionPlans(),
      fetchSubscriptionPaymentConfig(),
      fetchSubscriptionPayments(),
    ])
      .then(([shops, sub, planList, paymentConfig, paymentHistory]) => {
        const primary = shops[0] ?? null;
        setShop(primary);
        setSubscription(sub);
        setPlans(planList);
        setPayments(paymentHistory);
        setRazorpayEnabled(paymentConfig.razorpayEnabled);
        setSelectedPlanId(sub.plan.id);
        if (primary) {
          setName(primary.name);
          setShopType(primary.shopType);
          setAddress(primary.address ?? '');
          setGstin(primary.gstin ?? '');
        }
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load settings'),
      )
      .finally(() => setLoading(false));
  }, [router]);

  async function handleShopSave(e: FormEvent) {
    e.preventDefault();
    if (!shop || !canWrite) return;
    setShopSaving(true);
    setError('');
    try {
      const updated = await updateShop(shop.id, {
        name,
        shopType,
        address: address || undefined,
        gstin: gstin || undefined,
      });
      setShop(updated);
      showToast('Shop profile saved');
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to save shop';
      setError(message);
      showToast(message, 'error');
    } finally {
      setShopSaving(false);
    }
  }

  async function handleRenew() {
    if (!selectedPlanId) return;
    setRenewing(true);
    setError('');
    try {
      const updated = await renewSubscription({ planId: selectedPlanId });
      setSubscription(updated);
      refreshSubscription();
      showToast('Subscription renewed');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Renewal failed';
      setError(message);
      showToast(message, 'error');
    } finally {
      setRenewing(false);
    }
  }

  async function handleRazorpayCheckout() {
    if (!selectedPlanId) return;
    setPaying(true);
    setError('');
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Failed to load Razorpay checkout');
      }

      const session = await createSubscriptionCheckout(selectedPlanId);
      const planId = selectedPlanId;

      const rzp = new window.Razorpay({
        key: session.keyId,
        amount: session.amountInPaise,
        currency: session.currency,
        name: 'Shop OS',
        description: `${session.planName} subscription`,
        order_id: session.orderId,
        handler: async (response) => {
          try {
            const updated = await verifySubscriptionPayment({
              planId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            setSubscription(updated);
            refreshSubscription();
            const history = await fetchSubscriptionPayments();
            setPayments(history);
            showToast('Payment successful — subscription active');
          } catch (err) {
            const message =
              err instanceof Error ? err.message : 'Payment verification failed';
            setError(message);
            showToast(message, 'error');
          } finally {
            setPaying(false);
          }
        },
        theme: { color: '#1d4ed8' },
        modal: {
          ondismiss: () => setPaying(false),
        },
      });

      rzp.open();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Checkout failed';
      setError(message);
      showToast(message, 'error');
      setPaying(false);
    }
  }

  const needsRenewal =
    subscription &&
    !subscription.canWrite &&
    subscription.effectiveStatus !== SubscriptionStatus.SUSPENDED;

  return (
    <OwnerShell>
      <PageHeader
        title="Settings"
        subtitle="Business profile, subscription, and account"
      />

      {loading && <SettingsSkeleton />}
      {error && !loading && (
        <ErrorState description={error} onRetry={() => window.location.reload()} />
      )}

      {!loading && shop && (
        <>
          <div className="mb-8 mt-2">
            <SettingsNav />
          </div>
          <div className="max-w-3xl space-y-8">
          <Section
            title="Business"
            description="Your shop details shown on bills and reports"
          >
            <form onSubmit={handleShopSave}>
              <Card id="business" className="scroll-mt-24 space-y-4">
                <Field label="Shop name" required>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputClassName()}
                    disabled={!canWrite}
                  />
                </Field>
                <Field label="Shop type">
                  <select
                    value={shopType}
                    onChange={(e) => setShopType(e.target.value)}
                    className={inputClassName()}
                    disabled={!canWrite}
                  >
                    {SHOP_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Address">
                  <textarea
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    rows={3}
                    className={`${inputClassName()} min-h-[72px] py-2`}
                    disabled={!canWrite}
                  />
                </Field>
                <Field label="GSTIN" hint="Optional — for GST-registered shops">
                  <input
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    className={inputClassName()}
                    disabled={!canWrite}
                    placeholder="22AAAAA0000A1Z5"
                  />
                </Field>
                <WriteGate>
                  <Button type="submit" disabled={shopSaving}>
                    {shopSaving ? 'Saving…' : 'Save changes'}
                  </Button>
                </WriteGate>
              </Card>
            </form>
          </Section>

          {subscription && (
            <Section
              title="Subscription"
              description="Your plan, usage, and billing"
            >
              <Card id="subscription" className="scroll-mt-8 space-y-4">
                <dl className="space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--text-secondary)]">Plan</dt>
                  <dd className="font-medium">{subscription.plan.name}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[var(--text-secondary)]">Status</dt>
                  <dd className="capitalize">
                    {subscription.effectiveStatus.toLowerCase()}
                  </dd>
                </div>
                {subscription.trialEndsAt && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[var(--text-secondary)]">Trial ends</dt>
                    <dd>
                      {new Date(subscription.trialEndsAt).toLocaleDateString(
                        'en-IN',
                      )}
                    </dd>
                  </div>
                )}
                {subscription.currentPeriodEnd && (
                  <div className="flex justify-between gap-4">
                    <dt className="text-[var(--text-secondary)]">Period ends</dt>
                    <dd>
                      {new Date(subscription.currentPeriodEnd).toLocaleDateString(
                        'en-IN',
                      )}
                    </dd>
                  </div>
                )}
                {subscription.graceDaysRemaining != null && (
                  <div className="flex justify-between gap-4 text-[var(--accent-alert)]">
                    <dt>Grace days left</dt>
                    <dd>{subscription.graceDaysRemaining}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
                <h3 className="text-sm font-medium text-[var(--text-secondary)]">Plan usage</h3>
                <PlanUsageSummary usage={subscription.usage} />
              </div>

              {payments.length > 0 && (
                <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
                  <h3 className="text-sm font-medium text-[var(--text-secondary)]">
                    Payment history
                  </h3>
                  <div className="mt-2 hidden overflow-x-auto rounded-lg border border-[var(--border-hairline)] md:block">
                    <table className="w-full text-sm">
                      <thead className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface-raised)] text-left">
                        <tr>
                          <th className="px-3 py-2 font-medium text-[var(--text-secondary)]">
                            Plan
                          </th>
                          <th className="px-3 py-2 font-medium text-[var(--text-secondary)]">
                            Date
                          </th>
                          <th className="px-3 py-2 font-medium text-[var(--text-secondary)] text-right">
                            Amount
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {payments.map((payment) => (
                          <tr
                            key={payment.id}
                            className="border-b border-[var(--border-hairline)]"
                          >
                            <td className="px-3 py-2">{payment.planName}</td>
                            <td className="px-3 py-2 text-[var(--text-secondary)]">
                              {new Date(payment.paidAt).toLocaleDateString(
                                'en-IN',
                              )}
                            </td>
                            <td className="px-3 py-2 text-right font-medium tabular-nums">
                              {formatRupees(payment.amountInPaise)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <ul className="mt-2 space-y-2 md:hidden">
                    {payments.map((payment) => (
                      <li
                        key={payment.id}
                        className="flex justify-between text-sm text-[var(--text-secondary)]"
                      >
                        <span>
                          {payment.planName} ·{' '}
                          {new Date(payment.paidAt).toLocaleDateString('en-IN')}
                        </span>
                        <span className="font-medium text-[var(--text-primary)] tabular-nums">
                          {formatRupees(payment.amountInPaise)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(needsRenewal ||
                subscription.effectiveStatus === SubscriptionStatus.TRIAL) && (
                <div className="mt-4 border-t border-[var(--border-hairline)] pt-4">
                  <p className="text-sm text-[var(--text-secondary)]">
                    {razorpayEnabled
                      ? 'Pay securely with Razorpay to activate or renew your plan.'
                      : 'Dev mode: simulate renewal (set RAZORPAY_KEY_ID in API .env for live checkout)'}
                  </p>
                  <Field label="Choose plan">
                    <select
                      value={selectedPlanId}
                      onChange={(e) => setSelectedPlanId(e.target.value)}
                      className={`mt-1 ${inputClassName()}`}
                    >
                      {plans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {formatRupees(p.priceInPaise)}/
                          {p.billingCycle}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {razorpayEnabled ? (
                    <Button
                      type="button"
                      variant="success"
                      className="mt-3"
                      onClick={handleRazorpayCheckout}
                      disabled={paying}
                    >
                      {paying ? 'Opening checkout…' : 'Pay with Razorpay'}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="success"
                      className="mt-3"
                      onClick={handleRenew}
                      disabled={renewing}
                    >
                      {renewing ? 'Processing…' : 'Renew (dev)'}
                    </Button>
                  )}
                </div>
              )}
              </Card>
            </Section>
          )}

          <Section
            title="Notifications"
            description="Alerts and reminders"
          >
            <Card id="notifications" className="scroll-mt-24">
              <p className="text-sm text-[var(--text-secondary)]">
                Low-stock alerts and subscription reminders are sent to your
                registered phone. More notification options coming soon.
              </p>
            </Card>
          </Section>

          <Section title="Security" description="Account access">
            <Card id="security" className="scroll-mt-24">
              <p className="text-sm text-[var(--text-secondary)]">
                You sign in with phone OTP. To change your number, contact
                support. Staff access is managed from the Staff page.
              </p>
            </Card>
          </Section>
          </div>
        </>
      )}
    </OwnerShell>
  );
}
