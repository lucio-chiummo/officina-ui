import { cn } from '@lib/utils/cn';
import { forwardRef, type HTMLAttributes } from 'react';

export type SkeletonProps = HTMLAttributes<HTMLDivElement> & {
  /** Shape of the placeholder. */
  variant?: 'rect' | 'circle' | 'text';
  /** Explicit width (px number or CSS length). */
  width?: number | string;
  /** Explicit height (px number or CSS length). */
  height?: number | string;
  /** Number of text lines to render for the `text` variant. */
  lines?: number;
};

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { variant = 'rect', width, height, lines = 1, className, style, ...props },
  ref,
) {
  if (variant === 'text' && lines > 1) {
    return (
      <div
        ref={ref}
        aria-hidden="true"
        className={cn('oui:space-y-2', className)}
        style={style}
        {...props}
      >
        {Array.from({ length: lines }, (_, index) => index + 1).map((lineNumber) => (
          <span
            key={`line-${String(lineNumber)}`}
            className="oui:block oui:h-3 oui:animate-pulse oui:rounded-[var(--radius-sm)] oui:bg-[var(--color-bg-muted)] oui:motion-reduce:animate-none"
            style={{ width: lineNumber === lines ? '70%' : width, height }}
          />
        ))}
      </div>
    );
  }
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(
        'oui:animate-pulse oui:bg-[var(--color-bg-muted)] oui:motion-reduce:animate-none',
        variant === 'circle'
          ? 'oui:rounded-[var(--radius-full)]'
          : 'oui:rounded-[var(--radius-md)]',
        variant === 'text' && 'oui:h-3',
        className,
      )}
      style={{ width, height: height ?? (variant === 'circle' ? width : undefined), ...style }}
      {...props}
    />
  );
});
