import type { ReactNode } from 'react';

import { useMessages } from '@lib/i18n/context';
import { notificationCenterText } from '@lib/i18n/messages';
import { Bell } from 'lucide-react';

export type NotificationCardProps = {
  /** Notification headline. */
  title: string;
  /** Body text. */
  description?: string;
  /** Leading icon or avatar. */
  icon?: ReactNode;
  /** Trailing metadata such as a timestamp. */
  meta?: ReactNode;
  /** Mark as unread (adds an emphasis indicator). */
  unread?: boolean;
  /** Action controls rendered in the card. */
  actions?: ReactNode;
};

export function NotificationCard({
  title,
  description,
  icon,
  meta,
  unread,
  actions,
}: NotificationCardProps) {
  const t = useMessages('notificationCenter', notificationCenterText);
  return (
    <article className="oui:flex oui:gap-3 oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:border-[var(--color-border-strong)] oui:hover:shadow-[var(--shadow-xs)]">
      <div className="oui:flex oui:size-9 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-[var(--radius-full)] oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-muted)]">
        {icon ?? <Bell className="oui:size-4" />}
      </div>
      {/* The actions go below a text that would get too narrow next to them. */}
      <div className="oui:flex oui:min-w-0 oui:flex-1 oui:flex-wrap oui:gap-3">
        <div className="oui:min-w-0 oui:flex-1 oui:basis-32">
          <div className="oui:flex oui:items-center oui:gap-2">
            {unread ? (
              <span className="oui:size-2 oui:shrink-0 oui:rounded-full oui:bg-[var(--color-accent)]" />
            ) : null}
            <h3 className="oui:truncate oui:text-sm oui:font-semibold oui:tracking-tight oui:text-[var(--color-fg-base)]">
              {title}
              {unread ? <span className="oui:sr-only"> {t.isUnread}</span> : null}
            </h3>
          </div>
          {description ? (
            <p className="oui:mt-1 oui:text-xs oui:text-[var(--color-fg-muted)]">{description}</p>
          ) : null}
          {meta ? (
            <div className="oui:mt-2 oui:text-xs oui:text-[var(--color-fg-subtle)]">{meta}</div>
          ) : null}
        </div>
        {actions}
      </div>
    </article>
  );
}
