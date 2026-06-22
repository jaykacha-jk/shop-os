'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import {
  DevCredentialChip,
  DevLoginHints,
  DEV_OTP,
  defaultOwnerOtp,
  defaultOwnerPhone,
  OWNER_DEV_ACCOUNTS,
} from '@/components/dev-login-hints';
import { AuthFooterLink, AuthLayout } from '@/components/ui/auth-layout';
import { AuthStepIndicator } from '@/components/ui/auth-step-indicator';
import { Button } from '@/components/ui/button';
import { Field, inputClassName } from '@/components/ui/field';
import { requestOtp, verifyOtp } from '@/lib/api-client';
import { setSession } from '@/lib/auth-storage';

export default function LoginPage() {
  const router = useRouter();
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState(() => defaultOwnerPhone());
  const [otp, setOtp] = useState(() => defaultOwnerOtp());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handlePhoneSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await requestOtp(phone);
      setOtp(defaultOwnerOtp());
      setStep('otp');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  }

  async function handleOtpSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await verifyOtp(phone, otp);
      setSession(result.accessToken, result.user);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title={step === 'phone' ? 'Sign in' : 'Enter OTP'}
      subtitle={
        step === 'phone'
          ? 'Use your registered phone number'
          : `Code sent to +91 ${phone}`
      }
      footer={
        <>
          <AuthFooterLink href="/signup">Start free trial</AuthFooterLink>
          {' · '}
          <AuthFooterLink href="/admin/login">Admin login</AuthFooterLink>
        </>
      }
    >
      <AuthStepIndicator
        steps={['Phone', 'Verify']}
        current={step === 'phone' ? 1 : 2}
      />
      {step === 'phone' ? (
        <form onSubmit={handlePhoneSubmit} className="space-y-4">
          <DevLoginHints>
            {OWNER_DEV_ACCOUNTS.map((account) => (
              <DevCredentialChip
                key={account.phone}
                label={`${account.label} · ${account.phone}`}
                onClick={() => setPhone(account.phone)}
              />
            ))}
          </DevLoginHints>
          <Field label="Phone number" required hint="10-digit mobile number">
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
              maxLength={10}
              placeholder="9000000001"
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
            {loading ? 'Sending…' : 'Send OTP'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleOtpSubmit} className="space-y-4">
          <DevLoginHints>
            <DevCredentialChip
              label={`OTP · ${DEV_OTP}`}
              onClick={() => setOtp(DEV_OTP)}
            />
          </DevLoginHints>
          <Field label="One-time password" required hint="6-digit code">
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
            {loading ? 'Verifying…' : 'Continue'}
          </Button>
          <button
            type="button"
            onClick={() => setStep('phone')}
            className="w-full text-sm text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
          >
            Use a different number
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
