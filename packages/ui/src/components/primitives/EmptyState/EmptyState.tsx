import type { ReactNode } from 'react';

import { cn } from '@lib/utils/cn';
import { Inbox } from 'lucide-react';

export type EmptyStateProps = {
  /** Illustrative leading icon. */
  icon?: ReactNode;
  /** Headline describing the empty condition. */
  title: string;
  /** Supporting text under the title. */
  description?: string;
  /** Primary call-to-action (e.g. a button). */
  action?: ReactNode;
  /** Overall scale of the block. */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

export function EmptyState({
  icon,
  title,
  description,
  action,
  size = 'md',
  className,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={cn(
        'oui:flex oui:flex-col oui:items-center oui:justify-center oui:rounded-[var(--radius-lg)] oui:border oui:border-dashed oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:text-center',
        size === 'sm' ? 'oui:p-6' : size === 'lg' ? 'oui:p-12' : 'oui:p-8',
        className,
      )}
    >
      <div className="oui:mb-3 oui:flex oui:size-10 oui:items-center oui:justify-center oui:rounded-[var(--radius-full)] oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-muted)]">
        {icon ?? <Inbox className="oui:size-5" />}
      </div>
      <h3 className="oui:max-w-full oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)]">
        {title}
      </h3>
      {description ? (
        <p className="oui:mt-1 oui:w-full oui:max-w-sm oui:text-sm oui:text-[var(--color-fg-subtle)]">
          {description}
        </p>
      ) : null}
      {action ? <div className="oui:mt-4">{action}</div> : null}
    </div>
  );
}
