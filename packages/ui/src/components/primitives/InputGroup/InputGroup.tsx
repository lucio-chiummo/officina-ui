import { cn } from '@lib/utils/cn';
import { type ComponentPropsWithoutRef, type ReactNode, forwardRef } from 'react';

export type InputGroupProps = ComponentPropsWithoutRef<'div'> & {
  /** Leading addon rendered before the input (icon, label, unit). */
  prefix?: ReactNode;
  /** Trailing addon rendered after the input. */
  suffix?: ReactNode;
};

export const InputGroup = forwardRef<HTMLDivElement, InputGroupProps>(function InputGroup(
  { prefix, suffix, className, children, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      {...props}
      className={cn(
        'oui:flex oui:min-h-9 oui:items-stretch oui:overflow-hidden oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:text-sm oui:focus-within:ring-2 oui:focus-within:ring-[var(--color-accent)]',
        // The input in it has no border of its own.
        'oui:has-aria-[invalid=true]:border-[var(--color-danger)] oui:has-aria-[invalid=true]:focus-within:ring-[var(--color-danger)]',
        className,
      )}
    >
      {prefix ? (
        <span className="oui:flex oui:items-center oui:border-e oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)] oui:px-3 oui:text-[var(--color-fg-muted)]">
          {prefix}
        </span>
      ) : null}
      <div className="oui:min-w-0 oui:flex-1 oui:[&_input]:h-full oui:[&_input]:w-full oui:[&_input]:border-0 oui:[&_input]:bg-transparent oui:[&_input]:px-3 oui:[&_input]:-outline-offset-2 oui:[&_input]:outline-none oui:forced-colors:[&_input:focus-visible]:outline-2 oui:forced-colors:[&_input:focus-visible]:outline-[Highlight] oui:forced-colors:[&_input:focus-visible]:outline-solid">
        {children}
      </div>
      {suffix ? (
        <span className="oui:flex oui:items-center oui:border-s oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)] oui:px-3 oui:text-[var(--color-fg-muted)]">
          {suffix}
        </span>
      ) : null}
    </div>
  );
});
