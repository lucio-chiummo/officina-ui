import { cn } from '@lib/utils/cn';
import { type ComponentPropsWithoutRef } from 'react';

const positions = {
  fixed: 'oui:fixed oui:inset-x-0 oui:top-0 oui:z-40',
  sticky: 'oui:sticky oui:top-0 oui:z-30',
  static: 'oui:relative',
} as const;

const tones = {
  base: 'oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-base)]',
  subtle:
    'oui:border-[var(--color-border-subtle)] oui:bg-[var(--color-bg-subtle)] oui:text-[var(--color-fg-base)]',
  accent:
    'oui:border-[var(--color-accent-hover)] oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)]',
} as const;

export type AppBarProps = ComponentPropsWithoutRef<'header'> & {
  /** CSS positioning (e.g. static, sticky, fixed). */
  position?: keyof typeof positions;
  /** Background/foreground colour scheme. */
  tone?: keyof typeof tones;
};

export function AppBar({ className, position = 'static', tone = 'base', ...props }: AppBarProps) {
  return (
    <header
      {...props}
      className={cn(
        'oui:flex oui:min-h-14 oui:min-w-0 oui:items-center oui:gap-3 oui:border-b oui:px-4 oui:shadow-[var(--shadow-xs)]',
        positions[position],
        tones[tone],
        className,
      )}
    />
  );
}

export function AppBarTitle({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div
      {...props}
      className={cn(
        'oui:min-w-0 oui:flex-1 oui:truncate oui:text-sm oui:font-semibold oui:tracking-tight',
        className,
      )}
    />
  );
}

export function AppBarSection({ className, ...props }: ComponentPropsWithoutRef<'div'>) {
  return (
    <div {...props} className={cn('oui:flex oui:shrink-0 oui:items-center oui:gap-2', className)} />
  );
}
