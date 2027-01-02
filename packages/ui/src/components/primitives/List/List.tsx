import { cn } from '@lib/utils/cn';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';

export type ListProps = ComponentPropsWithoutRef<'ul'> & {
  dense?: boolean;
  variant?: 'plain' | 'outlined' | 'soft';
};

export const List = forwardRef<HTMLUListElement, ListProps>(function List(
  { className, dense, variant = 'plain', ...props },
  ref,
) {
  return (
    <ul
      ref={ref}
      {...props}
      className={cn(
        'oui:min-w-0 oui:list-none oui:space-y-1 oui:p-0',
        dense && 'oui:space-y-0.5',
        variant === 'outlined' &&
          'oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-1',
        variant === 'soft' && 'oui:rounded-lg oui:bg-[var(--color-bg-muted)] oui:p-1',
        className,
      )}
    />
  );
});

export function ListItem({ className, ...props }: ComponentPropsWithoutRef<'li'>) {
  return <li {...props} className={cn('oui:min-w-0 oui:rounded-md', className)} />;
}

export type ListItemButtonProps = ComponentPropsWithoutRef<'button'> & {
  /** Marks the current item, also for screen readers (`aria-current`). */
  selected?: boolean;
};

export const ListItemButton = forwardRef<HTMLButtonElement, ListItemButtonProps>(
  function ListItemButton({ className, selected, type = 'button', ...props }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        aria-current={selected ? 'true' : undefined}
        {...props}
        className={cn(
          'oui:flex oui:w-full oui:min-w-0 oui:items-center oui:gap-3 oui:rounded-md oui:px-2.5 oui:py-2 oui:text-start oui:text-sm oui:font-medium oui:transition-colors oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none',
          selected
            ? 'oui:bg-[var(--color-accent-muted)] oui:text-[var(--color-accent-fg)]'
            : 'oui:text-[var(--color-fg-base)] oui:hover:bg-[var(--color-bg-muted)]',
          className,
        )}
      />
    );
  },
);

export function ListItemDecorator({ className, ...props }: ComponentPropsWithoutRef<'span'>) {
  return (
    <span
      {...props}
      className={cn(
        'oui:inline-flex oui:size-8 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-md oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-muted)]',
        className,
      )}
    />
  );
}

export function ListItemContent({
  children,
  className,
  description,
  title,
  ...props
}: ComponentPropsWithoutRef<'div'> & {
  description?: ReactNode;
  title?: ReactNode;
}) {
  return (
    <div {...props} className={cn('oui:min-w-0 oui:flex-1', className)}>
      {title ? (
        <div className="oui:truncate oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
          {title}
        </div>
      ) : null}
      {description ? (
        <div className="oui:truncate oui:text-xs oui:text-[var(--color-fg-muted)]">
          {description}
        </div>
      ) : null}
      {children}
    </div>
  );
}

export function ListDivider({ className, ...props }: ComponentPropsWithoutRef<'li'>) {
  return (
    // A separator role would stop it being a list item, which a list may only hold:
    // the line is decorative, so it stays out of the accessibility tree instead.
    <li
      aria-hidden="true"
      {...props}
      className={cn('oui:my-1 oui:h-px oui:bg-[var(--color-border)]', className)}
    />
  );
}

export function ListSubheader({ className, ...props }: ComponentPropsWithoutRef<'li'>) {
  return (
    <li
      {...props}
      className={cn(
        'oui:px-2.5 oui:py-1 oui:text-[0.625rem] oui:font-semibold oui:tracking-wide oui:text-[var(--color-fg-subtle)] oui:uppercase',
        className,
      )}
    />
  );
}
