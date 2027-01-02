import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cn } from '@lib/utils/cn';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info' | 'accent';

const dotTone: Record<StatusTone, string> = {
  neutral: 'oui:bg-[var(--color-fg-subtle)]',
  success: 'oui:bg-[var(--color-success)]',
  warning: 'oui:bg-[var(--color-warning)]',
  danger: 'oui:bg-[var(--color-danger)]',
  info: 'oui:bg-[var(--color-info)]',
  accent: 'oui:bg-[var(--color-accent)]',
};

const softTone: Record<StatusTone, string> = {
  neutral: 'oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-base)]',
  success: 'oui:bg-[var(--color-success-subtle)] oui:text-[var(--color-success-fg)]',
  warning: 'oui:bg-[var(--color-warning-subtle)] oui:text-[var(--color-warning-fg)]',
  danger: 'oui:bg-[var(--color-danger-subtle)] oui:text-[var(--color-danger-fg)]',
  info: 'oui:bg-[var(--color-info-subtle)] oui:text-[var(--color-info-fg)]',
  accent: 'oui:bg-[var(--color-accent-muted)] oui:text-[var(--color-accent-fg)]',
};

export type StatusDotProps = ComponentPropsWithoutRef<'span'> & {
  /** Semantic colour of the dot. */
  tone?: StatusTone;
  /** Pulse a ring four times to signal a live/active state; it stays still for people who ask for less motion. */
  pulse?: boolean;
};

export function StatusDot({ tone = 'neutral', pulse, className, ...props }: StatusDotProps) {
  return (
    <span
      className={cn(
        'oui:relative oui:inline-flex oui:size-2 oui:shrink-0 oui:[print-color-adjust:exact]',
        className,
      )}
      {...props}
    >
      {pulse ? (
        <span
          aria-hidden="true"
          className={cn(
            'oui:absolute oui:inline-flex oui:size-full oui:animate-ping oui:rounded-full oui:opacity-60 oui:[animation-iteration-count:4] oui:motion-reduce:animate-none',
            dotTone[tone],
          )}
        />
      ) : null}
      <span
        className={cn('oui:relative oui:inline-flex oui:size-2 oui:rounded-full', dotTone[tone])}
      />
    </span>
  );
}

export type StatusLabelProps = ComponentPropsWithoutRef<'span'> & {
  /** Semantic colour of the label and dot. */
  tone?: StatusTone;
  /** Leading icon; replaces the status dot when set. */
  icon?: ReactNode;
  /** Show a leading status dot. Ignored when `icon` is provided. */
  dot?: boolean;
  /** Pulse a ring on the dot four times; it stays still for people who ask for less motion. */
  pulse?: boolean;
  /** `plain` is dot + text on the surface; `soft` wraps it in a tinted pill. */
  variant?: 'plain' | 'soft';
};

/**
 * Generic status text with a leading dot or icon. Tone is token-driven and
 * intentionally domain-neutral — callers supply the label text.
 */
export function StatusLabel({
  tone = 'neutral',
  icon,
  dot = true,
  pulse,
  variant = 'plain',
  className,
  children,
  ...props
}: StatusLabelProps) {
  return (
    <span
      {...props}
      className={cn(
        'oui:inline-flex oui:items-center oui:gap-1.5 oui:text-xs oui:font-medium oui:whitespace-nowrap',
        variant === 'soft'
          ? cn('oui:rounded-full oui:px-2 oui:py-0.5', softTone[tone])
          : 'oui:text-[var(--color-fg-base)]',
        className,
      )}
    >
      {icon ? (
        <span
          aria-hidden="true"
          className="oui:inline-flex oui:size-3.5 oui:shrink-0 oui:items-center oui:[&>svg]:size-3.5"
        >
          {icon}
        </span>
      ) : dot ? (
        <StatusDot tone={tone} {...(pulse ? { pulse } : {})} />
      ) : null}
      {children}
    </span>
  );
}
