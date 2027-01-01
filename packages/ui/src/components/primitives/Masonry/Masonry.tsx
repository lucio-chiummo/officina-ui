import { cn } from '@lib/utils/cn';
import { type ComponentPropsWithoutRef, type CSSProperties } from 'react';

export type MasonryProps = ComponentPropsWithoutRef<'div'> & {
  /** Number of columns. Defaults to 3. */
  columns?: number;
  /** Space between columns and between items, in pixels. Defaults to 12. */
  gap?: number;
};

export function Masonry({
  children,
  className,
  columns = 3,
  gap = 12,
  style,
  ...props
}: MasonryProps) {
  return (
    <div
      {...props}
      className={cn('oui:min-w-0', className)}
      style={
        {
          columnCount: columns,
          columnGap: gap,
          '--officina-masonry-gap': `${gap}px`,
          ...style,
        } as CSSProperties
      }
    >
      {children}
    </div>
  );
}

export function MasonryItem({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      {...props}
      className={cn(
        'oui:mb-[var(--officina-masonry-gap,0.75rem)] oui:break-inside-avoid',
        className,
      )}
    />
  );
}
