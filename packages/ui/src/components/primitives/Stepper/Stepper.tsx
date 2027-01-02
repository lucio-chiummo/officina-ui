import { cn } from '@lib/utils/cn';
import { Check } from 'lucide-react';
import { useId } from 'react';

type Step = { id: string; label: string; description?: string };

type StepperProps = {
  /** Ordered steps to render. */
  steps: Step[];
  /** Zero-based index of the active step. */
  current: number;
  /** Called with the step index when a step is clicked. */
  onStepClick?: (index: number) => void;
  /** Layout direction. Defaults to `'horizontal'`. */
  orientation?: 'horizontal' | 'vertical';
  /** Extra classes for the stepper container. */
  className?: string;
};

export function Stepper({
  steps,
  current,
  onStepClick,
  orientation = 'horizontal',
  className,
}: StepperProps) {
  const id = useId();
  /** Each step button is named by its label, which a done step's check icon does not give it. */
  const labelId = (index: number) => `${id}-step-${String(index)}`;
  const vertical = orientation === 'vertical';

  if (vertical) {
    return (
      <ol className={cn('oui:relative oui:flex oui:flex-col oui:gap-5 oui:ps-7', className)}>
        <span
          aria-hidden="true"
          className="oui:absolute oui:inset-y-4 oui:start-[15px] oui:w-px oui:bg-[var(--color-bg-muted)]"
        />
        {steps.map((step, i) => {
          const state = i < current ? 'done' : i === current ? 'active' : 'todo';
          const clickable = onStepClick !== undefined;
          return (
            <li key={step.id} className="oui:relative oui:flex oui:items-start oui:gap-3">
              <button
                type="button"
                disabled={!clickable}
                onClick={() => onStepClick?.(i)}
                aria-current={state === 'active' ? 'step' : undefined}
                aria-labelledby={labelId(i)}
                className={cn(
                  'oui:absolute oui:-start-7 oui:flex oui:size-8 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-full oui:border oui:text-xs oui:font-medium oui:ring-4 oui:ring-[var(--color-bg-base)] oui:transition-colors oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none',
                  state === 'done' &&
                    'oui:border-[var(--color-success)] oui:bg-[var(--color-success)] oui:text-[var(--color-success-contrast)]',
                  state === 'active' &&
                    'oui:border-[var(--color-accent)] oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)]',
                  state === 'todo' &&
                    'oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-muted)]',
                  clickable && 'oui:cursor-pointer',
                )}
              >
                {state === 'done' ? <Check className="oui:size-4" aria-hidden="true" /> : i + 1}
              </button>
              <div className="oui:min-h-8 oui:min-w-0 oui:ps-3">
                <span
                  id={labelId(i)}
                  className={cn(
                    'oui:text-sm oui:font-medium',
                    state === 'todo'
                      ? 'oui:text-[var(--color-fg-muted)]'
                      : 'oui:text-[var(--color-fg-base)]',
                  )}
                >
                  {step.label}
                </span>
                {step.description ? (
                  <span className="oui:block oui:text-xs oui:text-[var(--color-fg-muted)]">
                    {step.description}
                  </span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>
    );
  }

  return (
    <ol className={cn('oui:flex oui:flex-row oui:flex-wrap oui:items-center oui:gap-3', className)}>
      {steps.map((step, i) => {
        const state = i < current ? 'done' : i === current ? 'active' : 'todo';
        const clickable = onStepClick !== undefined;
        return (
          <li key={step.id} className="oui:flex oui:min-w-0 oui:items-center oui:gap-3">
            <button
              type="button"
              disabled={!clickable}
              onClick={() => onStepClick?.(i)}
              aria-current={state === 'active' ? 'step' : undefined}
              aria-labelledby={labelId(i)}
              className={cn(
                'oui:flex oui:size-8 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-full oui:border oui:text-xs oui:font-medium oui:transition-colors oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none',
                state === 'done' &&
                  'oui:border-[var(--color-success)] oui:bg-[var(--color-success)] oui:text-[var(--color-success-contrast)]',
                state === 'active' &&
                  'oui:border-[var(--color-accent)] oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)]',
                state === 'todo' &&
                  'oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:text-[var(--color-fg-muted)]',
                clickable && 'oui:cursor-pointer',
              )}
            >
              {state === 'done' ? <Check className="oui:size-4" aria-hidden="true" /> : i + 1}
            </button>
            <div className="oui:flex oui:min-w-0 oui:flex-col">
              <span
                id={labelId(i)}
                className={cn(
                  'oui:text-sm oui:font-medium',
                  state === 'todo'
                    ? 'oui:text-[var(--color-fg-muted)]'
                    : 'oui:text-[var(--color-fg-base)]',
                )}
              >
                {step.label}
              </span>
              {step.description ? (
                <span className="oui:text-xs oui:text-[var(--color-fg-muted)]">
                  {step.description}
                </span>
              ) : null}
            </div>
            {i < steps.length - 1 ? (
              <span
                aria-hidden="true"
                className="oui:h-px oui:w-6 oui:shrink-0 oui:bg-[var(--color-bg-muted)]"
              />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
