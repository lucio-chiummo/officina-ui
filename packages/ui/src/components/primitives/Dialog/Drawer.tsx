/**
 * Drawer — slide-in panel from the right edge.
 * Why: PLAN.md §3.3 / §9.3. Used for create/edit user, etc.
 */
import { Dialog, DialogPanel, DialogTitle, Transition, TransitionChild } from '@headlessui/react';
import { useMessages } from '@lib/i18n/context';
import { commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { X } from 'lucide-react';
import { Fragment, useCallback, useEffect, useRef, type ReactNode } from 'react';

import { Button } from '../Button';

export type DrawerProps = {
  /** Whether the drawer is open (controlled). */
  open: boolean;
  /** Called when the drawer requests to close (backdrop, escape, close button). */
  onClose: () => void;
  /** Drawer heading. */
  title: string;
  /** Optional supporting text below the title. */
  description?: string;
  /** Drawer body content. */
  children: ReactNode;
  /** Panel width preset. Defaults to `'md'`. */
  width?: 'sm' | 'md' | 'lg';
};

const WIDTH = { sm: 'oui:sm:max-w-sm', md: 'oui:sm:max-w-md', lg: 'oui:sm:max-w-lg' } as const;

export function Drawer({ open, onClose, title, description, children, width = 'md' }: DrawerProps) {
  const t = useMessages('common', commonText);
  const closingRef = useRef(false);
  const openRef = useRef(open);
  openRef.current = open;
  const ignoreInitialCloseRef = useRef(false);
  const requestClose = useCallback(
    (force = false) => {
      if (!force && ignoreInitialCloseRef.current) return;
      if (closingRef.current) return;
      closingRef.current = true;
      // The app can keep it open, for example to ask about unsaved changes.
      window.setTimeout(() => {
        if (openRef.current) closingRef.current = false;
      }, 0);
      onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!open) return undefined;
    closingRef.current = false;
    ignoreInitialCloseRef.current = true;
    const timer = window.setTimeout(() => {
      ignoreInitialCloseRef.current = false;
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  return (
    <Transition show={open} as={Fragment}>
      <Dialog onClose={() => requestClose()} className="oui:relative oui:z-50">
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
        <div className="oui:fixed oui:inset-0 oui:flex oui:justify-end">
          <TransitionChild
            as={Fragment}
            enter="oui:transform oui:transition oui:ease-out oui:duration-300"
            enterFrom="oui:translate-x-full oui:rtl:-translate-x-full"
            enterTo="oui:translate-x-0 oui:rtl:translate-x-0"
            leave="oui:transform oui:transition oui:ease-in oui:duration-200"
            leaveFrom="oui:translate-x-0 oui:rtl:translate-x-0"
            leaveTo="oui:translate-x-full oui:rtl:-translate-x-full"
          >
            <DialogPanel
              className={cn(
                'oui:flex oui:w-full oui:flex-col oui:bg-[var(--color-bg-base)] oui:shadow-xl',
                'oui:h-full oui:max-h-[100dvh]',
                WIDTH[width],
              )}
            >
              <header className="oui:flex oui:max-h-[50dvh] oui:shrink-0 oui:items-start oui:justify-between oui:gap-4 oui:overflow-y-auto oui:border-b oui:border-[var(--color-border)] oui:px-6 oui:py-4">
                <div className="oui:min-w-0">
                  <DialogTitle className="oui:text-base oui:font-semibold oui:text-[var(--color-fg-base)]">
                    {title}
                  </DialogTitle>
                  {description ? (
                    <p className="oui:mt-1 oui:text-sm oui:text-[var(--color-fg-muted)]">
                      {description}
                    </p>
                  ) : null}
                </div>
                {/* A visible way out, and something for the focus trap to hold on to. */}
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={t.close}
                  onClick={() => requestClose()}
                >
                  <X className="oui:size-4" aria-hidden="true" />
                </Button>
              </header>
              <div
                className="oui:flex-1 oui:overflow-y-auto oui:px-4 oui:py-4 oui:sm:px-6"
                style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
              >
                {children}
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
}
