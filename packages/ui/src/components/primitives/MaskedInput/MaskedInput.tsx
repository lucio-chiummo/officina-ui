import { cn } from '@lib/utils/cn';
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEventHandler,
} from 'react';

/**
 * Mask tokens:
 *   9 — digit (0-9)
 *   a — letter (A-Z, a-z)
 *   * — alphanumeric
 * Any other character is a literal and is inserted automatically.
 * Example masks: "(999) 999-9999", "99/99/9999", "aa-9999", "99:99"
 */
export type MaskedInputProps = {
  /** Mask pattern; `9` = digit, `a` = letter, `*` = alphanumeric (e.g. "(999) 999-9999"). */
  mask: string;
  /** Current (masked) value. */
  value: string;
  /** Called with the masked value on input. */
  onChange: (value: string) => void;
  /** Visible label above the field. */
  label?: string;
  placeholder?: string;
  disabled?: boolean;
  /** Mark the field invalid for validation styling. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  required?: boolean;
  /** Overrides the auto-generated id (e.g. to pair with `FormControl`). */
  id?: string;
  name?: string;
  onBlur?: FocusEventHandler<HTMLInputElement>;
  onFocus?: FocusEventHandler<HTMLInputElement>;
  className?: string;
  /** Accessible name when no visible label is present. */
  'aria-label'?: string;
  'aria-describedby'?: string;
  /** Same as `required`, but only for screen readers, as `Field` sets it. */
  'aria-required'?: boolean;
};

const TOKEN_PATTERNS: Record<string, RegExp> = {
  '9': /\d/,
  a: /[a-zA-Z]/,
  '*': /[a-zA-Z0-9]/,
};

export function applyMask(raw: string, mask: string): string {
  let out = '';
  let rawIdx = 0;
  for (const maskChar of mask) {
    if (rawIdx >= raw.length) break;
    const pattern = TOKEN_PATTERNS[maskChar];
    if (pattern) {
      while (rawIdx < raw.length && !pattern.test(raw[rawIdx] ?? '')) rawIdx += 1;
      if (rawIdx >= raw.length) break;
      out += raw[rawIdx];
      rawIdx += 1;
    } else {
      out += maskChar;
      if (raw[rawIdx] === maskChar) rawIdx += 1;
    }
  }
  return out;
}

export const MaskedInput = forwardRef<HTMLInputElement, MaskedInputProps>(function MaskedInput(
  {
    mask,
    value: valueProp,
    onChange,
    label,
    placeholder,
    disabled,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    required,
    'aria-required': ariaRequired,
    id: idProp,
    name,
    onBlur,
    onFocus,
    className,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedby,
  },
  ref,
) {
  // Form libraries give nothing for an empty field, and React would leave the old text in it.
  const value = (valueProp as string | null | undefined) ?? '';
  const generatedId = useId();
  const id = idProp ?? generatedId;

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const field = event.target;
    const text = field.value;
    const masked = applyMask(text, mask);
    if (masked !== text) {
      // Written here: a new value from React would send the caret to the end, also in the middle of
      // a correction.
      const caret = applyMask(text.slice(0, field.selectionStart ?? text.length), mask).length;
      field.value = masked;
      field.setSelectionRange(caret, caret);
    }
    onChange(masked);
  };

  /** Where the caret goes after a paste that is written here. */
  const nextCaret = useRef<{ field: HTMLInputElement; at: number } | null>(null);
  useEffect(() => {
    const { field, at } = nextCaret.current ?? {};
    nextCaret.current = null;
    field?.setSelectionRange(at ?? null, at ?? null);
  }, [value]);
  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const field = event.currentTarget;
    const before = field.value.slice(0, field.selectionStart ?? field.value.length);
    const after = field.value.slice(field.selectionEnd ?? field.value.length);
    const text = before + event.clipboardData.getData('text');
    // The browser cuts a text at `maxLength` before the mask takes out what does not belong in it:
    // "123 456" would lose its last digit.
    if (after || text.length <= mask.length) return;
    event.preventDefault();
    const masked = applyMask(text, mask);
    if (masked === value) return;
    nextCaret.current = { field, at: masked.length };
    onChange(masked);
  };

  return (
    <div className={cn('oui:flex oui:flex-col oui:gap-1.5', className)}>
      {label ? (
        <label htmlFor={id} className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
          {label}
        </label>
      ) : null}
      <input
        ref={ref}
        id={id}
        name={name}
        type="text"
        inputMode={/^[^9]*9/.test(mask) && !/[a*]/.test(mask) ? 'numeric' : 'text'}
        value={value}
        onChange={handleChange}
        onPaste={handlePaste}
        onBlur={onBlur}
        onFocus={onFocus}
        placeholder={placeholder ?? mask.replace(/9/g, '0').replace(/a/g, 'A').replace(/\*/g, '#')}
        disabled={Boolean(disabled)}
        required={required}
        aria-label={ariaLabel ?? label}
        aria-invalid={invalid ? true : undefined}
        aria-required={(required ?? ariaRequired) ? true : undefined}
        aria-describedby={ariaDescribedby}
        maxLength={mask.length}
        className={cn(
          'oui:block oui:h-9 oui:w-full oui:rounded-md oui:border oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-base)]',
          'oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
          'oui:placeholder:text-[var(--color-fg-subtle)]',
          'oui:focus:outline-none oui:focus-visible:border-[var(--color-accent)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)]/20',
          'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
          invalid
            ? 'oui:border-[var(--color-danger)] oui:focus-visible:border-[var(--color-danger)] oui:focus-visible:ring-[var(--color-danger)]'
            : 'oui:border-[var(--color-border-input)]',
        )}
      />
    </div>
  );
});
