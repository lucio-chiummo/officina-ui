import { cn } from '@lib/utils/cn';
import { type ComponentPropsWithoutRef } from 'react';

export type KbdProps = ComponentPropsWithoutRef<'kbd'>;

export function Kbd({ className, ...props }: KbdProps) {
  return (
    <kbd
      {...props}
      className={cn(
        'oui:inline-flex oui:h-[1.125rem] oui:items-center oui:justify-center oui:rounded oui:px-1.5',
        'oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-subtle)]',
        'oui:font-mono oui:text-[0.625rem] oui:font-semibold oui:text-[var(--color-fg-muted)]',
        'oui:shadow-[0_1px_0_var(--color-border)]',
        className,
      )}
    />
  );
}
