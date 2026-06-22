'use client';

import Link from 'next/link';

const sections = [
  { id: 'business', label: 'Business' },
  { id: 'subscription', label: 'Subscription' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'security', label: 'Security' },
] as const;

export function SettingsNav({ activeId }: { activeId?: string }) {
  return (
    <nav
      aria-label="Settings sections"
      className="flex gap-1 overflow-x-auto border-b border-[var(--border-hairline)] pb-px"
    >
      {sections.map((section) => {
        const isActive = activeId === section.id;
        return (
          <Link
            key={section.id}
            href={`#${section.id}`}
            className={`shrink-0 border-b-2 px-3 py-2 text-sm transition ${
              isActive
                ? 'border-[var(--accent-flow-start)] font-medium text-[var(--accent-flow-start)]'
                : 'border-transparent text-[var(--text-secondary)] hover:border-[var(--border-hairline)] hover:text-[var(--text-primary)]'
            }`}
          >
            {section.label}
          </Link>
        );
      })}
    </nav>
  );
}
