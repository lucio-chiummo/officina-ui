import type { ReactNode } from 'react';

import { cn } from '@lib/utils/cn';

export type TimelineItem = {
  id: string;
  title: string;
  description?: string;
  timestamp?: string | undefined;
  tone?: string;
  icon?: ReactNode;
};

type TimelineProps = {
  items: TimelineItem[];
  orientation?: 'vertical' | 'horizontal';
  className?: string;
};

const TONE_DOT: Record<string, string> = {
  neutral: 'oui:bg-[var(--color-fg-subtle)]',
  success: 'oui:bg-[var(--color-success)]',
  warning: 'oui:bg-[var(--color-warning)]',
  danger: 'oui:bg-[var(--color-danger)]',
  error: 'oui:bg-[var(--color-danger)]',
  info: 'oui:bg-[var(--color-accent)]',
};

export function Timeline({ items, orientation = 'vertical', className }: TimelineProps) {
  if (orientation === 'horizontal') {
    return (
      <ol
        className={cn(
          'oui:flex oui:list-none oui:items-center oui:gap-2 oui:overflow-x-auto',
          className,
        )}
      >
        {items.map((item, i) => (
          <li key={item.id} className="oui:flex oui:shrink-0 oui:items-center oui:gap-2">
            <div className="oui:flex oui:flex-col oui:items-center">
              <span
                className={cn(
                  'oui:size-3 oui:rounded-full',
                  TONE_DOT[item.tone ?? 'neutral'] ?? TONE_DOT.neutral,
                )}
              />
              <span className="oui:mt-1 oui:max-w-[120px] oui:text-center oui:text-xs oui:text-[var(--color-fg-muted)]">
                {item.title}
              </span>
            </div>
            {i < items.length - 1 ? (
              <span
                aria-hidden="true"
                className="oui:h-px oui:w-10 oui:bg-[var(--color-bg-muted)]"
              />
            ) : null}
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ol
      className={cn(
        'oui:relative oui:flex oui:list-none oui:flex-col oui:gap-4 oui:ps-7',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="oui:absolute oui:inset-y-0 oui:start-[11px] oui:w-px oui:bg-[var(--color-bg-muted)]"
      />
      {items.map((item) => (
        <li key={item.id} className="oui:relative">
          <span
            className={cn(
              'oui:absolute oui:-start-[22px] oui:top-1 oui:size-3 oui:rounded-full oui:ring-2 oui:ring-[var(--color-bg-base)]',
              TONE_DOT[item.tone ?? 'neutral'] ?? TONE_DOT.neutral,
            )}
          />
          <div className="oui:flex oui:flex-col">
            <div className="oui:flex oui:items-center oui:justify-between oui:gap-2">
              <span className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
                {item.title}
              </span>
              {item.timestamp ? (
                <span className="oui:text-xs oui:text-[var(--color-fg-muted)]">
                  {item.timestamp}
                </span>
              ) : null}
            </div>
            {item.description ? (
              <p className="oui:mt-0.5 oui:text-sm oui:text-[var(--color-fg-muted)]">
                {item.description}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}
