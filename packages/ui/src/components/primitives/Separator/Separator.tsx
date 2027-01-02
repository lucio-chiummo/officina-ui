import { cn } from '@lib/utils/cn';
import { type ComponentPropsWithoutRef } from 'react';

export type SeparatorProps = ComponentPropsWithoutRef<'div'> & {
  /** Divider axis. Defaults to horizontal. */
  orientation?: 'horizontal' | 'vertical';
  /** Optional centered label rendered within the divider. */
  label?: string;
};

export function Separator({
  className,
  orientation = 'horizontal',
  label,
  ...props
}: SeparatorProps) {
  if (label) {
    return (
      <div
        role="separator"
        // Screen readers do not read the text inside a separator.
        aria-label={label}
        className={cn('oui:flex oui:items-center oui:gap-3', className)}
        {...props}
      >
        <span className="oui:h-px oui:flex-1 oui:bg-[var(--color-border)] oui:forced-colors:bg-[CanvasText]" />
        <span className="oui:text-xs oui:font-medium oui:text-[var(--color-fg-subtle)]">
          {label}
        </span>
        <span className="oui:h-px oui:flex-1 oui:bg-[var(--color-border)] oui:forced-colors:bg-[CanvasText]" />
      </div>
    );
  }

  return (
    <div
      role="separator"
      aria-orientation={orientation}
      {...props}
      className={cn(
        'oui:shrink-0 oui:bg-[var(--color-border)] oui:forced-colors:bg-[CanvasText]',
        orientation === 'horizontal' ? 'oui:h-px oui:w-full' : 'oui:h-full oui:w-px',
        className,
      )}
    />
  );
}
