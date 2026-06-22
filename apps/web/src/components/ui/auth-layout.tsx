import Link from 'next/link';
import { ReactNode } from 'react';
import { ThemeToggle } from '@/components/ui/theme-toggle';

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  brandSubtitle = 'Owner back-office login',
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  brandSubtitle?: string;
}) {
  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--bg-base)]">
      <div className="gradient-hairline" aria-hidden />
      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="auth-bloom" aria-hidden />

        <div className="relative w-full max-w-[400px]">
          <div className="mb-8 text-center">
            <h1 className="font-display text-[length:var(--text-xl)] font-bold text-[var(--text-primary)]">
              Shop OS
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              {brandSubtitle}
            </p>
          </div>

          <div className="surface-card p-6 sm:p-8">
            <h2 className="text-[length:var(--text-lg)] font-semibold text-[var(--text-primary)]">
              {title}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {subtitle}
            </p>
            <div className="mt-6">{children}</div>
          </div>

          {footer && (
            <div className="mt-6 text-center text-sm text-[var(--text-secondary)]">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AuthFooterLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="text-[var(--text-secondary)] transition hover:gradient-text"
    >
      {children}
    </Link>
  );
}
