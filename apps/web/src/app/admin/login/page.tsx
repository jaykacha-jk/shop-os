'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { UserRole } from '@shop-os/shared-types';
import {
  ADMIN_DEV_CREDENTIALS,
  DevCredentialChip,
  DevLoginHints,
  defaultAdminEmail,
  defaultAdminPassword,
} from '@/components/dev-login-hints';
import { AuthFooterLink, AuthLayout } from '@/components/ui/auth-layout';
import { Button } from '@/components/ui/button';
import { Field, inputClassName } from '@/components/ui/field';
import { adminLogin } from '@/lib/api-client';
import { setSession } from '@/lib/auth-storage';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState(() => defaultAdminEmail());
  const [password, setPassword] = useState(() => defaultAdminPassword());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await adminLogin({ email, password });
      setSession(result.accessToken, result.user);
      if (result.user.role === UserRole.SUPER_ADMIN) {
        router.push('/admin/dashboard');
      } else {
        router.push('/products');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Admin sign in"
      subtitle="Platform management access"
      brandSubtitle="Platform admin login"
      footer={
        <AuthFooterLink href="/login">Owner login (OTP)</AuthFooterLink>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <DevLoginHints>
          <DevCredentialChip
            label={`Super Admin · ${ADMIN_DEV_CREDENTIALS.email}`}
            onClick={() => {
              setEmail(ADMIN_DEV_CREDENTIALS.email);
              setPassword(ADMIN_DEV_CREDENTIALS.password);
            }}
          />
        </DevLoginHints>
        <Field label="Email" required>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@shopos.local"
            className={inputClassName()}
            required
          />
        </Field>
        <Field label="Password" required>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className={inputClassName()}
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
          disabled={loading}
        >
          {loading ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </AuthLayout>
  );
}
