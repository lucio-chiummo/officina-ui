/**
 * Sheet — bottom-sheet on mobile, centered modal on desktop.
 * Mostly used for short forms / confirmations that need more space than ConfirmDialog.
 */
import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { X } from 'lucide-react';
import { Fragment, type ReactNode } from 'react';

import { Button } from '../Button';

export type SheetProps = {
  open: boolean;
  onClose: () => void;
  /** Heading shown at the top of the sheet. */
  title: string;
  children: ReactNode;
};

export function Sheet({ open, onClose, title, children }: SheetProps) {
  const t = useMessages('common', commonText);
  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={onClose} className="oui:relative oui:z-50">
        <TransitionChild
          as={Fragment}
          enter="oui:ease-out oui:duration-200"
          enterFrom="oui:opacity-0"
          enterTo="oui:opacity-100"
          leave="oui:ease-in oui:duration-150"
          leaveFrom="oui:opacity-100"
          leaveTo="oui:opacity-0"
        >
          <div className="oui:fixed oui:inset-0 oui:bg-black/40" aria-hidden="true" />
        </TransitionChild>
        <div className="oui:fixed oui:inset-0 oui:flex oui:items-end oui:justify-center oui:sm:items-center">
          <TransitionChild
            as={Fragment}
            enter="oui:transition oui:duration-200 oui:ease-out"
            enterFrom="oui:translate-y-full oui:sm:translate-y-2 oui:opacity-0"
            enterTo="oui:translate-y-0 oui:opacity-100"
            leave="oui:transition oui:duration-150 oui:ease-in"
            leaveFrom="oui:translate-y-0 oui:opacity-100"
            leaveTo="oui:translate-y-full oui:sm:translate-y-2 oui:opacity-0"
          >
            <DialogPanel
              className="oui:flex oui:w-full oui:max-w-md oui:flex-col oui:rounded-t-xl oui:bg-[var(--color-bg-base)] oui:p-4 oui:pb-[max(1.5rem,env(safe-area-inset-bottom))] oui:shadow-xl oui:sm:rounded-xl oui:sm:p-6"
              style={{ maxHeight: 'calc(100dvh - 4rem)' }}
            >
              <div className="oui:flex oui:items-start oui:justify-between oui:gap-4">
                <DialogTitle className="oui:text-base oui:font-semibold oui:text-[var(--color-fg-base)]">
                  {title}
                </DialogTitle>
                {/* A visible way out, and something for the focus trap to hold on to. */}
                <Button size="icon-sm" variant="ghost" aria-label={t.close} onClick={onClose}>
                  <X className="oui:size-4" aria-hidden="true" />
                </Button>
              </div>
              <div className="oui:mt-4 oui:min-h-0 oui:overflow-y-auto">{children}</div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
}
