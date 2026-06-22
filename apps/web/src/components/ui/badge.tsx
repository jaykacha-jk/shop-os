export function StatusBadge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'success' | 'warning' | 'neutral' | 'danger';
}) {
  const colors = {
    success: 'badge-success',
    warning: 'badge-warning',
    neutral: 'badge-neutral',
    danger: 'badge-danger',
  };

  return (
    <span
      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium capitalize ${colors[tone]}`}
    >
      {label}
    </span>
  );
}
