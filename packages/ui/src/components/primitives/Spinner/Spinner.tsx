import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { cva, type VariantProps } from 'class-variance-authority';
import { type ComponentPropsWithoutRef } from 'react';

const spinnerVariants = cva(
  'oui:inline-block oui:animate-spin oui:rounded-full oui:border-2 oui:border-current oui:border-t-transparent',
  {
    variants: {
      size: {
        xs: 'oui:size-3',
        sm: 'oui:size-4',
        md: 'oui:size-5',
        lg: 'oui:size-7',
        xl: 'oui:size-9',
      },
    },
    defaultVariants: { size: 'md' },
  },
);

export type SpinnerProps = ComponentPropsWithoutRef<'span'> &
  VariantProps<typeof spinnerVariants> & {
    /** Accessible status label announced to screen readers. Defaults to "Loading…". */
    label?: string;
  };

export function Spinner({ className, size, label: labelProp, ...props }: SpinnerProps) {
  const t = useMessages('common', commonText);
  const label = labelProp ?? t.loading;
  return (
    <span role="status" aria-label={label} {...props}>
      <span
        aria-hidden="true"
        className={cn(spinnerVariants({ size }), 'oui:text-[var(--color-accent)]', className)}
      />
    </span>
  );
}
