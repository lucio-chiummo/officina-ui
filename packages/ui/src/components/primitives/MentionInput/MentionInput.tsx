import { activeOptionClass } from '@lib/activeOption';
import { useMessages } from '@lib/i18n/context';
import { mentionInputText } from '@lib/i18n/messages';
import { isComposing, keepKey } from '@lib/keyboard';
import { useActiveOption } from '@lib/useActiveOption';
import { cn } from '@lib/utils/cn';
import { forwardRef, useEffect, useMemo, useRef, useState, type FocusEventHandler } from 'react';

import { composeRefs } from '../_internal/floating';
import { Chip } from '../Chip';

/** An @ and the start of a name, at the end of the text. Not in an email address. */
const MENTION = /(^|\W)@([\p{L}\p{M}\p{N}_-]*)$/u;

export type MentionOption = { id: string; label: string };

export type MentionInputProps = {
  /** Current text value, including any @-mentions. */
  value: string;
  /** Called with the new text on change. */
  onChange: (value: string) => void;
  /** Candidates shown in the mention autocomplete. */
  options: MentionOption[];
  /** Placeholder text when empty. */
  placeholder?: string;
  /** Element id, for a `<label htmlFor>`. */
  id?: string;
  /** Accessible name, when no `<label>` points at the field. */
  'aria-label'?: string;
  /** Id of an element that describes the field, such as help text. */
  'aria-describedby'?: string;
  /** Form field name. The form sends the text, with its mentions. */
  name?: string;
  disabled?: boolean;
  /** Marks the field as required for native form validation and `aria-required`. */
  required?: boolean;
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
  onBlur?: FocusEventHandler<HTMLTextAreaElement>;
  onFocus?: FocusEventHandler<HTMLTextAreaElement>;
};

/** The ref goes to the text field. */
export const MentionInput = forwardRef<HTMLTextAreaElement, MentionInputProps>(
  function MentionInput(
    {
      value: valueProp,
      onChange,
      options,
      placeholder,
      id,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      name,
      disabled,
      required,
      'aria-invalid': ariaInvalid,
      invalid = ariaInvalid,
      'aria-required': ariaRequired,
      onBlur,
      onFocus,
    },
    ref,
  ) {
    // Form libraries give nothing for a field without a default value.
    const value = (valueProp as string | null | undefined) ?? '';
    const t = useMessages('mentionInput', mentionInputText);
    const fieldRef = useRef<HTMLTextAreaElement>(null);
    const setRef = useMemo(() => composeRefs(ref, fieldRef), [ref]);
    /** Where the user types, which can be before other text. */
    const [caret, setCaret] = useState(value.length);
    const mention = MENTION.exec(value.slice(0, caret));
    const query = mention?.[2] ?? '';
    const [isDismissed, setIsDismissed] = useState(false);
    const matches = useMemo(
      () =>
        options
          .filter((option) => option.label.toLowerCase().includes(query.toLowerCase()))
          .slice(0, 6),
      [options, query],
    );
    const isOpen = !isDismissed && mention !== null;
    const active = useActiveOption(matches, isOpen, id);
    const activeIndex = Math.max(active.index, 0);
    const commitMention = (index: number) => {
      const choice = matches[index];
      if (!choice || !mention) return;
      const before = value.slice(0, caret - query.length - 1) + `@[${choice.label}](${choice.id}) `;
      onChange(before + value.slice(caret));
      nextCaret.current = before.length;
      setCaret(before.length);
      active.setIndex(0);
    };
    /** After a mention: the browser puts the caret at the end of a text that it did not type. */
    const nextCaret = useRef<number | null>(null);
    useEffect(() => {
      if (nextCaret.current === null) return;
      fieldRef.current?.setSelectionRange(nextCaret.current, nextCaret.current);
      nextCaret.current = null;
    }, [value]);

    return (
      <div className="oui:relative">
        <textarea
          ref={setRef}
          id={id}
          name={name}
          disabled={disabled}
          required={required}
          aria-label={ariaLabel}
          aria-describedby={ariaDescribedBy}
          aria-invalid={invalid ? true : undefined}
          aria-required={(required ?? ariaRequired) ? true : undefined}
          aria-autocomplete="list"
          aria-controls={active.controls}
          aria-activedescendant={active.activeId}
          value={value}
          placeholder={placeholder}
          onChange={(event) => {
            onChange(event.target.value);
            setCaret(event.target.selectionStart);
            setIsDismissed(false);
            active.setIndex(0);
          }}
          onSelect={(event) => setCaret(event.currentTarget.selectionStart)}
          onBlur={(event) => {
            setIsDismissed(true);
            onBlur?.(event);
          }}
          onFocus={onFocus}
          onKeyDown={(event) => {
            if (!isOpen || isComposing(event)) return;
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              active.move(1);
            }
            if (event.key === 'ArrowUp') {
              event.preventDefault();
              active.move(-1);
            }
            if (event.key === 'Enter' && matches.length > 0) {
              event.preventDefault();
              commitMention(activeIndex);
            }
            if (event.key === 'Escape') {
              keepKey(event);
              setIsDismissed(true);
            }
          }}
          className={cn(
            'oui:min-h-24 oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-base)] oui:outline-none oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15',
            'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
            'oui:aria-[invalid=true]:border-[var(--color-danger)] oui:aria-[invalid=true]:focus:ring-2 oui:aria-[invalid=true]:focus:ring-[var(--color-danger)]',
          )}
        />
        {isOpen ? (
          <div className="oui:absolute oui:start-0 oui:top-full oui:z-[9997] oui:mt-1 oui:w-56 oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:p-1 oui:shadow-[var(--shadow-xl)] oui:transition-opacity oui:duration-[var(--motion-base)] oui:ease-[var(--ease-emphasized)]">
            {matches.length === 0 ? (
              <p
                role="status"
                className="oui:px-2 oui:py-2 oui:text-xs oui:text-[var(--color-fg-subtle)]"
              >
                {t.empty}
              </p>
            ) : null}
            <div
              id={active.listId}
              role="listbox"
              aria-label={t.label}
              hidden={matches.length === 0}
            >
              {matches.map((option, index) => (
                <button
                  key={option.id}
                  type="button"
                  id={active.optionId(index)}
                  role="option"
                  aria-selected={index === activeIndex}
                  tabIndex={-1}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => commitMention(index)}
                  className={`oui:block oui:w-full oui:rounded-md oui:px-2 oui:py-1.5 oui:text-start oui:text-sm oui:hover:bg-[var(--color-bg-muted)] ${index === activeIndex ? activeOptionClass : ''}`}
                >
                  <Chip size="sm">@{option.label}</Chip>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    );
  },
);
