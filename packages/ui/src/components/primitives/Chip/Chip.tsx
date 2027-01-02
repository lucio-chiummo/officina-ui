import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { X } from 'lucide-react';
import { forwardRef, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode } from 'react';

type ChipTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
type ChipVariant = 'solid' | 'soft' | 'outline';

export type ChipProps = {
  /** Chip label content. */
  children: ReactNode;
  /** Optional leading icon. */
  icon?: ReactNode;
  /** When provided, renders a remove (×) button that calls this handler. */
  onRemove?: () => void;
  /** Semantic colour. */
  tone?: ChipTone;
  /** Chip size. */
  size?: 'sm' | 'md';
  /** Fill style: solid, soft, or outline. */
  variant?: ChipVariant;
  /** Render as a button (clickable/selectable) rather than a static span. */
  interactive?: boolean;
  /** Accessible label for the remove button. */
  removeLabel?: string;
} & (HTMLAttributes<HTMLSpanElement> | ButtonHTMLAttributes<HTMLButtonElement>);

const toneClasses: Record<ChipTone, Record<ChipVariant, string>> = {
  neutral: {
    solid: 'oui:bg-[var(--color-fg-base)] oui:text-[var(--color-bg-base)]',
    soft: 'oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-base)]',
    outline: 'oui:border-[var(--color-border)] oui:text-[var(--color-fg-base)]',
  },
  info: {
    solid: 'oui:bg-[var(--color-info)] oui:text-[var(--color-info-contrast)]',
    soft: 'oui:bg-[var(--color-info-muted)] oui:text-[var(--color-info-fg)]',
    outline: 'oui:border-[var(--color-info)] oui:text-[var(--color-info-fg)]',
  },
  success: {
    solid: 'oui:bg-[var(--color-success)] oui:text-[var(--color-success-contrast)]',
    soft: 'oui:bg-[var(--color-success-muted)] oui:text-[var(--color-success-fg)]',
    outline: 'oui:border-[var(--color-success)] oui:text-[var(--color-success-fg)]',
  },
  warning: {
    solid: 'oui:bg-[var(--color-warning)] oui:text-[var(--color-warning-contrast)]',
    soft: 'oui:bg-[var(--color-warning-muted)] oui:text-[var(--color-warning-fg)]',
    outline: 'oui:border-[var(--color-warning)] oui:text-[var(--color-warning-fg)]',
  },
  danger: {
    solid: 'oui:bg-[var(--color-danger)] oui:text-[var(--color-danger-contrast)]',
    soft: 'oui:bg-[var(--color-danger-muted)] oui:text-[var(--color-danger-fg)]',
    outline: 'oui:border-[var(--color-danger)] oui:text-[var(--color-danger-fg)]',
  },
};

export const Chip = forwardRef<HTMLSpanElement | HTMLButtonElement, ChipProps>(function Chip(
  {
    children,
    icon,
    onRemove,
    tone = 'neutral',
    size = 'md',
    variant = 'soft',
    interactive,
    removeLabel: removeLabelProp,
    className,
    ...props
  },
  ref,
) {
  const t = useMessages('common', commonText);
  const removeLabel = removeLabelProp ?? t.remove;
  const classes = cn(
    'oui:inline-flex oui:max-w-full oui:items-center oui:gap-1.5 oui:rounded-[var(--radius-full)] oui:border oui:border-transparent oui:font-medium',
    size === 'sm' ? 'oui:h-6 oui:px-2 oui:text-xs' : 'oui:h-7 oui:px-2.5 oui:text-sm',
    toneClasses[tone][variant],
    variant === 'outline' && 'oui:bg-transparent',
    (interactive || onRemove) &&
      'oui:transition-[background-color,color,border-color,box-shadow,transform] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:active:scale-[0.985] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none',
    className,
  );
  const label = (
    <>
      {icon ? (
        <span className="oui:inline-flex oui:size-3.5 oui:shrink-0 oui:items-center oui:justify-center oui:[&>svg]:size-3.5">
          {icon}
        </span>
      ) : null}
      <span className="oui:truncate">{children}</span>
    </>
  );
  const removeButton = onRemove ? (
    <button
      type="button"
      aria-label={removeLabel}
      onClick={onRemove}
      className="oui:-me-1 oui:inline-flex oui:size-4 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-full oui:transition-colors oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-black/10 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
    >
      <X className="oui:size-3" />
    </button>
  ) : null;
  if (interactive && removeButton) {
    // Side by side: a button cannot hold another one.
    return (
      <span className={classes}>
        <button
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          className="oui:inline-flex oui:h-full oui:min-w-0 oui:items-center oui:gap-1.5 oui:rounded-[var(--radius-full)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
          {...props}
        >
          {label}
        </button>
        {removeButton}
      </span>
    );
  }
  return interactive ? (
    <button ref={ref as React.Ref<HTMLButtonElement>} type="button" className={classes} {...props}>
      {label}
    </button>
  ) : (
    <span ref={ref} className={classes} {...props}>
      {label}
      {removeButton}
    </span>
  );
});
