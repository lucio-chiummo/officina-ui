import { useScrollLock } from '@hooks/useScrollLock';
import { useMessages } from '@lib/i18n/context';
import { modalText } from '@lib/i18n/messages';
import { useDialogFocus } from '@lib/useDialogFocus';
import { useEscape } from '@lib/useEscape';
import { cn } from '@lib/utils/cn';
import { X } from 'lucide-react';
import { useId, useRef, useState, type ReactNode } from 'react';

import { Backdrop } from '../Backdrop';
import { Button } from '../Button';
import { Portal } from '../Portal';

export type ModalProps = {
  /** Dialog body content. */
  children: ReactNode;
  className?: string;
  /** Supporting text rendered under the title. */
  description?: ReactNode;
  /** Called when the user dismisses the modal (overlay click, Esc, close button). */
  onClose: () => void;
  /** Whether the modal is visible. */
  open: boolean;
  /** Heading shown at the top of the dialog. */
  title?: ReactNode;
};

export function Modal({ children, className, description, onClose, open, title }: ModalProps) {
  const t = useMessages('modal', modalText);
  const titleId = useId();
  const descriptionId = useId();
  const [dialog, setDialog] = useState<HTMLDivElement | null>(null);
  useDialogFocus(dialog, open);

  useEscape(open, onClose);
  useScrollLock(open);
  const pressedOutside = useRef(false);

  if (!open) return null;

  return (
    <Portal>
      <Backdrop open />
      <div
        role="presentation"
        // Both, so that selecting text and letting go outside the dialog does not close it.
        onMouseDown={(event) => {
          pressedOutside.current = event.target === event.currentTarget;
        }}
        onClick={(event) => {
          if (pressedOutside.current && event.target === event.currentTarget) onClose();
        }}
        className="oui:fixed oui:inset-0 oui:z-50 oui:grid oui:place-items-center oui:p-4"
      >
        <div
          aria-describedby={description ? descriptionId : undefined}
          aria-labelledby={title ? titleId : undefined}
          aria-modal="true"
          role="dialog"
          data-officina-modal=""
          ref={setDialog}
          tabIndex={-1}
          className={cn(
            'oui:flex oui:max-h-[calc(100dvh-2rem)] oui:w-full oui:max-w-lg oui:flex-col oui:overflow-hidden oui:rounded-xl oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:shadow-[var(--shadow-xl)]',
            className,
          )}
        >
          {(title || description) && (
            <header className="oui:flex oui:max-h-[50dvh] oui:shrink-0 oui:items-start oui:justify-between oui:gap-4 oui:overflow-y-auto oui:border-b oui:border-[var(--color-border)] oui:px-4 oui:py-3">
              <div className="oui:min-w-0">
                {title ? (
                  <h2
                    id={titleId}
                    className="oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)]"
                  >
                    {title}
                  </h2>
                ) : null}
                {description ? (
                  <p
                    id={descriptionId}
                    className="oui:mt-1 oui:text-xs oui:text-[var(--color-fg-muted)]"
                  >
                    {description}
                  </p>
                ) : null}
              </div>
              <Button size="icon-sm" variant="ghost" aria-label={t.close} onClick={onClose}>
                <X className="oui:size-4" aria-hidden="true" />
              </Button>
            </header>
          )}
          <div className="oui:max-h-[calc(100dvh-8rem)] oui:min-h-0 oui:overflow-y-auto oui:p-4">
            {children}
          </div>
        </div>
      </div>
    </Portal>
  );
}
