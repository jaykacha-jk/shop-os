import { ButtonHTMLAttributes } from 'react';

const variants = {
  primary:
    'bg-[var(--accent-flow-start)] text-white hover:opacity-90 focus-visible:ring-[var(--accent-flow-start)]',
  gradient: 'btn-gradient focus-visible:ring-[var(--accent-flow-start)]',
  secondary:
    'border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-raised)]',
  success:
    'bg-[var(--accent-flow-end)] text-white hover:opacity-90 focus-visible:ring-[var(--accent-flow-end)]',
  admin:
    'bg-[var(--accent-flow-start)] text-white hover:opacity-90 focus-visible:ring-[var(--accent-flow-start)]',
  danger:
    'bg-[var(--accent-alert)] text-white hover:opacity-90 focus-visible:ring-[var(--accent-alert)]',
} as const;

const sizes = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-[52px] px-5 text-sm',
} as const;

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
}) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-[var(--radius-button)] font-medium transition disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-base)] ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    />
  );
}
