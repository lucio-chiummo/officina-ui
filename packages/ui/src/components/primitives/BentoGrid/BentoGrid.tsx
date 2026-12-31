import type { ComponentPropsWithoutRef } from 'react';

import { cn } from '@lib/utils/cn';

const gridColumns = {
  2: 'oui:sm:grid-cols-2',
  3: 'oui:sm:grid-cols-2 oui:lg:grid-cols-3',
  4: 'oui:sm:grid-cols-2 oui:lg:grid-cols-4',
  6: 'oui:sm:grid-cols-3 oui:lg:grid-cols-6',
} as const;

export type BentoGridProps = ComponentPropsWithoutRef<'div'> & {
  columns?: keyof typeof gridColumns;
};

/**
 * Asymmetric "bento" grid for premium dashboard and marketing layouts. Cells
 * declare their own span via {@link BentoCard}.
 */
export function BentoGrid({ columns = 3, className, children, ...props }: BentoGridProps) {
  return (
    <div
      {...props}
      className={cn(
        'oui:grid oui:auto-rows-[12rem] oui:grid-cols-1 oui:gap-4',
        gridColumns[columns],
        className,
      )}
    >
      {children}
    </div>
  );
}

const colSpan = {
  1: 'oui:sm:col-span-1',
  2: 'oui:sm:col-span-2',
  3: 'oui:sm:col-span-3',
  4: 'oui:sm:col-span-4',
} as const;

const rowSpan = {
  1: 'oui:row-span-1',
  2: 'oui:row-span-2',
  3: 'oui:row-span-3',
} as const;

export type BentoCardProps = ComponentPropsWithoutRef<'div'> & {
  colSpan?: keyof typeof colSpan;
  rowSpan?: keyof typeof rowSpan;
  /** Subtle lift + accent border on hover. */
  interactive?: boolean;
};

export function BentoCard({
  colSpan: col = 1,
  rowSpan: row = 1,
  interactive = true,
  className,
  children,
  ...props
}: BentoCardProps) {
  return (
    <div
      {...props}
      className={cn(
        'oui:relative oui:flex oui:flex-col oui:overflow-hidden oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-5 oui:shadow-[var(--shadow-xs)]',
        colSpan[col],
        rowSpan[row],
        interactive &&
          'oui:transition-[border-color,box-shadow,transform] oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)] oui:hover:-translate-y-0.5 oui:hover:border-[var(--color-border-strong)] oui:hover:shadow-[var(--shadow-md)]',
        className,
      )}
    >
      {children}
    </div>
  );
}
