import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { useDismissed } from '@lib/useDismissed';
import { cn } from '@lib/utils/cn';
import { AlertCircle, AlertTriangle, CheckCircle, Info, X } from 'lucide-react';
import { type ComponentPropsWithoutRef, type ReactNode } from 'react';

export type InlineNoticeTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';

const toneClass: Record<InlineNoticeTone, string> = {
  info: 'oui:text-[var(--color-info-fg)]',
  success: 'oui:text-[var(--color-success-fg)]',
  warning: 'oui:text-[var(--color-warning-fg)]',
  danger: 'oui:text-[var(--color-danger-fg)]',
  neutral: 'oui:text-[var(--color-fg-muted)]',
};

const ICONS: Record<InlineNoticeTone, typeof Info | null> = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  danger: AlertCircle,
  neutral: null,
};

export type InlineNoticeProps = Omit<ComponentPropsWithoutRef<'div'>, 'title'> & {
  /** Semantic tone driving color and default icon. Defaults to `'info'`. */
  tone?: InlineNoticeTone;
  /** Leading icon override; falls back to a tone-based default. */
  icon?: ReactNode;
  /** Trailing action node (e.g. a small Button or Link). */
  action?: ReactNode;
  /** Show a dismiss button. */
  dismissible?: boolean;
  /** Called when the dismiss button is clicked. */
  onDismiss?: () => void;
};

/**
 * Compact single-row feedback for forms and settings panels — lighter than
 * {@link Alert}. No border or fill by default, just toned text + icon.
 */
export function InlineNotice({
  tone = 'info',
  icon,
  action,
  dismissible,
  onDismiss,
  className,
  children,
  ...props
}: InlineNoticeProps) {
  const t = useMessages('common', commonText);
  const [dismissed, setDismissed] = useDismissed(tone, children);
  if (dismissed) return null;

  const Icon = ICONS[tone];
  const showIcon = icon !== undefined ? icon : Icon ? <Icon className="oui:size-4" /> : null;

  return (
    <div
      {...props}
      className={cn(
        'oui:flex oui:items-center oui:gap-2 oui:text-xs oui:leading-5',
        toneClass[tone],
        className,
      )}
    >
      {showIcon ? (
        <span
          aria-hidden="true"
          className="oui:inline-flex oui:shrink-0 oui:items-center oui:[&>svg]:size-4"
        >
          {showIcon}
        </span>
      ) : null}
      {/* The action goes below a text that would get too narrow next to it. */}
      <span className="oui:flex oui:min-w-0 oui:flex-1 oui:flex-wrap oui:items-center oui:gap-2">
        <span className="oui:min-w-0 oui:flex-1 oui:basis-32">{children}</span>
        {action ? <span className="oui:max-w-full oui:shrink-0">{action}</span> : null}
      </span>
      {dismissible ? (
        <button
          type="button"
          aria-label={t.dismiss}
          onClick={() => {
            setDismissed();
            onDismiss?.();
          }}
          className="oui:shrink-0 oui:rounded oui:opacity-70 oui:transition-opacity oui:hover:opacity-100 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
        >
          <X className="oui:size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
