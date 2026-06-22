'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { AuthFooterLink, AuthLayout } from '@/components/ui/auth-layout';
import { AuthStepIndicator } from '@/components/ui/auth-step-indicator';
import { Button } from '@/components/ui/button';
import { Field, inputClassName } from '@/components/ui/field';
import { requestSignupOtp, signup } from '@/lib/api-client';
import { setSession } from '@/lib/auth-storage';

const SHOP_TYPES = [
  { value: 'general_store', label: 'General store' },
  { value: 'pan_shop', label: 'Pan shop' },
  { value: 'medical', label: 'Medical' },
  { value: 'stationery', label: 'Stationery' },
  { value: 'custom', label: 'Custom' },
];

type Step = 'phone' | 'details' | 'otp';

export default function SignupPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [shopType, setShopType] = useState('general_store');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handlePhoneSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await requestSignupOtp(phone);
      setStep('details');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  }

  function handleDetailsSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setStep('otp');
  }

  async function handleOtpSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await signup({
        phone,
        otp,
        ownerName,
        shopName,
        shopType,
      });
      setSession(result.accessToken, result.user);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setLoading(false);
    }
  }

  const titles: Record<Step, { title: string; subtitle: string }> = {
    phone: {
      title: 'Start your shop',
      subtitle: '14-day free trial · no card required',
    },
    details: {
      title: 'Shop details',
      subtitle: `Phone +91 ${phone}`,
    },
    otp: {
      title: 'Verify phone',
      subtitle: `OTP sent to +91 ${phone}`,
    },
  };

  return (
    <AuthLayout
      title={titles[step].title}
      subtitle={titles[step].subtitle}
      brandSubtitle="Owner signup · 14-day trial"
      footer={
        <>
          Already have an account?{' '}
          <AuthFooterLink href="/login">Sign in</AuthFooterLink>
        </>
      }
    >
      <AuthStepIndicator
        steps={['Phone', 'Shop', 'Verify']}
        current={step === 'phone' ? 1 : step === 'details' ? 2 : 3}
      />
      {step === 'phone' && (
        <form onSubmit={handlePhoneSubmit} className="space-y-4">
          <Field label="Phone number" required hint="10-digit mobile number">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              maxLength={10}
              placeholder="9876543210"
              className={inputClassName('', { mono: true })}
              required
            />
          </Field>
          {error && (
            <p className="text-sm text-[var(--accent-alert)]">{error}</p>
          )}
          <Button
            type="submit"
            variant="gradient"
            size="lg"
            className="w-full"
            disabled={loading || phone.length !== 10}
          >
            {loading ? 'Sending…' : 'Continue'}
          </Button>
        </form>
      )}

      {step === 'details' && (
        <form onSubmit={handleDetailsSubmit} className="space-y-4">
          <Field label="Your name" required>
            <input
              required
              placeholder="Owner name"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              className={inputClassName()}
            />
          </Field>
          <Field label="Shop name" required>
            <input
              required
              placeholder="e.g. Sharma General Store"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              className={inputClassName()}
            />
          </Field>
          <Field label="Shop type">
            <select
              value={shopType}
              onChange={(e) => setShopType(e.target.value)}
              className={inputClassName()}
            >
              {SHOP_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Button type="submit" variant="gradient" size="lg" className="w-full">
            Next
          </Button>
          <button
            type="button"
            onClick={() => setStep('phone')}
            className="w-full text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Change phone number
          </button>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleOtpSubmit} className="space-y-4">
          <Field label="One-time password" required hint="Dev OTP: 123456">
            <input
              type="text"
              inputMode="numeric"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              maxLength={6}
              placeholder="123456"
              className={inputClassName('', { mono: true })}
              required
            />
          </Field>
          {error && (
            <p className="text-sm text-[var(--accent-alert)]">{error}</p>
          )}
          <Button
            type="submit"
            variant="gradient"
            size="lg"
            className="w-full"
            disabled={loading || otp.length !== 6}
          >
            {loading ? 'Creating account…' : 'Create account'}
          </Button>
          <button
            type="button"
            onClick={() => setStep('details')}
            className="w-full text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Back to shop details
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
