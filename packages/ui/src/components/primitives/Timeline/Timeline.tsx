import type { ReactNode } from 'react';

import { cn } from '@lib/utils/cn';

export type TimelineItem = {
  id: string;
  title: string;
  /** Text below the title. Only in the vertical layout. */
  description?: string;
  timestamp?: string | undefined;
  /** Color of the dot or icon: `neutral`, `success`, `warning`, `danger`, `error` or `info`. */
  tone?: string;
  /** Shown instead of the dot. */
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

const TONE_ICON: Record<string, string> = {
  neutral: 'oui:text-[var(--color-fg-muted)]',
  success: 'oui:text-[var(--color-success-fg)]',
  warning: 'oui:text-[var(--color-warning-fg)]',
  danger: 'oui:text-[var(--color-danger-fg)]',
  error: 'oui:text-[var(--color-danger-fg)]',
  info: 'oui:text-[var(--color-accent-fg)]',
};

/** The dot of an item, or its icon in a circle. */
function Marker({
  item,
  dotClass,
  iconClass,
}: {
  item: TimelineItem;
  dotClass?: string;
  iconClass?: string;
}) {
  const tone = item.tone ?? 'neutral';
  if (!item.icon)
    return (
      <span
        className={cn(
          'oui:size-3 oui:rounded-full oui:[print-color-adjust:exact]',
          TONE_DOT[tone] ?? TONE_DOT.neutral,
          dotClass,
        )}
      />
    );
  return (
    <span
      className={cn(
        'oui:flex oui:size-6 oui:items-center oui:justify-center oui:rounded-full oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:[&_svg]:size-3.5',
        TONE_ICON[tone] ?? TONE_ICON.neutral,
        iconClass,
      )}
    >
      {item.icon}
    </span>
  );
}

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
              <Marker item={item} />
              <span className="oui:mt-1 oui:max-w-[120px] oui:text-center oui:text-xs oui:text-[var(--color-fg-muted)]">
                {item.title}
              </span>
              {item.timestamp ? (
                <span className="oui:text-xs oui:text-[var(--color-fg-subtle)]">
                  {item.timestamp}
                </span>
              ) : null}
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
          <Marker
            item={item}
            dotClass="oui:absolute oui:-start-[22px] oui:top-1 oui:ring-2 oui:ring-[var(--color-bg-base)]"
            iconClass="oui:absolute oui:-start-[28px] oui:-top-0.5"
          />
          <div className="oui:flex oui:flex-col">
            <div className="oui:flex oui:items-center oui:justify-between oui:gap-2">
              <span className="oui:min-w-0 oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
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
