import { cn } from '@lib/utils/cn';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

export type SelectProps = ComponentPropsWithoutRef<'select'>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, ...props },
  ref,
) {
  return (
    <select
      ref={ref}
      data-density-control="input"
      {...props}
      className={cn(
        'oui:block oui:h-9 oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-strong)]',
        'oui:bg-[var(--color-bg-base)] oui:text-sm oui:text-[var(--color-fg-base)]',
        'oui:appearance-none oui:pr-8 oui:pl-3',
        'oui:transition-[border-color,box-shadow] oui:duration-[var(--duration-fast)]',
        'oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15 oui:focus:outline-none',
        'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
        'oui:bg-[length:16px] oui:bg-[right_8px_center] oui:bg-no-repeat',
        className,
      )}
    />
  );
});
