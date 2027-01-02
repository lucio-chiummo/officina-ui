import type { ReactNode } from 'react';

import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from 'lucide-react';

export type BannerProps = {
  /** Semantic colour of the banner. */
  tone: 'info' | 'success' | 'warning' | 'danger';
  /** Bold leading title. */
  title?: string;
  /** Banner message body. */
  children: ReactNode;
  /** Called when the dismiss button is clicked; omit to hide it. */
  onDismiss?: () => void;
  /** Accessible label for the dismiss button. */
  dismissLabel?: string;
  /** Custom leading icon; defaults to a tone-appropriate icon. */
  icon?: ReactNode;
  /** Trailing action buttons. */
  actions?: ReactNode;
  /** Stretch edge-to-edge with no rounded corners. */
  full?: boolean;
  className?: string;
};

const toneClass = {
  info: 'oui:bg-[var(--color-info-muted)] oui:text-[var(--color-info-fg)] oui:border-[var(--color-info)]',
  success:
    'oui:bg-[var(--color-success-muted)] oui:text-[var(--color-success-fg)] oui:border-[var(--color-success)]',
  warning:
    'oui:bg-[var(--color-warning-muted)] oui:text-[var(--color-warning-fg)] oui:border-[var(--color-warning)]',
  danger:
    'oui:bg-[var(--color-danger-muted)] oui:text-[var(--color-danger-fg)] oui:border-[var(--color-danger)]',
};

const icons = {
  info: <Info className="oui:size-4" />,
  success: <CheckCircle2 className="oui:size-4" />,
  warning: <TriangleAlert className="oui:size-4" />,
  danger: <AlertCircle className="oui:size-4" />,
};

export function Banner({
  tone,
  title,
  children,
  onDismiss,
  dismissLabel,
  icon,
  actions,
  full,
  className,
}: BannerProps) {
  const t = useMessages('common', commonText);
  return (
    <div
      className={cn(
        'oui:flex oui:items-start oui:gap-3 oui:border oui:p-3 oui:text-sm',
        full ? 'oui:rounded-none' : 'oui:rounded-[var(--radius-lg)]',
        toneClass[tone],
        className,
      )}
    >
      <span className="oui:mt-0.5 oui:shrink-0">{icon ?? icons[tone]}</span>
      {/* The actions go below a text that would get too narrow next to them. */}
      <div className="oui:flex oui:min-w-0 oui:flex-1 oui:flex-wrap oui:items-start oui:gap-3">
        <div className="oui:min-w-0 oui:flex-1 oui:basis-32">
          {title ? <p className="oui:font-semibold">{title}</p> : null}
          <div>{children}</div>
        </div>
        {actions ? <div className="oui:max-w-full oui:shrink-0">{actions}</div> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          aria-label={dismissLabel ?? t.dismiss}
          onClick={onDismiss}
          className="oui:rounded oui:p-1 oui:hover:bg-black/10 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
        >
          <X className="oui:size-4" />
        </button>
      ) : null}
    </div>
  );
}
