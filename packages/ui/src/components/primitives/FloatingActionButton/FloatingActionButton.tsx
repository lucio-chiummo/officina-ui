import { cn } from '@lib/utils/cn';
import { Button, type ButtonProps } from '@primitives/Button';
import { forwardRef } from 'react';

export type FloatingActionButtonProps = ButtonProps & {
  /** Fixed corner the button is anchored to. */
  placement?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
};

const placementMap = {
  'bottom-right': 'oui:bottom-6 oui:right-6',
  'bottom-left': 'oui:bottom-6 oui:left-6',
  'top-right': 'oui:right-6 oui:top-6',
  'top-left': 'oui:left-6 oui:top-6',
};

export const FloatingActionButton = forwardRef<HTMLButtonElement, FloatingActionButtonProps>(
  function FloatingActionButton(
    { placement = 'bottom-right', className, size = 'icon', ...props },
    ref,
  ) {
    return (
      <Button
        ref={ref}
        size={size}
        {...props}
        className={cn(
          'oui:fixed oui:z-40 oui:rounded-full oui:shadow-[var(--shadow-lg)]',
          placementMap[placement],
          className,
        )}
      />
    );
  },
);
