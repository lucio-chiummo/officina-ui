import { Button } from '@officina/ui/button';
import { aiConversationText, cn, useMessages } from '@officina/ui/internal';
import { useEffect, useId, useRef, useState } from 'react';

import { formatValue } from './format-value';

export type Approval = {
  id: string;
  /**
   * The action, as a question or a verb: "Refund order 1042?". When it is empty, the card says that
   * the action is unknown.
   */
  title: string;
  /** What happens when the user approves. */
  description?: string;
  /**
   * The exact values the action will use. Take them from the tool call itself, not from the
   * model's description of it, which can differ.
   */
  details?: Record<string, unknown>;
  /** The call that waits for this approval. `setApprovalStatus` changes its status too. */
  toolCallId?: string;
  status: 'pending' | 'approved' | 'denied';
};

export type ApprovalCardProps = {
  /** The action that waits for the user. */
  approval: Approval;
  /**
   * Called when the user approves. Run the action here, and only here. If the promise it returns is
   * rejected, the card says so and the user can decide again.
   */
  onApprove: (id: string) => void | Promise<void>;
  /** Called when the user refuses. Can fail like `onApprove`. */
  onDeny: (id: string) => void | Promise<void>;
  /** Style the approve button as dangerous, for actions that cannot be undone. */
  destructive?: boolean;
  className?: string;
};

/**
 * Asks the user before an agent changes something. Never takes focus by itself, so a key pressed
 * while typing cannot approve anything.
 */
export function ApprovalCard({
  approval,
  onApprove,
  onDeny,
  destructive = false,
  className,
}: ApprovalCardProps) {
  const t = useMessages('aiConversation', aiConversationText);
  const titleId = useId();
  const cardRef = useRef<HTMLDivElement>(null);
  const clicked = useRef(false);
  const [deciding, setDeciding] = useState<'approve' | 'deny' | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const pending = approval.status === 'pending';

  // The buttons are gone after the decision. Keep the focus of whoever pressed one here.
  useEffect(() => {
    if (pending || !clicked.current) return;
    clicked.current = false;
    if (!document.activeElement || document.activeElement === document.body) {
      cardRef.current?.focus();
    }
  }, [pending]);

  const decide = async (choice: 'approve' | 'deny') => {
    // A second click must not run the action twice.
    if (deciding) return;
    clicked.current = true;
    setDeciding(choice);
    setHasFailed(false);
    try {
      await (choice === 'approve' ? onApprove : onDeny)(approval.id);
    } catch {
      setHasFailed(true);
    } finally {
      setDeciding(null);
    }
  };

  return (
    <div
      ref={cardRef}
      role="group"
      aria-labelledby={titleId}
      tabIndex={-1}
      className={cn(
        'oui:rounded-md oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:text-sm oui:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none',
        className,
      )}
    >
      <p className="oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]">
        {t.approvalNeeded}
      </p>
      <p id={titleId} dir="auto" className="oui:mt-0.5 oui:font-semibold oui:break-words">
        {approval.title || t.approvalUnknown}
      </p>
      {approval.title ? null : (
        <p className="oui:mt-1 oui:text-[var(--color-danger-fg)]">{t.approvalUnknownHint}</p>
      )}
      {approval.description ? (
        <p dir="auto" className="oui:mt-1 oui:text-[var(--color-fg-muted)]">
          {approval.description}
        </p>
      ) : null}
      {approval.details ? (
        <dl className="oui:mt-3 oui:flex oui:flex-col oui:gap-1.5 oui:rounded-md oui:bg-[var(--color-bg-muted)] oui:p-2 oui:text-xs">
          {Object.entries(approval.details).map(([name, value]) => (
            <div key={name} className="oui:flex oui:gap-2">
              <dt className="oui:w-28 oui:shrink-0 oui:break-words oui:text-[var(--color-fg-muted)]">
                <bdi>{name}</bdi>
              </dt>
              <dd
                dir="auto"
                className="oui:m-0 oui:min-w-0 oui:flex-1 oui:break-words oui:whitespace-pre-wrap"
              >
                {formatValue(value)}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      {pending && hasFailed ? (
        <p role="alert" className="oui:mt-3 oui:text-[var(--color-danger-fg)]">
          {t.error}
        </p>
      ) : null}
      {pending ? (
        <div className="oui:mt-3 oui:flex oui:flex-wrap oui:gap-2">
          <Button
            size="sm"
            variant={destructive ? 'danger' : 'primary'}
            isLoading={deciding === 'approve'}
            disabled={deciding !== null}
            onClick={() => void decide('approve')}
          >
            {t.approve}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            isLoading={deciding === 'deny'}
            disabled={deciding !== null}
            onClick={() => void decide('deny')}
          >
            {t.deny}
          </Button>
        </div>
      ) : (
        <p className="oui:mt-3 oui:font-medium">{t[approval.status]}</p>
      )}
    </div>
  );
}
