import { cn } from '@lib/utils/cn';
import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

const buttonVariants = cva(
  [
    'oui:inline-flex oui:items-center oui:justify-center oui:gap-2 oui:rounded-md oui:font-semibold',
    'oui:whitespace-nowrap oui:transition-[background-color,border-color,color,box-shadow,transform,opacity] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
    'oui:focus-visible:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:ring-offset-2',
    'oui:active:scale-[0.985] oui:disabled:cursor-not-allowed oui:disabled:opacity-45',
  ],
  {
    variants: {
      variant: {
        primary: [
          'oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)] oui:border oui:border-[var(--color-accent-hover)]',
          'oui:hover:bg-[var(--color-accent-hover)]',
        ],
        secondary: [
          'oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-base)] oui:border oui:border-[var(--color-border)]',
          'oui:hover:bg-[var(--color-bg-muted)]',
        ],
        outline: [
          'oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-base)] oui:border oui:border-[var(--color-border)]',
          'oui:hover:bg-[var(--color-bg-muted)]',
        ],
        ghost: [
          'oui:bg-transparent oui:text-[var(--color-fg-base)] oui:border oui:border-transparent',
          'oui:hover:bg-[var(--color-bg-muted)]',
        ],
        soft: [
          'oui:bg-[var(--color-accent-muted)] oui:text-[var(--color-accent-fg)] oui:border oui:border-transparent',
          'oui:hover:bg-[var(--color-accent-subtle)]',
        ],
        danger: [
          'oui:bg-[var(--color-danger)] oui:text-[var(--color-danger-contrast)] oui:border oui:border-[var(--color-danger-hover)]',
          'oui:hover:bg-[var(--color-danger-hover)]',
        ],
        success: [
          'oui:bg-[var(--color-success)] oui:text-[var(--color-success-contrast)] oui:border oui:border-[var(--color-success-hover)]',
          'oui:hover:bg-[var(--color-success-hover)]',
        ],
      },
      size: {
        xs: 'oui:h-7 oui:px-2.5 oui:text-xs',
        sm: 'oui:h-8 oui:px-3 oui:text-xs',
        md: 'oui:h-9 oui:px-3.5 oui:text-sm',
        lg: 'oui:h-11 oui:px-5 oui:text-sm',
        icon: 'oui:size-9',
        'icon-sm': 'oui:size-7',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export type ButtonProps = ComponentPropsWithoutRef<'button'> &
  VariantProps<typeof buttonVariants> & {
    /** Show a loading spinner and disable the button while an action is in flight. */
    isLoading?: boolean;
  };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, isLoading, disabled, children, type = 'button', ...rest },
  ref,
) {
  const resolvedSize = size ?? 'md';
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      data-density-control="button"
      data-density-size={resolvedSize}
      {...rest}
      className={cn(buttonVariants({ variant, size: resolvedSize }), className)}
    >
      {isLoading ? (
        <span
          aria-hidden="true"
          className="oui:size-4 oui:animate-spin oui:rounded-full oui:border-2 oui:border-current oui:border-t-transparent"
        />
      ) : null}
      {children}
    </button>
  );
});
