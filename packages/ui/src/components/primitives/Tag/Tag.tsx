import type { ReactNode } from 'react';

import { cn } from '@lib/utils/cn';
import { cva, type VariantProps } from 'class-variance-authority';

const tagVariants = cva(
  'oui:inline-flex oui:items-center oui:rounded-md oui:border oui:px-2 oui:py-0.5 oui:text-xs oui:font-medium',
  {
    variants: {
      tone: {
        default:
          'oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-base)]',
        success:
          'oui:border-[var(--color-success-border)] oui:bg-[var(--color-success-bg)] oui:text-[var(--color-success-fg)]',
        warning:
          'oui:border-[var(--color-warning-border)] oui:bg-[var(--color-warning-bg)] oui:text-[var(--color-warning-fg)]',
        danger:
          'oui:border-[var(--color-danger-border)] oui:bg-[var(--color-danger-bg)] oui:text-[var(--color-danger-fg)]',
      },
    },
    defaultVariants: {
      tone: 'default',
    },
  },
);

export type TagProps = VariantProps<typeof tagVariants> & {
  /** Tag contents (label text or nodes). */
  children: ReactNode;
  className?: string;
};

export function Tag({ children, tone, className }: TagProps) {
  return <span className={cn(tagVariants({ tone }), className)}>{children}</span>;
}
