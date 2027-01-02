import { cn } from '@lib/utils/cn';
import { TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { type ReactNode } from 'react';

import { barHeights } from '../Sparkline/barHeights';

export type StatCardProps = {
  /** Metric name shown above the value. */
  label: string;
  /** Primary metric value. */
  value: string | number;
  /** Percentage change; sign drives the up/down colour and arrow. */
  delta?: number;
  /** Caption beside the delta (e.g. "vs last month"). */
  deltaLabel?: string;
  /** Muted helper text under the value. */
  hint?: string;
  /** Leading icon. */
  icon?: ReactNode;
  /** Series rendered as an inline trend sparkline. */
  sparkline?: number[];
  className?: string;
};

function Sparkline({ data }: { data: number[] }) {
  const max = Math.max(...data);
  const heights = barHeights(data);
  return (
    <div
      className="oui:mt-2 oui:flex oui:h-8 oui:items-end oui:gap-0.5 oui:[print-color-adjust:exact]"
      aria-hidden="true"
    >
      {data.map((v, i) => (
        <div
          // eslint-disable-next-line react/no-array-index-key -- static series, order is identity
          key={i}
          className={cn(
            'oui:w-1.5 oui:rounded-sm oui:transition-[height]',
            v === max ? 'oui:bg-[var(--color-accent)]' : 'oui:bg-[var(--color-accent)]/35',
          )}
          style={{ height: `${heights[i]!}%` }}
        />
      ))}
    </div>
  );
}

export function StatCard({
  label,
  value,
  delta,
  deltaLabel,
  hint,
  icon,
  sparkline,
  className,
}: StatCardProps) {
  const isUp = delta != null && delta > 0;
  const isDown = delta != null && delta < 0;

  return (
    <div
      className={cn(
        'oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-4',
        'oui:shadow-[var(--shadow-sm)]',
        className,
      )}
    >
      <div className="oui:flex oui:items-start oui:justify-between oui:gap-2">
        <p className="oui:min-w-0 oui:text-[0.625rem] oui:font-semibold oui:tracking-wider oui:text-[var(--color-fg-subtle)] oui:uppercase">
          {label}
        </p>
        {icon && <span className="oui:shrink-0 oui:text-[var(--color-fg-subtle)]">{icon}</span>}
      </div>

      <p className="oui:mt-1 oui:text-[1.625rem] oui:leading-none oui:font-bold oui:tracking-tight oui:text-[var(--color-fg-base)]">
        {value}
      </p>

      {delta != null && (
        <div className="oui:mt-1.5 oui:flex oui:items-center oui:gap-1">
          {isUp && <TrendingUp className="oui:size-3 oui:text-[var(--color-success)]" />}
          {isDown && <TrendingDown className="oui:size-3 oui:text-[var(--color-danger)]" />}
          {!isUp && !isDown && <Minus className="oui:size-3 oui:text-[var(--color-fg-subtle)]" />}
          <span
            className={cn(
              'oui:text-[0.6875rem] oui:font-semibold',
              isUp && 'oui:text-[var(--color-success)]',
              isDown && 'oui:text-[var(--color-danger)]',
              !isUp && !isDown && 'oui:text-[var(--color-fg-subtle)]',
            )}
          >
            {isUp ? '+' : ''}
            {delta}%
          </span>
          {deltaLabel && (
            <span className="oui:text-[0.6875rem] oui:text-[var(--color-fg-subtle)]">
              {deltaLabel}
            </span>
          )}
        </div>
      )}

      {hint && (
        <p className="oui:mt-1 oui:text-[0.6875rem] oui:text-[var(--color-fg-subtle)]">{hint}</p>
      )}

      {sparkline && <Sparkline data={sparkline} />}
    </div>
  );
}
