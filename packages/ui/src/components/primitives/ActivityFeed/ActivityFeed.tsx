import { cn } from '@lib/utils/cn';
import { Avatar } from '@primitives/Avatar';
import { type ReactNode } from 'react';

export interface ActivityFeedItem {
  id: string;
  actor: string;
  action: ReactNode;
  timestamp: ReactNode;
  target?: ReactNode;
  avatarUrl?: string;
}

export interface ActivityFeedProps {
  /** Feed entries in chronological order. */
  items: ActivityFeedItem[];
  /** Content shown when there are no items. */
  empty?: ReactNode;
  className?: string;
}

export function ActivityFeed({ items, empty = null, className }: ActivityFeedProps) {
  if (items.length === 0)
    return (
      <div
        className={cn(
          'oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:p-4 oui:text-sm oui:text-[var(--color-fg-muted)]',
          className,
        )}
      >
        {empty}
      </div>
    );
  return (
    <ol
      className={cn(
        'oui:divide-y oui:divide-[var(--color-border)] oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)]',
        className,
      )}
    >
      {items.map((item) => (
        <li key={item.id} className="oui:flex oui:items-start oui:gap-3 oui:p-4">
          <Avatar
            size="sm"
            src={item.avatarUrl}
            initials={item.actor.slice(0, 2).toUpperCase()}
            alt={item.actor}
          />
          <div className="oui:min-w-0 oui:flex-1 oui:text-sm">
            <p className="oui:text-[var(--color-fg-base)]">
              <span className="oui:font-medium">{item.actor}</span> {item.action}
              {item.target ? (
                <span className="oui:text-[var(--color-fg-muted)]"> · {item.target}</span>
              ) : null}
            </p>
            <p className="oui:mt-1 oui:text-xs oui:text-[var(--color-fg-subtle)]">
              {item.timestamp}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
