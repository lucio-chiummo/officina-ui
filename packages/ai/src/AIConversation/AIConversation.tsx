import { AIPrompt } from '@officina/ui/ai-prompt';
import { Button } from '@officina/ui/button';
import { aiConversationText, cn, commonText, useMessages } from '@officina/ui/internal';
import { RotateCcw, ThumbsDown, ThumbsUp } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

import type { AIMessage, AIPart } from './types';

import { AILabel } from './AILabel';
import { AIMarkdown } from './AIMarkdown';
import { ApprovalCard } from './ApprovalCard';
import { ProgressSteps } from './ProgressSteps';
import { SourceList } from './SourceList';
import { ToolCall } from './ToolCall';
import { useAnnouncements } from './useAnnouncements';

export type AIConversationProps = {
  /** The conversation, oldest message first. Add text to the last one while an answer streams. */
  messages: AIMessage[];
  /** Called with the text the user sends. Call your model here. */
  onSend: (text: string) => void;
  /** Called when the user stops an answer. Without it there is no stop button. */
  onStop?: () => void;
  /** Called with the ID of a failed or stopped answer that the user wants again. */
  onRetry?: (messageId: string) => void;
  /** Called when the user approves an action. Run the action here, and only here. */
  onApprove?: (approvalId: string, messageId: string) => void | Promise<void>;
  /** Called when the user refuses an action. */
  onDeny?: (approvalId: string, messageId: string) => void | Promise<void>;
  /** Called when the user rates an answer, with `undefined` to take a rating back. */
  onFeedback?: (messageId: string, feedback: 'up' | 'down' | undefined) => void;
  /** An answer is on its way. Default: whether the last message is `streaming`. */
  busy?: boolean;
  /** First questions to offer while the conversation is empty. */
  suggestions?: string[];
  /** Name shown on the answers. Default: "Assistant". */
  assistantName?: string;
  /** Tells people that they are talking to an AI. The law can require this, so it has a default. */
  disclosure?: ReactNode;
  /** Placeholder of the input. */
  placeholder?: string;
  /** Shown while there are no messages. */
  emptyState?: ReactNode;
  /**
   * Domains that links in answers may lead to, with their subdomains. Other links show as text.
   * `'self'` allows relative links. Default: none.
   */
  linkDomains?: readonly string[];
  /**
   * Domains that images in answers may load from, with their subdomains. Loading an image sends a
   * request, so an agent could use one to leak data. Default: none.
   */
  imageDomains?: readonly string[];
  className?: string;
};

/** How close to the end, in pixels, still counts as reading the latest text. */
const NEAR_END = 48;

/**
 * A conversation with an AI assistant: streamed answers, progress, tool calls, approvals, sources
 * and ratings. Works with any model or protocol: you keep the messages, and it shows them.
 */
