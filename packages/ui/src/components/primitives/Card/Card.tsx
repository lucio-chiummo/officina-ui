import { cn } from '@lib/utils/cn';
import { type ComponentPropsWithoutRef } from 'react';

export type CardProps = ComponentPropsWithoutRef<'div'> & {
  /** Inner padding scale. */
  padding?: 'none' | 'sm' | 'md' | 'lg';
};

const paddingMap = {
  none: '',
  sm: 'oui:p-3',
  md: 'oui:p-4',
  lg: 'oui:p-6',
};

export function Card({ className, padding = 'md', ...props }: CardProps) {
  return (
    <div
      {...props}
      className={cn(
        'oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:shadow-[var(--shadow-sm)]',
        'oui:transition-[border-color,box-shadow,background-color] oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]',
        paddingMap[padding],
        className,
      )}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      {...props}
      className={cn('oui:flex oui:items-center oui:justify-between oui:gap-3 oui:pb-4', className)}
    />
  );
}

export function CardTitle({ children, className, ...props }: ComponentPropsWithoutRef<'h3'>) {
  return (
    <h3
      {...props}
      className={cn(
        'oui:text-sm oui:font-semibold oui:tracking-tight oui:text-[var(--color-fg-base)]',
        className,
      )}
    >
      {children}
    </h3>
  );
}

export function CardDescription({ className, ...props }: ComponentPropsWithoutRef<'p'>) {
  return (
    <p {...props} className={cn('oui:text-xs oui:text-[var(--color-fg-subtle)]', className)} />
  );
}

export function CardContent({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return <div {...props} className={cn('', className)} />;
}

export function CardFooter({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      {...props}
      className={cn(
        'oui:mt-4 oui:flex oui:items-center oui:gap-2 oui:border-t oui:border-[var(--color-border)] oui:pt-4',
        className,
      )}
    />
  );
}
