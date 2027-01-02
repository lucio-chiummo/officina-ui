import { useMessages } from '@lib/i18n/context';
import { wizardText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { Stepper } from '../Stepper';

export type WizardStep = {
  id: string;
  label: string;
  description?: string;
  content: ReactNode | ((api: WizardStepApi) => ReactNode);
  onNext?: () => boolean | Promise<boolean>;
  onBack?: () => void;
};

export type WizardStepApi = {
  next: () => Promise<void>;
  back: () => void;
  goTo: (index: number) => void;
  isFirst: boolean;
  isLast: boolean;
  currentIndex: number;
  totalSteps: number;
};

export type WizardProps = {
  /** Ordered steps with their content and validation. */
  steps: WizardStep[];
  /** Called when the final step is completed. */
  onComplete?: () => void;
  /** Layout of the step indicator. */
  orientation?: 'horizontal' | 'vertical';
  /** Label for the next button. */
  nextLabel?: string;
  /** Label for the back button. */
  backLabel?: string;
  /** Label for the final/complete button. */
  completeLabel?: string;
  className?: string;
};

const WizardContext = createContext<WizardStepApi | null>(null);

export function useWizard(): WizardStepApi {
  const ctx = useContext(WizardContext);
  if (!ctx) throw new Error('useWizard must be used inside <Wizard>');
  return ctx;
}

export function Wizard({
  steps,
  onComplete,
  orientation = 'horizontal',
  nextLabel: nextLabelProp,
  backLabel: backLabelProp,
  completeLabel: completeLabelProp,
  className,
}: WizardProps) {
  const t = useMessages('wizard', wizardText);
  const nextLabel = nextLabelProp ?? t.next;
  const backLabel = backLabelProp ?? t.back;
  const completeLabel = completeLabelProp ?? t.finish;
  const [wanted, setWanted] = useState<{ index: number; id: string | undefined }>({
    index: 0,
    id: steps[0]?.id,
  });
  // The app can add and remove steps: before the open one, which stays open, and also that one.
  const position = steps.findIndex(({ id }) => id === wanted.id);
  const currentIndex =
    position < 0 ? Math.max(0, Math.min(wanted.index, steps.length - 1)) : position;
  const currentId = steps[currentIndex]?.id;
  if (steps.length > 0 && (wanted.index !== currentIndex || wanted.id !== currentId)) {
    setWanted({ index: currentIndex, id: currentId });
  }
  const [busy, setBusy] = useState(false);
  const isBusy = useRef(false);
  const latest = useRef({ steps, onComplete });
  latest.current = { steps, onComplete };
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const shownId = useRef(currentId);

  useEffect(() => {
    if (shownId.current === currentId) return;
    shownId.current = currentId;
    const { activeElement } = document;
    // Focus is on the body when the pressed button was in the step that is gone.
    const isHere = activeElement === document.body || rootRef.current?.contains(activeElement);
    // The step may have focused a field of its own.
    if (isHere && !contentRef.current?.contains(activeElement)) contentRef.current?.focus();
  }, [currentId]);

  const isFirst = currentIndex === 0;
  const isLast = currentIndex === steps.length - 1;

  const goTo = useCallback(
    (index: number) => {
      if (index >= 0 && index < steps.length) setWanted({ index, id: steps[index]?.id });
    },
    [steps],
  );

  const back = useCallback(() => {
    if (isBusy.current) return;
    steps[currentIndex]?.onBack?.();
    const index = Math.max(0, currentIndex - 1);
    setWanted({ index, id: steps[index]?.id });
  }, [currentIndex, steps]);

  const next = useCallback(async () => {
    // A second press while the first one is checked would skip a step.
    if (isBusy.current) return;
    const step = steps[currentIndex];
    if (step?.onNext) {
      isBusy.current = true;
      setBusy(true);
      try {
        const ok = await step.onNext();
        if (!ok) return;
      } finally {
        isBusy.current = false;
        setBusy(false);
      }
    }
    // `onNext` can have added or removed other steps.
    const now = latest.current.steps;
    const position = now.findIndex(({ id }) => id === step?.id);
    const index = (position < 0 ? currentIndex : position) + 1;
    if (index >= now.length) latest.current.onComplete?.();
    else setWanted({ index, id: now[index]?.id });
  }, [currentIndex, steps]);

  const api: WizardStepApi = {
    next,
    back,
    goTo,
    isFirst,
    isLast,
    currentIndex,
    totalSteps: steps.length,
  };

  const stepperSteps = steps.map(({ id, label, description }) => ({
    id,
    label,
    ...(description !== undefined ? { description } : {}),
  }));
  const currentStep = steps[currentIndex];

  const content =
    typeof currentStep?.content === 'function' ? currentStep.content(api) : currentStep?.content;

  return (
    <WizardContext.Provider value={api}>
      <div
        ref={rootRef}
        className={cn(
          'oui:flex oui:gap-6',
          orientation === 'vertical' ? 'oui:flex-row' : 'oui:flex-col',
          className,
        )}
      >
        <Stepper steps={stepperSteps} current={currentIndex} orientation={orientation} />

        <div className="oui:flex oui:flex-1 oui:flex-col oui:gap-4">
          <div
            ref={contentRef}
            role="group"
            aria-label={t.step(currentIndex + 1, steps.length, currentStep?.label ?? '')}
            tabIndex={-1}
            className="oui:flex-1 oui:rounded-[var(--radius-md)] oui:outline-none oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]"
          >
            {content}
          </div>

          <div className="oui:flex oui:items-center oui:justify-between oui:border-t oui:border-[var(--color-border)] oui:pt-4">
            <button
              type="button"
              onClick={back}
              disabled={isFirst}
              aria-disabled={busy || undefined}
              className="oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border)] oui:px-4 oui:py-2 oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)] oui:transition-colors oui:hover:bg-[var(--color-bg-muted)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:disabled:opacity-40 oui:aria-disabled:cursor-not-allowed oui:aria-disabled:opacity-40"
            >
              {backLabel}
            </button>

            <div className="oui:text-xs oui:text-[var(--color-fg-muted)]">
              {currentIndex + 1} / {steps.length}
            </div>

            <button
              type="button"
              onClick={() => {
                void next();
              }}
              // Not `disabled`, which would drop the focus.
              aria-disabled={busy || undefined}
              className="oui:rounded-[var(--radius-md)] oui:bg-[var(--color-accent)] oui:px-4 oui:py-2 oui:text-sm oui:font-medium oui:text-[var(--color-accent-contrast)] oui:transition-opacity oui:hover:opacity-90 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:aria-disabled:cursor-not-allowed oui:aria-disabled:opacity-40"
            >
              {busy ? t.wait : isLast ? completeLabel : nextLabel}
            </button>
          </div>
        </div>
      </div>
    </WizardContext.Provider>
  );
}
