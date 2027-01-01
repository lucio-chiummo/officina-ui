import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import { type ComponentPropsWithoutRef, type ReactNode } from 'react';

export type DescriptionItem = {
  term: string;
  detail?: ReactNode;
  description?: ReactNode;
};

export type DescriptionListProps = ComponentPropsWithoutRef<'dl'> & {
  /** Term/description pairs to render. */
  items: DescriptionItem[];
  /** `stacked` puts the term above the value; `inline` puts them side by side. */
  layout?: 'stacked' | 'inline';
};

export function DescriptionList({
  items,
  layout = 'inline',
  className,
  ...props
}: DescriptionListProps) {
  const keys = uniqueKeys(items.map((item) => item.term));
  return (
    <dl {...props} className={cn('oui:border-t oui:border-[var(--color-border)]', className)}>
      {items.map((item, index) => (
        <div
          key={keys[index]}
          className={cn(
            'oui:border-b oui:border-[var(--color-border)] oui:py-2.5',
            layout === 'inline' ? 'oui:flex oui:gap-4' : 'oui:flex oui:flex-col oui:gap-1',
          )}
        >
          <dt
            className={cn(
              'oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]',
              layout === 'inline' && 'oui:w-36 oui:shrink-0',
            )}
          >
            {item.term}
          </dt>
          <dd className="oui:min-w-0 oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
            {item.detail ?? item.description}
          </dd>
        </div>
      ))}
    </dl>
  );
}
