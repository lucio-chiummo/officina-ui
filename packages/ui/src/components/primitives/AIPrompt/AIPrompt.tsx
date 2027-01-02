import { useMessages } from '@lib/i18n/context';
import { aiPromptText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Loader2, Send, Sparkles, Square } from 'lucide-react';
import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';

export type AIPromptProps = {
  /** Called with the prompt text on submit. Wire your model call here. */
  onSubmit: (prompt: string) => void;
  /** An answer is on its way: shows the stop button. The user can already type the next prompt. */
  busy?: boolean;
  /** Called when the user clicks stop during a busy/streaming response. */
  onStop?: () => void;
  /** Quick-start suggestion chips shown above the input. */
  suggestions?: string[];
  /** Placeholder text for the input. Defaults to `'Ask anything…'`. */
  placeholder?: string;
  /** Accessible label for the input (visually hidden). Defaults to `'AI prompt'`. */
  label?: string;
  /** Rendered output region (markdown, streamed text, components). */
  output?: ReactNode;
  /** Footer hint, e.g. model name or token budget. */
  hint?: string;
  /** Disables the input and submit affordance. */
  disabled?: boolean;
  className?: string;
};

/**
 * Prompt input surface for AI features: suggestion chips, multiline input with
 * Cmd/Ctrl+Enter submit, busy/stop state, and an output slot. Transport-free —
 * wire your own model call in onSubmit.
 */
export function AIPrompt({
  onSubmit,
  busy = false,
  onStop,
  suggestions,
  placeholder: placeholderProp,
  label: labelProp,
  output,
  hint,
  disabled = false,
  className,
}: AIPromptProps) {
  const t = useMessages('aiPrompt', aiPromptText);
  const placeholder = placeholderProp ?? t.placeholder;
  const label = labelProp ?? t.label;
  const id = useId();
  const [value, setValue] = useState('');
  const [wasBusy, setWasBusy] = useState(busy);
  if (busy && !wasBusy) setWasBusy(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    const prompt = value.trim();
    if (!prompt || busy || disabled) return;
    onSubmit(prompt);
    setValue('');
    inputRef.current?.focus();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    submit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault();
      submit();
    }
  };

  return (
    <div
      className={cn(
        'oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)]',
        className,
      )}
    >
      {output ? (
        <div className="oui:border-b oui:border-[var(--color-border)] oui:p-4 oui:text-sm oui:text-[var(--color-fg-base)]">
          {output}
        </div>
      ) : null}

      {suggestions && suggestions.length > 0 && !output ? (
        <div className="oui:flex oui:flex-wrap oui:gap-1.5 oui:px-4 oui:pt-4">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={busy || disabled}
              onClick={() => {
                setValue(suggestion);
                inputRef.current?.focus();
              }}
              className="oui:inline-flex oui:items-center oui:gap-1 oui:rounded-full oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-subtle)] oui:px-2.5 oui:py-1 oui:text-xs oui:text-[var(--color-fg-muted)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:hover:border-[var(--color-accent)]/40 oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:disabled:opacity-50"
            >
              <Sparkles className="oui:size-3 oui:text-[var(--color-accent)]" aria-hidden="true" />
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="oui:p-3">
        <label htmlFor={id} className="oui:sr-only">
          {label}
        </label>
        <div className="oui:flex oui:items-end oui:gap-2 oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:p-2 oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:focus-within:border-[var(--color-accent)] oui:focus-within:ring-2 oui:focus-within:ring-[var(--color-accent)]/20">
          <textarea
            ref={inputRef}
            id={id}
            rows={2}
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            className="oui:max-h-40 oui:min-h-9 oui:grow oui:resize-none oui:bg-transparent oui:text-sm oui:text-[var(--color-fg-base)] oui:placeholder:text-[var(--color-fg-subtle)] oui:focus:outline-none oui:disabled:opacity-60"
          />
          {busy ? (
            <button
              type="button"
              onClick={() => {
                // This button is about to go.
                inputRef.current?.focus();
                onStop?.();
              }}
              aria-label={t.stop}
              className="oui:flex oui:size-8 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-md oui:bg-[var(--color-bg-muted)] oui:text-[var(--color-fg-base)] oui:transition-colors oui:duration-[var(--motion-fast)] oui:hover:bg-[var(--color-danger)]/10 oui:hover:text-[var(--color-danger)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
            >
              {onStop ? (
                <Square className="oui:size-3.5" />
              ) : (
                <Loader2 className="oui:size-4 oui:animate-spin" />
              )}
            </button>
          ) : (
            <button
              type="submit"
              disabled={!value.trim() || disabled}
              aria-label={t.send}
              className="oui:flex oui:size-8 oui:shrink-0 oui:items-center oui:justify-center oui:rounded-md oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)] oui:transition-opacity oui:duration-[var(--motion-fast)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:disabled:opacity-40"
            >
              <Send className="oui:size-3.5" />
            </button>
          )}
        </div>
        <div className="oui:mt-1.5 oui:flex oui:items-center oui:justify-between oui:px-1">
          <span className="oui:text-[0.625rem] oui:text-[var(--color-fg-subtle)]">
            {hint ?? t.hint}
          </span>
          <span role="status">
            {busy ? (
              <span className="oui:inline-flex oui:items-center oui:gap-1 oui:text-[0.625rem] oui:text-[var(--color-fg-muted)]">
                <Loader2 className="oui:size-3 oui:animate-spin" aria-hidden="true" />{' '}
                {t.generating}
              </span>
            ) : output && wasBusy ? (
              <span className="oui:sr-only">{t.done}</span>
            ) : null}
          </span>
        </div>
      </form>
    </div>
  );
}
