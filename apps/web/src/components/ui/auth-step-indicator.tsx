export function AuthStepIndicator({
  steps,
  current,
}: {
  steps: string[];
  current: number;
}) {
  return (
    <div className="mb-6 flex items-center gap-2">
      {steps.map((label, index) => {
        const stepNum = index + 1;
        const isActive = stepNum === current;
        const isDone = stepNum < current;
        return (
          <div key={label} className="flex flex-1 items-center gap-2">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                  isActive
                    ? 'bg-gradient-flow text-white'
                    : isDone
                      ? 'bg-[color-mix(in_srgb,var(--accent-flow-end)_15%,transparent)] text-[var(--accent-flow-end)]'
                      : 'bg-[var(--bg-surface-raised)] text-[var(--text-tertiary)]'
                }`}
              >
                {isDone ? '✓' : stepNum}
              </span>
              <span
                className={`hidden text-xs sm:inline ${
                  isActive
                    ? 'font-medium text-[var(--text-primary)]'
                    : 'text-[var(--text-tertiary)]'
                }`}
              >
                {label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div
                className={`h-px flex-1 ${
                  isDone
                    ? 'bg-[var(--accent-flow-end)] opacity-30'
                    : 'bg-[var(--border-hairline)]'
                }`}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
