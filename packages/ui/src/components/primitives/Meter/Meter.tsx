import { cn } from '@lib/utils/cn';
import { useId, type ReactNode } from 'react';

import type { StatusTone } from '../StatusLabel';

const fillTone: Record<StatusTone, string> = {
  neutral: 'oui:bg-[var(--color-fg-subtle)]',
  success: 'oui:bg-[var(--color-success)]',
  warning: 'oui:bg-[var(--color-warning)]',
  danger: 'oui:bg-[var(--color-danger)]',
  info: 'oui:bg-[var(--color-info)]',
  accent: 'oui:bg-[var(--color-accent)]',
};

export type MeterSegment = {
  value: number;
  tone?: StatusTone;
  label?: string;
};

export type MeterProps = {
  /** Single-value fill. Ignored when `segments` is provided. */
  value?: number;
  /** Upper bound of the scale. Defaults to 100. */
  max?: number;
  /** Multiple stacked segments (e.g. storage by type). */
  segments?: MeterSegment[];
  /** Visible label above the track. */
  label?: ReactNode;
  /** Right-aligned value caption (e.g. "12 of 25 GB"). */
  valueLabel?: ReactNode;
  /** Semantic colour for the single-value fill. */
  tone?: StatusTone;
  /** Track thickness. */
  size?: 'sm' | 'md';
  /** Render a legend of segment labels below the track. */
  showLegend?: boolean;
  className?: string;
  /** Accessible name when no visible `label` is provided. */
  'aria-label'?: string;
};

/**
 * Usage/quota meter for dashboards — single fill or stacked segments. Uses the
 * native `meter` ARIA role so assistive tech reads progress correctly.
 */
export function Meter({
  value = 0,
  max = 100,
  segments,
  label,
  valueLabel,
  tone = 'accent',
  size = 'md',
  showLegend = false,
  className,
  'aria-label': ariaLabel,
}: MeterProps) {
  const total = segments ? segments.reduce((sum, segment) => sum + segment.value, 0) : value;
  const shownTotal = total || 0;
  const safeMax = max > 0 ? max : 1;
  const percent = (part: number) => `${Math.min(Math.max(((part || 0) / safeMax) * 100, 0), 100)}%`;
  const trackHeight = size === 'sm' ? 'oui:h-1.5' : 'oui:h-2.5';
  const labelId = useId();
  const hasVisibleLabel = Boolean(label);
  const fallbackLabel = ariaLabel ?? (typeof valueLabel === 'string' ? valueLabel : undefined);

  return (
    <div
      className={cn('oui:flex oui:flex-col oui:gap-1.5 oui:[print-color-adjust:exact]', className)}
    >
      {label || valueLabel ? (
        <div className="oui:flex oui:items-baseline oui:justify-between oui:gap-2 oui:text-sm">
          {label ? (
            <span
              id={labelId}
              className="oui:min-w-0 oui:font-medium oui:text-[var(--color-fg-base)]"
            >
              {label}
            </span>
          ) : null}
          {valueLabel ? (
            <span className="oui:text-xs oui:text-[var(--color-fg-muted)]">{valueLabel}</span>
          ) : null}
        </div>
      ) : null}

      <div
        role="meter"
        // Without the noise of sums such as 0.1 + 0.2.
        aria-valuenow={Number(Math.min(Math.max(shownTotal, 0), safeMax).toFixed(4))}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuetext={typeof valueLabel === 'string' ? valueLabel : undefined}
        {...(hasVisibleLabel
          ? { 'aria-labelledby': labelId }
          : fallbackLabel
            ? { 'aria-label': fallbackLabel }
            : {})}
        className={cn(
          'oui:flex oui:w-full oui:overflow-hidden oui:rounded-full oui:bg-[var(--color-bg-muted)]',
          trackHeight,
        )}
      >
        {segments ? (
          segments.map((segment, index) => (
            <span
              // eslint-disable-next-line react/no-array-index-key -- segment order is caller-controlled and stable
              key={index}
              className={cn(
                'oui:h-full oui:transition-[width] oui:duration-[var(--motion-base)]',
                fillTone[segment.tone ?? 'accent'],
              )}
              style={{ width: percent(segment.value) }}
            />
          ))
        ) : (
          <span
            className={cn(
              'oui:h-full oui:rounded-full oui:transition-[width] oui:duration-[var(--motion-base)]',
              fillTone[tone],
            )}
            style={{ width: percent(value) }}
          />
        )}
      </div>

      {showLegend && segments ? (
        <div className="oui:flex oui:flex-wrap oui:gap-x-4 oui:gap-y-1 oui:pt-0.5">
          {segments.map((segment, index) => (
            <span
              // eslint-disable-next-line react/no-array-index-key -- legend mirrors stable segment order
              key={index}
              className="oui:inline-flex oui:items-center oui:gap-1.5 oui:text-xs oui:text-[var(--color-fg-muted)]"
            >
              <span
                className={cn('oui:size-2 oui:rounded-full', fillTone[segment.tone ?? 'accent'])}
              />
              {segment.label}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}
