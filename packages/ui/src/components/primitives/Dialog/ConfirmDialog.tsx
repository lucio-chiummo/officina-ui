import {
  Description,
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild,
} from '@headlessui/react';
import { useMessages } from '@lib/i18n/context';
import { commonText, confirmDialogText } from '@lib/i18n/messages';
import { useDoubleClickGuard } from '@lib/useDoubleClickGuard';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';

import { Button } from '../Button';

export type ConfirmDialogProps = {
  /** Whether the dialog is visible (controlled). */
  open: boolean;
  /** Called when the dialog is dismissed or cancelled. */
  onClose: () => void;
  /** Called when the user confirms the action. */
  onConfirm: () => void;
  /** Dialog heading. */
  title: string;
  /** Body text explaining the consequence of confirming. */
  description: string;
  /** Label for the confirm button. Defaults to `'Confirm'`. */
  confirmLabel?: string;
  /** Label for the cancel button. Defaults to `'Cancel'`. */
  cancelLabel?: string;
  /** When set, user must type this value to enable the confirm button. */
  typeToConfirm?: string;
  /** Styles the confirm button as a destructive action. */
  destructive?: boolean;
};

/** Asks before an action that cannot be undone. People can have to type a name first. */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel: confirmLabelProp,
  cancelLabel: cancelLabelProp,
  typeToConfirm,
  destructive,
}: ConfirmDialogProps) {
  const t = useMessages('common', commonText);
  const confirm = useMessages('confirmDialog', confirmDialogText);
  const confirmLabel = confirmLabelProp ?? confirm.confirm;
  const cancelLabel = cancelLabelProp ?? t.cancel;
  const [typed, setTyped] = useState('');
  const { isSecondClick, reset: resetClicks } = useDoubleClickGuard();
  const closingRef = useRef(false);
  const openRef = useRef(open);
  openRef.current = open;
  const ignoreInitialCloseRef = useRef(false);
  const enabled = typeToConfirm === undefined || typed === typeToConfirm;
  const requestClose = useCallback(
    (force = false) => {
      if (!force && ignoreInitialCloseRef.current) return;
      if (closingRef.current) return;
      closingRef.current = true;
      // The app can keep it open, for example to ask about unsaved changes.
      window.setTimeout(() => {
        if (openRef.current) closingRef.current = false;
      }, 0);
      setTyped('');
      onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!open) return undefined;
    closingRef.current = false;
    // Also when the app closed it, with the name typed in.
    setTyped('');
    resetClicks();
    ignoreInitialCloseRef.current = true;
    const timer = window.setTimeout(() => {
      ignoreInitialCloseRef.current = false;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, resetClicks]);

  return (
    <Transition show={open} as={Fragment}>
      <Dialog role="alertdialog" onClose={() => requestClose()} className="oui:relative oui:z-50">
        <TransitionChild
          as={Fragment}
          enter="oui:ease-out oui:duration-150"
          enterFrom="oui:opacity-0"
          enterTo="oui:opacity-100"
          leave="oui:ease-in oui:duration-100"
          leaveFrom="oui:opacity-100"
          leaveTo="oui:opacity-0"
        >
          <div className="oui:fixed oui:inset-0 oui:bg-black/40" aria-hidden="true" />
        </TransitionChild>
        <div className="oui:fixed oui:inset-0 oui:flex oui:items-center oui:justify-center oui:p-4">
          <TransitionChild
            as={Fragment}
            enter="oui:transition oui:duration-150 oui:ease-out"
            enterFrom="oui:opacity-0 oui:scale-95"
            enterTo="oui:opacity-100 oui:scale-100"
            leave="oui:transition oui:duration-100 oui:ease-in"
            leaveFrom="oui:opacity-100 oui:scale-100"
            leaveTo="oui:opacity-0 oui:scale-95"
          >
            <DialogPanel className="oui:max-h-full oui:w-full oui:max-w-md oui:overflow-y-auto oui:rounded-lg oui:bg-[var(--color-bg-base)] oui:p-6 oui:shadow-xl oui:forced-colors:border">
              <DialogTitle className="oui:text-base oui:font-semibold oui:text-[var(--color-fg-base)]">
                {title}
              </DialogTitle>
              <Description className="oui:mt-2 oui:text-sm oui:text-[var(--color-fg-muted)]">
                {description}
              </Description>
              {typeToConfirm ? (
                <label className="oui:mt-4 oui:block oui:text-sm">
                  <span className="oui:text-[var(--color-fg-muted)]">
                    {confirm.typeToConfirm(<code className="oui:font-mono">{typeToConfirm}</code>)}
                  </span>
                  <input
                    // eslint-disable-next-line jsx-a11y/no-autofocus -- destructive confirm requires immediate focus
                    autoFocus
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    className="oui:mt-1 oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:px-3 oui:py-2"
                  />
                </label>
              ) : null}
              <div className="oui:mt-6 oui:flex oui:flex-wrap oui:justify-end oui:gap-2">
                {/* Focus starts on the answer that changes nothing. */}
                <Button
                  variant="secondary"
                  data-autofocus={typeToConfirm ? undefined : true}
                  onClick={() => requestClose(true)}
                >
                  {cancelLabel}
                </Button>
                <Button
                  variant={destructive ? 'danger' : 'primary'}
                  disabled={!enabled}
                  onClick={(event) => {
                    if (isSecondClick(event)) return;
                    setTyped('');
                    onConfirm();
                  }}
                >
                  {confirmLabel}
                </Button>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
}
