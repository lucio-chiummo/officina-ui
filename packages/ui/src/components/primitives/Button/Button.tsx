import { cn } from '@lib/utils/cn';
import { type VariantProps } from 'class-variance-authority';
import { forwardRef, type ComponentPropsWithoutRef } from 'react';

import { buttonVariants } from './buttonVariants';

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
