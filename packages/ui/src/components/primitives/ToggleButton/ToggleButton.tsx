import { cn } from '@lib/utils/cn';
import { forwardRef } from 'react';

import { Button, type ButtonProps } from '../Button';

export type ToggleButtonProps = Omit<ButtonProps, 'onClick'> & {
  /** Whether the toggle is currently pressed/active. */
  pressed: boolean;
  /** Called with the next pressed state when toggled. */
  onPressedChange: (pressed: boolean) => void;
};

export const ToggleButton = forwardRef<HTMLButtonElement, ToggleButtonProps>(function ToggleButton(
  { pressed, onPressedChange, className, variant = 'ghost', ...props },
  ref,
) {
  return (
    <Button
      {...props}
      ref={ref}
      variant={variant}
      aria-pressed={pressed}
      onClick={() => onPressedChange(!pressed)}
      className={cn(
        pressed &&
          'oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)] oui:hover:bg-[var(--color-accent-hover)]',
        className,
      )}
    />
  );
});
