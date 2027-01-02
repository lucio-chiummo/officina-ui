import { useCopyToClipboard } from '@hooks/useCopyToClipboard';
import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Check, Copy } from 'lucide-react';
import { useId, type ReactNode } from 'react';

import { IconButton } from '../Button';
import { toast } from '../Toast';

export type CopyFieldProps = {
  /** The exact string written to the clipboard. */
  value: string;
  /** Optional display override (e.g. masked or formatted). Defaults to `value`. */
  displayValue?: ReactNode;
  /** Field label rendered above the value. */
  label?: ReactNode;
  /** Truncate the displayed value with an ellipsis when it overflows. */
  truncate?: boolean;
  /** Render the value in a monospace font. */
  monospace?: boolean;
  /** Control size. Defaults to `'md'`. */
  size?: 'sm' | 'md';
  /** Accessible label for the copy button before copying. */
  copyLabel?: string;
  /** Accessible label/feedback shown right after copying. */
  copiedLabel?: string;
  /** Extra classes for the field wrapper. */
  className?: string;
};

/**
 * Read-only value with an inline copy action, truncation, and a hover tooltip
 * on the copy button. Transport-free — copies via the clipboard API only.
 */
export function CopyField({
  value,
  displayValue,
  label,
  truncate = true,
  monospace = true,
  size = 'md',
  copyLabel: copyLabelProp,
  copiedLabel: copiedLabelProp,
  className,
}: CopyFieldProps) {
  const t = useMessages('common', commonText);
  const copyLabel = copyLabelProp ?? t.copy;
  const copiedLabel = copiedLabelProp ?? t.copied;
  const id = useId();
  const { copied, copy } = useCopyToClipboard(1500);

  return (
    <div className={cn('oui:flex oui:max-w-full oui:min-w-0 oui:flex-col oui:gap-1', className)}>
      {label ? (
        <span
          id={`${id}-label`}
          className="oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]"
        >
          {label}
        </span>
      ) : null}
      <div
        className={cn(
          'oui:flex oui:items-center oui:gap-2 oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)] oui:ps-3',
          size === 'sm' ? 'oui:h-8 oui:pe-1' : 'oui:h-9 oui:pe-1',
        )}
      >
        <span
          title={typeof displayValue === 'string' || displayValue == null ? value : undefined}
          className={cn(
            'oui:min-w-0 oui:flex-1 oui:text-sm oui:text-[var(--color-fg-base)]',
            truncate && 'oui:truncate',
            monospace && 'oui:font-mono oui:text-xs',
          )}
        >
          {displayValue ?? value}
        </span>
        <IconButton
          size="sm"
          variant="ghost"
          id={`${id}-copy`}
          // "Copy API key": a page may have many of these.
          aria-labelledby={
            label && copyLabelProp === undefined ? `${id}-copy ${id}-label` : undefined
          }
          aria-label={copied ? copiedLabel : copyLabel}
          tooltip={copied ? copiedLabel : copyLabel}
          onClick={() => {
            void copy(value).then((ok) => {
              if (!ok) toast.error(t.copyFailed);
            });
          }}
          icon={copied ? <Check className="oui:text-[var(--color-success-fg)]" /> : <Copy />}
        />
      </div>
    </div>
  );
}