export function AIConversation({
  messages,
  onSend,
  onStop,
  onRetry,
  onApprove,
  onDeny,
  onFeedback,
  busy: busyProp,
  suggestions,
  assistantName,
  disclosure,
  placeholder,
  emptyState,
  linkDomains,
  imageDomains,
  className,
}: AIConversationProps) {
  const t = useMessages('aiConversation', aiConversationText);
  const common = useMessages('common', commonText);
  const announcements = useAnnouncements(messages, t);
  const scrollRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const lastTop = useRef(0);
  const retried = useRef(false);
  const busy = busyProp ?? messages.at(-1)?.status === 'streaming';

  // Follow the answer, unless the user scrolled up to read.
  useEffect(() => {
    const list = scrollRef.current;
    if (!list || !followRef.current) return;
    list.scrollTop = list.scrollHeight;
    lastTop.current = list.scrollTop;
  }, [messages]);

  // The retry button goes away when the answer starts again. Keep the focus of whoever pressed it.
  useEffect(() => {
    const active = document.activeElement;
    if (!retried.current || scrollRef.current?.contains(active)) return;
    retried.current = false;
    if (!active || active === document.body) scrollRef.current?.focus();
  }, [messages]);

  const renderPart = (message: AIMessage, part: AIPart, index: number) => {
    switch (part.type) {
      case 'text':
        if (!part.text) return null;
        return message.role === 'user' ? (
          <p key={index} dir="auto" className="oui:break-words oui:whitespace-pre-wrap">
            {part.text}
          </p>
        ) : (
          <AIMarkdown
            key={index}
            {...(linkDomains && { linkDomains })}
            {...(imageDomains && { imageDomains })}
          >
            {part.text}
          </AIMarkdown>
        );
      case 'steps':
        return <ProgressSteps key={index} steps={part.steps} />;
      case 'tool':
        return <ToolCall key={`tool-${part.tool.id}`} tool={part.tool} />;
      case 'approval':
        return (
          <ApprovalCard
            key={`approval-${part.approval.id}`}
            approval={part.approval}
            onApprove={(id) => onApprove?.(id, message.id)}
            onDeny={(id) => onDeny?.(id, message.id)}
          />
        );
      case 'sources':
        return (
          <SourceList key={index} sources={part.sources} {...(linkDomains && { linkDomains })} />
        );
    }
  };

  const rate = (message: AIMessage, value: 'up' | 'down', label: string) => {
    const Icon = value === 'up' ? ThumbsUp : ThumbsDown;
    const pressed = message.feedback === value;
    return (
      <Button
        variant={pressed ? 'soft' : 'ghost'}
        size="icon-sm"
        aria-label={label}
        aria-pressed={pressed}
        onClick={() => onFeedback?.(message.id, pressed ? undefined : value)}
      >
        <Icon className="oui:size-3.5" aria-hidden="true" />
      </Button>
    );
  };

  return (
    <section
      aria-label={t.label}
      className={cn(
        'oui:flex oui:flex-col oui:overflow-hidden oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)]',
        className,
      )}
    >
      <p className="oui:border-b oui:border-[var(--color-border)] oui:px-4 oui:py-2 oui:text-xs oui:text-[var(--color-fg-muted)]">
        {disclosure ?? t.disclosure}
      </p>

      <div
        ref={scrollRef}
        role="group"
        aria-label={t.messages}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region needs it
        tabIndex={0}
        onScroll={(event) => {
          const list = event.currentTarget;
          const rest = list.scrollHeight - list.scrollTop - list.clientHeight;
          // A few pixels up count too: the next word of the answer would undo them, and nobody
          // could scroll away with a touchpad.
          const isGoingUp = list.scrollTop < lastTop.current && rest > 1;
          lastTop.current = list.scrollTop;
          followRef.current = rest < NEAR_END && !isGoingUp;
        }}
        className="oui:min-h-0 oui:flex-1 oui:overflow-y-auto oui:p-4 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:focus-visible:ring-inset"
      >
        {messages.length === 0 ? (
          (emptyState ?? (
            <p className="oui:py-6 oui:text-center oui:text-sm oui:text-[var(--color-fg-muted)]">
              {t.empty}
            </p>
          ))
        ) : (
          <ol className="oui:flex oui:flex-col oui:gap-5">
            {messages.map((message) => {
              if (message.role === 'user') {
                return (
                  <li key={message.id} className="oui:flex oui:justify-end">
                    <div className="oui:flex oui:max-w-[85%] oui:flex-col oui:gap-2 oui:rounded-[var(--radius-lg)] oui:rounded-ee-sm oui:bg-[var(--color-accent-muted)] oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-base)]">
                      <span className="oui:sr-only">{t.you}</span>
                      {message.parts.map((part, index) => renderPart(message, part, index))}
                    </div>
                  </li>
                );
              }
              const streaming = message.status === 'streaming';
              const failed = message.status === 'error';
              const stopped = message.status === 'stopped';
              return (
                <li key={message.id} className="oui:flex oui:flex-col oui:gap-2">
                  <div className="oui:flex oui:items-center oui:gap-2 oui:text-sm oui:font-semibold oui:text-[var(--color-fg-base)]">
                    <span>{assistantName ?? t.assistant}</span>
                    <AILabel />
                  </div>
                  {message.parts.map((part, index) => renderPart(message, part, index))}
                  {streaming && message.parts.length === 0 ? (
                    <p className="oui:animate-pulse oui:text-sm oui:text-[var(--color-fg-muted)] oui:motion-reduce:animate-none">
                      {t.replying}
                    </p>
                  ) : null}
                  {failed ? (
                    <p dir="auto" className="oui:text-sm oui:text-[var(--color-danger)]">
                      {message.error ?? t.error}
                    </p>
                  ) : null}
                  {stopped ? (
                    <p className="oui:text-sm oui:text-[var(--color-fg-muted)]">{t.stopped}</p>
                  ) : null}
                  {(failed || stopped) && onRetry ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="oui:self-start"
                      onClick={() => {
                        retried.current = true;
                        onRetry(message.id);
                      }}
                    >
                      <RotateCcw className="oui:size-3.5" aria-hidden="true" />
                      {common.retry}
                    </Button>
                  ) : null}
                  {!streaming && !failed && onFeedback ? (
                    <div role="group" aria-label={t.feedback} className="oui:flex oui:gap-1">
                      {rate(message, 'up', t.helpful)}
                      {rate(message, 'down', t.notHelpful)}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div aria-live="polite" aria-relevant="additions" className="oui:sr-only">
        {announcements.map((line) => (
          <p key={line.id}>{line.text}</p>
        ))}
      </div>

      <AIPrompt
        className="oui:rounded-none oui:border-0 oui:border-t"
        busy={busy}
        onSubmit={(text) => {
          followRef.current = true;
          onSend(text);
        }}
        {...(onStop && { onStop })}
        {...(placeholder && { placeholder })}
        {...(suggestions && messages.length === 0 && { suggestions })}
      />
    </section>
  );
}
