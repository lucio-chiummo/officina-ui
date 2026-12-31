import { cn } from '@lib/utils/cn';
import { type ComponentPropsWithoutRef } from 'react';

export type ImageListProps = ComponentPropsWithoutRef<'div'> & {
  cols?: number;
  gap?: number;
};

export function ImageList({ className, cols = 3, gap = 8, style, ...props }: ImageListProps) {
  return (
    <div
      {...props}
      className={cn('oui:grid oui:min-w-0', className)}
      style={{
        gap,
        gridTemplateColumns: `repeat(${String(cols)}, minmax(0, 1fr))`,
        ...style,
      }}
    />
  );
}

export type ImageListItemProps = ComponentPropsWithoutRef<'figure'> & {
  caption?: string;
};

export function ImageListItem({ caption, children, className, ...props }: ImageListItemProps) {
  return (
    <figure
      {...props}
      className={cn(
        'oui:group oui:min-w-0 oui:overflow-hidden oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)]',
        className,
      )}
    >
      {children}
      {caption ? (
        <figcaption className="oui:border-t oui:border-[var(--color-border)] oui:px-2 oui:py-1 oui:text-xs oui:text-[var(--color-fg-muted)]">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
