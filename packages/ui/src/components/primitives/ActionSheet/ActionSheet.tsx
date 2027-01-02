import { Dialog as HeadlessDialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { uniqueKeys } from '@lib/utils/unique-keys';
import { type ReactNode } from 'react';

export type ActionSheetAction = {
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
};

export type ActionSheetProps = {
  /** Whether the sheet is visible. */
  open: boolean;
  /** Called when the sheet is dismissed. */
  onClose: () => void;
  /** Optional heading at the top of the sheet. */
  title?: string;
  /** Supporting text under the title. */
  description?: string;
  /** Action buttons rendered in the sheet. */
  actions: ActionSheetAction[];
  /** Label for the cancel button. Defaults to "Cancel". */
  cancelLabel?: string;
  className?: string;
};

/**
 * Mobile-first bottom sheet presenting a vertical list of actions.
 * Desktop renders the same sheet centered at the bottom with max width.
 */
export function ActionSheet({
  open,
  onClose,
  title,
  description,
  actions,
  cancelLabel: cancelLabelProp,
  className,
}: ActionSheetProps) {
  const keys = uniqueKeys(actions.map((action) => action.label));
  const t = useMessages('common', commonText);
  const cancelLabel = cancelLabelProp ?? t.cancel;
  return (
    <HeadlessDialog open={open} onClose={onClose} className="oui:relative oui:z-50">
      <div
        className="oui:fixed oui:inset-0 oui:bg-black/40 oui:backdrop-blur-[2px]"
        aria-hidden="true"
      />
      <div className="oui:fixed oui:inset-0 oui:flex oui:items-end oui:justify-center oui:p-3 oui:sm:p-4">
        <DialogPanel
          className={cn(
            'oui:flex oui:max-h-full oui:w-full oui:max-w-md oui:flex-col oui:rounded-2xl oui:bg-[var(--color-bg-base)] oui:shadow-[var(--shadow-lg)]',
            className,
          )}
        >
          {(title ?? description) ? (
            <div className="oui:max-h-[40dvh] oui:shrink-0 oui:overflow-y-auto oui:border-b oui:border-[var(--color-border)] oui:px-4 oui:py-3 oui:text-center">
              {title ? (
                <DialogTitle className="oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)]">
                  {title}
                </DialogTitle>
              ) : null}
              {description ? (
                <p className="oui:mt-0.5 oui:text-xs oui:text-[var(--color-fg-muted)]">
                  {description}
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="oui:min-h-0 oui:overflow-y-auto oui:p-2">
            {actions.map((action, index) => (
              <button
                key={keys[index]}
                type="button"
                disabled={Boolean(action.disabled)}
                onClick={() => {
                  // First, so that the action can open the sheet again, with other actions.
                  onClose();
                  action.onSelect();
                }}
                className={cn(
                  'oui:flex oui:w-full oui:items-center oui:gap-3 oui:rounded-lg oui:px-4 oui:py-3 oui:text-start oui:text-sm oui:font-medium oui:transition-colors oui:duration-[var(--motion-fast)]',
                  'oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none',
                  'oui:disabled:cursor-not-allowed oui:disabled:opacity-40',
                  action.tone === 'danger'
                    ? 'oui:text-[var(--color-danger)] oui:hover:bg-[var(--color-danger)]/8'
                    : 'oui:text-[var(--color-fg-base)] oui:hover:bg-[var(--color-bg-subtle)]',
                )}
              >
                {action.icon ? <span className="oui:shrink-0">{action.icon}</span> : null}
                {action.label}
              </button>
            ))}
          </div>
          <div className="oui:border-t oui:border-[var(--color-border)] oui:p-2">
            <button
              type="button"
              onClick={onClose}
              className="oui:w-full oui:rounded-lg oui:px-4 oui:py-3 oui:text-sm oui:font-semibold oui:text-[var(--color-fg-muted)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:hover:bg-[var(--color-bg-subtle)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
            >
              {cancelLabel}
            </button>
          </div>
        </DialogPanel>
      </div>
    </HeadlessDialog>
  );
}
