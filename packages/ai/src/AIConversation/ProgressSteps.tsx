import { aiConversationText, cn, useMessages } from '@officina/ui/internal';

import { StatusIcon, type Status } from './StatusIcon';

export type ProgressStep = {
  id: string;
  label: string;
  status: Exclude<Status, 'denied'>;
};

export type ProgressStepsProps = {
  /** What the agent does, in order. */
  steps: ProgressStep[];
  className?: string;
};

/** The steps of a longer task, and how far the agent has got. */
export function ProgressSteps({ steps, className }: ProgressStepsProps) {
  const t = useMessages('aiConversation', aiConversationText);
  return (
    <ol aria-label={t.steps} className={cn('oui:flex oui:flex-col oui:gap-1.5', className)}>
      {steps.map((step) => (
        <li
          key={step.id}
          aria-current={step.status === 'running' ? 'step' : undefined}
          className={cn(
            'oui:flex oui:items-center oui:gap-2 oui:text-sm',
            step.status === 'pending'
              ? 'oui:text-[var(--color-fg-muted)]'
              : 'oui:text-[var(--color-fg-base)]',
          )}
        >
          <StatusIcon status={step.status} />
          <span dir="auto">{step.label}</span>
          <span className="oui:sr-only">{t[step.status]}</span>
        </li>
      ))}
    </ol>
  );
}
