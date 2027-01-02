import { useMessages } from '@lib/i18n/context';
import { sparklineText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { useId } from 'react';

import { barHeights } from './barHeights';

export type SparklineProps = {
  /** Series values to plot. The line goes on past `NaN`, for a missing value. */
  data: number[];
  /** Render as a line or as bars. */
  variant?: 'line' | 'bars';
  /** Width in pixels. */
  width?: number;
  /** Height in pixels. */
  height?: number;
  /** Stroke/bar colour. */
  color?: string;
  /** Fill the area under a line sparkline. */
  fill?: boolean;
  /** Accessible description of the trend. */
  'aria-label'?: string;
  className?: string;
};

function linePath(data: number[], width: number, height: number, pad = 2): string {
  const known = data.filter(Number.isFinite);
  const min = Math.min(...known);
  const max = Math.max(...known);
  const span = max - min || 1;
  // A line needs two points: a single value is a level line.
  const points = data.length === 1 ? [data[0]!, data[0]!] : data;
  const stepX = (width - pad * 2) / (points.length - 1);
  return points
    .map((v, i) => [v, pad + i * stepX] as const)
    .filter(([v]) => Number.isFinite(v))
    .map(([v, x], i) => {
      const y = pad + (1 - (v - min) / span) * (height - pad * 2);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

export function Sparkline({
  data,
  variant = 'line',
  width = 120,
  height = 32,
  color = 'var(--color-accent)',
  fill = false,
  'aria-label': ariaLabel,
  className,
}: SparklineProps) {
  const t = useMessages('sparkline', sparklineText);
  const gradientId = useId();

  if (!data.some(Number.isFinite)) return null;

  if (variant === 'bars') {
    const max = Math.max(...data.filter(Number.isFinite));
    const heights = barHeights(data);
    return (
      <div
        className={cn('oui:flex oui:items-end oui:gap-0.5', className)}
        style={{ width, height }}
        role="img"
        aria-label={ariaLabel ?? t.label}
      >
        {data.map((v, i) => (
          <div
            // eslint-disable-next-line react/no-array-index-key -- static series, order is identity
            key={i}
            className="oui:min-w-[3px] oui:flex-1 oui:rounded-sm"
            style={{
              height: `${Math.max(heights[i]!, 4)}%`,
              background: v === max ? color : `color-mix(in srgb, ${color} 35%, transparent)`,
            }}
          />
        ))}
      </div>
    );
  }

  const d = linePath(data, width, height);
  // Down from the last point and back below the first, which are not the corners when one is missing.
  const xs = [...d.matchAll(/[ML]([\d.]+)/g)].map((match) => match[1]);
  const areaD = `${d} L${xs.at(-1)},${height - 2} L${xs[0]},${height - 2} Z`;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={ariaLabel ?? t.label}
      className={className}
    >
      {fill ? (
        <>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.3} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={areaD} fill={`url(#${gradientId})`} stroke="none" />
        </>
      ) : null}
      <path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
