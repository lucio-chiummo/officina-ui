import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { useDismissed } from '@lib/useDismissed';
import { cn } from '@lib/utils/cn';
import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, AlertTriangle, CheckCircle, Info, X } from 'lucide-react';
import { type ComponentPropsWithoutRef } from 'react';

const alertVariants = cva(
  'oui:flex oui:gap-3 oui:rounded-md oui:border oui:px-3.5 oui:py-3 oui:text-sm',
  {
    variants: {
      variant: {
        info: 'oui:border-[var(--color-info-muted)] oui:bg-[var(--color-info-subtle)] oui:text-[var(--color-info-fg)]',
        success:
          'oui:border-[var(--color-success-muted)] oui:bg-[var(--color-success-subtle)] oui:text-[var(--color-success-fg)]',
        warning:
          'oui:border-[var(--color-warning-muted)] oui:bg-[var(--color-warning-subtle)] oui:text-[var(--color-warning-fg)]',
        danger:
          'oui:border-[var(--color-danger-muted)] oui:bg-[var(--color-danger-subtle)] oui:text-[var(--color-danger-fg)]',
      },
    },
    defaultVariants: { variant: 'info' },
  },
);

const ICONS = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  danger: AlertCircle,
};

export type AlertProps = ComponentPropsWithoutRef<'div'> &
  VariantProps<typeof alertVariants> & {
    /** Bold heading shown above the message. */
    title?: string;
    /** Show a close button that hides the alert, until it has another message. Changed numbers, as in a
     * countdown, are not another message. */
    dismissible?: boolean;
  };

export function Alert({
  className,
  variant = 'info',
  title,
  dismissible,
  children,
  ...props
}: AlertProps) {
  const t = useMessages('common', commonText);
  const [dismissed, setDismissed] = useDismissed(variant, title, children);
  if (dismissed) return null;

  const Icon = ICONS[variant ?? 'info'];

  return (
    <div role="alert" {...props} className={cn(alertVariants({ variant }), className)}>
      <Icon className="oui:mt-0.5 oui:size-4 oui:shrink-0" aria-hidden="true" />
      <div className="oui:min-w-0 oui:flex-1">
        {title && <p className="oui:mb-0.5 oui:font-semibold">{title}</p>}
        {children && <div className="oui:text-[0.8rem] oui:opacity-90">{children}</div>}
      </div>
      {dismissible && (
        <button
          type="button"
          onClick={setDismissed}
          aria-label={t.dismiss}
          className="oui:shrink-0 oui:opacity-70 oui:transition-opacity oui:hover:opacity-100 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
        >
          <X className="oui:size-3.5" />
        </button>
      )}
    </div>
  );
}
