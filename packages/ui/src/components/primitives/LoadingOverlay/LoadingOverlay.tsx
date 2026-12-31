import type { ReactNode } from 'react';

import { cn } from '@lib/utils/cn';

import { Spinner } from '../Spinner';

export type LoadingOverlayProps = {
  /** Whether the overlay is shown. */
  visible: boolean;
  /** Optional text shown beneath the spinner. */
  label?: ReactNode;
  /** Blur the underlying content instead of dimming it. */
  blur?: boolean;
  /** Spinner size. Defaults to `'md'`. */
  spinnerSize?: 'sm' | 'md' | 'lg';
  /** Extra classes for the overlay container. */
  className?: string;
  /**
   * When provided, wraps the children in a positioned container and overlays
   * them. When omitted, renders only the overlay (parent must be `relative`).
   */
  children?: ReactNode;
};

/**
 * Contained async overlay for panels, forms, and tables. It traps nothing and
 * owns no data — drive `visible` from the caller's async state.
 */
export function LoadingOverlay({
  visible,
  label,
  blur,
  spinnerSize = 'md',
  className,
  children,
}: LoadingOverlayProps) {
  const overlay = visible ? (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'oui:absolute oui:inset-0 oui:z-10 oui:flex oui:flex-col oui:items-center oui:justify-center oui:gap-2',
        'oui:bg-[var(--color-bg-base)]/70',
        blur && 'oui:backdrop-blur-sm',
        'oui:transition-opacity oui:duration-[var(--motion-fast)]',
        className,
      )}
    >
      <Spinner size={spinnerSize} {...(typeof label === 'string' ? { label } : {})} />
      {label ? (
        <span className="oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]">
          {label}
        </span>
      ) : null}
    </div>
  ) : null;

  if (children === undefined) return overlay;

  return (
    <div className="oui:relative oui:min-w-0" aria-busy={visible}>
      <div className={cn(visible && blur && 'oui:pointer-events-none oui:select-none')}>
        {children}
      </div>
      {overlay}
    </div>
  );
}
