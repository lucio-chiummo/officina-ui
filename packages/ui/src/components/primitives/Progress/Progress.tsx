import { useMessages } from '@lib/i18n/context';
import { progressText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { cva, type VariantProps } from 'class-variance-authority';

const trackVariants = cva(
  'oui:w-full oui:rounded-full oui:bg-[var(--color-bg-muted)] oui:overflow-hidden oui:forced-colors:outline-1 oui:forced-colors:outline-[CanvasText]',
  {
    variants: {
      size: {
        xs: 'oui:h-1',
        sm: 'oui:h-1.5',
        md: 'oui:h-2',
        lg: 'oui:h-3',
      },
    },
    defaultVariants: { size: 'md' },
  },
);

const fillVariants = cva(
  'oui:h-full oui:rounded-full oui:transition-[width] oui:duration-[var(--duration-slow)] oui:forced-colors:bg-[Highlight]',
  {
    variants: {
      variant: {
        accent: 'oui:bg-[var(--color-accent)]',
        success: 'oui:bg-[var(--color-success)]',
        warning: 'oui:bg-[var(--color-warning)]',
        danger: 'oui:bg-[var(--color-danger)]',
      },
    },
    defaultVariants: { variant: 'accent' },
  },
);

export type ProgressProps = VariantProps<typeof trackVariants> &
  VariantProps<typeof fillVariants> & {
    /** Current progress value, from 0 to `max`. */
    value: number;
    /** Maximum value. Defaults to 100. */
    max?: number;
    /** Visible label rendered above the track. */
    label?: string;
    /** Accessible name when no visible `label` is provided. */
    ariaLabel?: string;
    /** Show the numeric percentage beside the label. */
    showValue?: boolean;
    className?: string;
  };

export function Progress({
  value: valueProp,
  max = 100,
  size,
  variant,
  label,
  ariaLabel,
  showValue,
  className,
}: ProgressProps) {
  // 0 of 0 is NaN, as when nothing has loaded yet.
  const value = valueProp || 0;
  const t = useMessages('progress', progressText);
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;

  return (
    <div className={cn('oui:w-full', className)}>
      {(label || showValue) && (
        <div className="oui:mb-1.5 oui:flex oui:items-center oui:justify-between oui:gap-2">
          {label && (
            <span className="oui:min-w-0 oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]">
              {label}
            </span>
          )}
          {showValue && (
            <span className="oui:text-xs oui:font-semibold oui:text-[var(--color-fg-base)]">
              {Math.round(pct)}%
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={Math.min(max, Math.max(0, value))}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={ariaLabel ?? label ?? t.label}
        className={trackVariants({ size })}
      >
        <div className={fillVariants({ variant })} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
