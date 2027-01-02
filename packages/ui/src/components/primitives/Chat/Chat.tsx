import { useMessages, useOfficina } from '@lib/i18n/context';
import { chatText } from '@lib/i18n/messages';
import { isComposing } from '@lib/keyboard';
import { useHydrated } from '@lib/useHydrated';
import { cn } from '@lib/utils/cn';
import { Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';

export type ChatMessage = {
  id: string;
  content: string;
  sender: 'user' | 'other';
  senderName?: string;
  avatar?: ReactNode;
  timestamp?: Date | string;
  status?: 'sending' | 'sent' | 'error';
};

export type ChatProps = {
  /** Conversation messages in chronological order. */
  messages: ChatMessage[];
  /** Called with the message text when the user sends. */
  onSend: (content: string) => void;
  /** Show a loading state for an in-flight response. */
  loading?: boolean;
  /** Placeholder for the composer input. */
  placeholder?: string;
  /** Disable the composer. */
  disabled?: boolean;
  /** Content shown when there are no messages. */
  emptyState?: ReactNode;
  /** Show an animated typing indicator. */
  typingIndicator?: boolean;
  className?: string;
};

function Avatar({ children, name }: { children?: ReactNode; name?: string | undefined }) {
  const initials = name
    ? name
        .split(' ')
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : '?';
  return (
    <div className="oui:flex oui:size-8 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-full oui:bg-[var(--color-accent-muted)] oui:text-xs oui:font-semibold oui:text-[var(--color-accent)]">
      {children ?? initials}
    </div>
  );
}

function formatTime(ts: Date | string, locale: string | undefined): string {
  const d = ts instanceof Date ? ts : new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(locale ?? [], { hour: '2-digit', minute: '2-digit' });
}

export function Chat({
  messages,
  onSend,
  loading = false,
  placeholder: placeholderProp,
  disabled = false,
  emptyState,
  typingIndicator = false,
  className,
}: ChatProps) {
  const t = useMessages('chat', chatText);
  const { locale } = useOfficina();
  const isHydrated = useHydrated();
  const placeholder = placeholderProp ?? t.placeholder;
  const [draft, setDraft] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingIndicator]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setDraft('');
    textareaRef.current?.focus();
  };

  return (
    <div
      className={cn(
        'oui:flex oui:flex-col oui:overflow-hidden oui:rounded-[var(--radius-lg)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)]',
        className,
      )}
    >
      {/* Message list */}
      <div
        role="log"
        aria-label={t.history}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scrollable region needs it
        tabIndex={0}
        className="oui:flex oui:flex-1 oui:flex-col oui:gap-4 oui:overflow-y-auto oui:p-4 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:focus-visible:ring-inset"
      >
        {messages.length === 0
          ? (emptyState ?? (
              <p className="oui:m-auto oui:text-sm oui:text-[var(--color-fg-subtle)]">{t.empty}</p>
            ))
          : messages.map((msg) => {
              const isUser = msg.sender === 'user';
              return (
                <div
                  key={msg.id}
                  className={cn(
                    'oui:flex oui:items-end oui:gap-2',
                    isUser && 'oui:flex-row-reverse',
                  )}
                >
                  <Avatar name={msg.senderName}>{msg.avatar}</Avatar>
                  <div
                    className={cn(
                      'oui:flex oui:max-w-[70%] oui:flex-col oui:gap-1',
                      isUser && 'oui:items-end',
                    )}
                  >
                    {msg.senderName && (
                      <span className="oui:text-xs oui:font-medium oui:text-[var(--color-fg-muted)]">
                        {msg.senderName}
                      </span>
                    )}
                    <div
                      className={cn(
                        'oui:max-w-full oui:rounded-[var(--radius-lg)] oui:px-3 oui:py-2 oui:text-sm oui:leading-relaxed',
                        isUser
                          ? 'oui:rounded-ee-sm oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)]'
                          : 'oui:rounded-es-sm oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-base)]',
                        msg.status === 'error' && 'oui:opacity-60',
                      )}
                    >
                      {msg.content}
                    </div>
                    {(msg.timestamp || msg.status === 'error') && (
                      <span className="oui:text-[0.625rem] oui:text-[var(--color-fg-subtle)]">
                        {[
                          // The server would show the time of its own time zone.
                          msg.timestamp && isHydrated && formatTime(msg.timestamp, locale),
                          msg.status === 'error' && t.failed,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

        {typingIndicator && (
          <div className="oui:flex oui:items-end oui:gap-2">
            <Avatar />
            <div className="oui:flex oui:items-center oui:gap-1 oui:rounded-[var(--radius-lg)] oui:rounded-es-sm oui:bg-[var(--color-bg-muted)] oui:px-3 oui:py-2.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="oui:size-1.5 oui:animate-bounce oui:rounded-full oui:bg-[var(--color-fg-muted)]"
                  style={{ animationDelay: `${i * 0.15}s` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={submit}
        className="oui:flex oui:items-end oui:gap-2 oui:border-t oui:border-[var(--color-border)] oui:p-3"
      >
        <textarea
          ref={textareaRef}
          value={draft}
          rows={1}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !isComposing(e)) {
              e.preventDefault();
              submit();
            }
          }}
          className="oui:max-h-32 oui:flex-1 oui:resize-none oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-muted)] oui:px-3 oui:py-2 oui:text-sm oui:outline-none oui:focus:border-[var(--color-accent)] oui:focus:ring-2 oui:focus:ring-[var(--color-accent)]/20 oui:disabled:opacity-50"
          aria-label={t.input}
        />
        <button
          type="submit"
          disabled={!draft.trim() || disabled || loading}
          className="oui:flex oui:size-9 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-[var(--radius-md)] oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)] oui:transition-opacity oui:hover:opacity-90 oui:disabled:opacity-40"
          aria-label={t.send}
        >
          <Send className="oui:size-4" />
        </button>
      </form>
    </div>
  );
}
