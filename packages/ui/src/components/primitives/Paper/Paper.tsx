import { cn } from '@lib/utils/cn';
import { cva, type VariantProps } from 'class-variance-authority';
import { type ComponentPropsWithoutRef } from 'react';

const paperVariants = cva(
  'oui:rounded-lg oui:bg-[var(--color-bg-base)] oui:transition-[background-color,border-color,box-shadow] oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]',
  {
    variants: {
      elevation: {
        0: 'oui:shadow-none',
        1: 'oui:shadow-[var(--shadow-xs)]',
        2: 'oui:shadow-[var(--shadow-sm)]',
        3: 'oui:shadow-[var(--shadow-md)]',
      },
      variant: {
        elevated: 'oui:border oui:border-transparent',
        outlined: 'oui:border oui:border-[var(--color-border)]',
        subtle:
          'oui:border oui:border-[var(--color-border-subtle)] oui:bg-[var(--color-bg-subtle)]',
      },
    },
    defaultVariants: {
      elevation: 1,
      variant: 'outlined',
    },
  },
);

export type PaperProps = ComponentPropsWithoutRef<'div'> & VariantProps<typeof paperVariants>;

export function Paper({ className, elevation, variant, ...props }: PaperProps) {
  return <div {...props} className={cn(paperVariants({ elevation, variant }), className)} />;
}
