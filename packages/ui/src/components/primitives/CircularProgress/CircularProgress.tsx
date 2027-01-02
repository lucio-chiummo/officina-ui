import { cn } from '@lib/utils/cn';
import { type ComponentPropsWithoutRef, forwardRef } from 'react';

export type CircularProgressProps = ComponentPropsWithoutRef<'div'> & {
  /** Current progress value, 0 to `max`. */
  value: number;
  /** Maximum value. Defaults to 100. */
  max?: number;
  /** Diameter in pixels. */
  size?: number;
  /** Ring stroke width in pixels. */
  thickness?: number;
  /** Name for screen readers. The center shows the percentage. */
  label?: string;
};

export const CircularProgress = forwardRef<HTMLDivElement, CircularProgressProps>(
  function CircularProgress(
    { value, max = 100, size = 88, thickness = 8, label, className, ...props },
    ref,
  ) {
    // 0 of 0 is NaN, as when nothing has loaded yet.
    const normalized = Math.max(0, Math.min(value || 0, max));
    const radius = (size - thickness) / 2;
    const circumference = 2 * Math.PI * radius;
    const share = max > 0 ? normalized / max : 0;
    const offset = circumference - share * circumference;

    return (
      <div
        ref={ref}
        {...props}
        className={cn(
          'oui:relative oui:inline-grid oui:place-items-center oui:text-[var(--color-fg-base)]',
          className,
        )}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={normalized}
        aria-label={label ?? props['aria-label']}
      >
        <svg width={size} height={size} aria-hidden="true" className="oui:-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--color-bg-muted)"
            strokeWidth={thickness}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth={thickness}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span className="oui:absolute oui:text-sm oui:font-semibold">
          {Math.round(share * 100)}%
        </span>
      </div>
    );
  },
);
