import { cn } from '@lib/utils/cn';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';

export const Table = forwardRef<HTMLTableElement, ComponentPropsWithoutRef<'table'>>(function Table(
  { className, ...props },
  ref,
) {
  return (
    <table
      ref={ref}
      {...props}
      className={cn(
        'oui:w-full oui:caption-bottom oui:border-collapse oui:text-sm oui:text-[var(--color-fg-base)]',
        className,
      )}
    />
  );
});

export const TableHeader = forwardRef<HTMLTableSectionElement, ComponentPropsWithoutRef<'thead'>>(
  function TableHeader({ className, ...props }, ref) {
    return (
      <thead
        ref={ref}
        {...props}
        className={cn('oui:border-b oui:border-[var(--color-border)]', className)}
      />
    );
  },
);

export const TableBody = forwardRef<HTMLTableSectionElement, ComponentPropsWithoutRef<'tbody'>>(
  function TableBody({ className, ...props }, ref) {
    return (
      <tbody
        ref={ref}
        {...props}
        className={cn('oui:divide-y oui:divide-[var(--color-border)]', className)}
      />
    );
  },
);

export const TableFooter = forwardRef<HTMLTableSectionElement, ComponentPropsWithoutRef<'tfoot'>>(
  function TableFooter({ className, ...props }, ref) {
    return (
      <tfoot
        ref={ref}
        {...props}
        className={cn(
          'oui:border-t oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)] oui:font-medium',
          className,
        )}
      />
    );
  },
);

export const TableRow = forwardRef<HTMLTableRowElement, ComponentPropsWithoutRef<'tr'>>(
  function TableRow({ className, ...props }, ref) {
    return (
      <tr
        ref={ref}
        {...props}
        className={cn('oui:transition-colors oui:hover:bg-[var(--color-bg-muted)]', className)}
      />
    );
  },
);

export const TableHead = forwardRef<HTMLTableCellElement, ComponentPropsWithoutRef<'th'>>(
  function TableHead({ className, ...props }, ref) {
    return (
      <th
        ref={ref}
        {...props}
        className={cn(
          'oui:h-10 oui:px-3 oui:text-start oui:align-middle oui:text-xs oui:font-semibold oui:tracking-normal oui:text-[var(--color-fg-muted)] oui:uppercase',
          className,
        )}
      />
    );
  },
);

export const TableCell = forwardRef<HTMLTableCellElement, ComponentPropsWithoutRef<'td'>>(
  function TableCell({ className, ...props }, ref) {
    return (
      <td ref={ref} {...props} className={cn('oui:px-3 oui:py-3 oui:align-middle', className)} />
    );
  },
);

export const TableCaption = forwardRef<
  HTMLTableCaptionElement,
  ComponentPropsWithoutRef<'caption'>
>(function TableCaption({ className, ...props }, ref) {
  return (
    <caption
      ref={ref}
      {...props}
      className={cn('oui:mt-3 oui:text-xs oui:text-[var(--color-fg-subtle)]', className)}
    />
  );
});
