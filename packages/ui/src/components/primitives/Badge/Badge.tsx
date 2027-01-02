import { cn } from '@lib/utils/cn';
import { cva, type VariantProps } from 'class-variance-authority';
import { type ComponentPropsWithoutRef } from 'react';

const badgeVariants = cva(
  'oui:inline-flex oui:items-center oui:gap-1 oui:rounded-full oui:font-semibold',
  {
    variants: {
      variant: {
        neutral: 'oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-base)]',
        success:
          'oui:bg-[var(--color-success-subtle)] oui:text-[var(--color-success-fg)] oui:dark:bg-[var(--color-success-subtle)] oui:dark:text-[var(--color-success-fg)]',
        warning:
          'oui:bg-[var(--color-warning-subtle)] oui:text-[var(--color-warning-fg)] oui:dark:bg-[var(--color-warning-subtle)] oui:dark:text-[var(--color-warning-fg)]',
        danger:
          'oui:bg-[var(--color-danger-subtle)] oui:text-[var(--color-danger-fg)] oui:dark:bg-[var(--color-danger-subtle)] oui:dark:text-[var(--color-danger-fg)]',
        info: 'oui:bg-[var(--color-info-subtle)] oui:text-[var(--color-info-fg)] oui:dark:bg-[var(--color-info-subtle)] oui:dark:text-[var(--color-info-fg)]',
        accent: 'oui:bg-[var(--color-accent-muted)] oui:text-[var(--color-accent-fg)]',
      },
      size: {
        sm: 'oui:px-2 oui:py-0.5 oui:text-[0.625rem]',
        md: 'oui:px-2.5 oui:py-0.5 oui:text-xs',
      },
    },
    defaultVariants: { variant: 'neutral', size: 'md' },
  },
);

export type BadgeProps = ComponentPropsWithoutRef<'span'> &
  Omit<VariantProps<typeof badgeVariants>, 'variant'> & {
    /** Semantic colour. `error` is accepted as an alias of `danger`. */
    variant?: VariantProps<typeof badgeVariants>['variant'] | 'error';
    /** Render a leading status dot in the current colour. */
    dot?: boolean;
    /** Alias of `variant`, kept for ergonomic status labelling. */
    tone?: VariantProps<typeof badgeVariants>['variant'] | 'error';
  };

export function Badge({ className, variant, tone, size, dot, children, ...props }: BadgeProps) {
  const requestedVariant = variant ?? tone;
  const resolvedVariant = requestedVariant === 'error' ? 'danger' : requestedVariant;
  return (
    <span {...props} className={cn(badgeVariants({ variant: resolvedVariant, size }), className)}>
      {dot ? (
        <span aria-hidden="true" className="oui:size-1.5 oui:rounded-full oui:bg-current" />
      ) : null}
      {children}
    </span>
  );
}
