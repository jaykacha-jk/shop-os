'use client';

const isDev = process.env.NODE_ENV === 'development';

export const DEV_OTP = '123456';

export const OWNER_DEV_ACCOUNTS = [
  { label: 'Owner A', phone: '9000000001' },
  { label: 'Owner B', phone: '9000000002' },
  { label: 'Staff A', phone: '9000000011' },
] as const;

export const ADMIN_DEV_CREDENTIALS = {
  email: 'admin@shopos.local',
  password: 'admin123',
} as const;

export const DEFAULT_OWNER_PHONE = OWNER_DEV_ACCOUNTS[0].phone;

export function defaultOwnerPhone(): string {
  return isDev ? DEFAULT_OWNER_PHONE : '';
}

export function defaultOwnerOtp(): string {
  return isDev ? DEV_OTP : '';
}

export function defaultAdminEmail(): string {
  return isDev ? ADMIN_DEV_CREDENTIALS.email : '';
}

export function defaultAdminPassword(): string {
  return isDev ? ADMIN_DEV_CREDENTIALS.password : '';
}

export function DevLoginHints({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!isDev) return null;

  return (
    <div className="dev-panel p-3">
      <p className="text-xs font-medium text-[var(--text-secondary)]">
        Dev credentials — click to fill
      </p>
      <div className="mt-2 flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

export function DevCredentialChip({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs text-[var(--text-primary)] transition hover:border-[var(--accent-flow-start)] hover:text-[var(--accent-flow-start)]"
    >
      {label}
    </button>
  );
}
