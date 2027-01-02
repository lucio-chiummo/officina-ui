import { useFieldLabel } from '@lib/fieldLabel';
import { FormValue } from '@lib/FormValue';
import { useMessages } from '@lib/i18n/context';
import { colorPickerText, commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { readHex } from '@lib/utils/read-hex';
import { forwardRef, useId, useState, type FocusEventHandler } from 'react';

import { Popover } from '../Popover';

export type ColorPickerProps = {
  /** Selected color as a hex string (controlled). */
  value: string;
  /** Called with the new `#rrggbb` value. Not called while a typed value is incomplete. */
  onChange: (hex: string) => void;
  /** Swatch presets shown for quick selection. Falls back to a default palette. */
  presets?: string[];
  /** Field label shown above the picker. */
  label?: string;
  /** Extra classes for the picker container. */
  className?: string;
  /** Element id, applied to the trigger button. */
  id?: string;
  /** Form field name, for native form submission / form libraries. */
  name?: string;
  disabled?: boolean;
  /** Shows the field as invalid. Describe the error with `aria-describedby`. */
  invalid?: boolean;
  /** Same as `invalid`, as `Field` and form libraries set it. */
  'aria-invalid'?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
  /** Id of the element that labels the field. Not needed in a `Field`. The own label comes first. */
  'aria-labelledby'?: string;
  onBlur?: FocusEventHandler<HTMLButtonElement>;
  onFocus?: FocusEventHandler<HTMLButtonElement>;
};

const DEFAULT_PRESETS = [
  '#6366f1', // indigo  (default)
  '#7c3aed', // violet
  '#2563eb', // blue
  '#0891b2', // cyan
  '#059669', // emerald
  '#16a34a', // green
  '#d97706', // amber
  '#dc2626', // red
  '#db2777', // pink
  '#0f172a', // slate-near-black
];

/** The draft lives here, so that closing the picker drops a color nobody finished. */
function HexField({ value, onChange }: Pick<ColorPickerProps, 'value' | 'onChange'>) {
  const t = useMessages('colorPicker', colorPickerText);
  const [draft, setDraft] = useState<string | null>(null);
  const finishDraft = () => {
    if (draft === null) return;
    const hex = readHex(draft, true);
    setDraft(null);
    if (hex && hex !== value.toLowerCase()) onChange(hex);
  };
  return (
    <input
      type="text"
      value={draft ?? value}
      onChange={(e) => {
        setDraft(e.target.value);
        const hex = readHex(e.target.value, false);
        if (hex) onChange(hex);
      }}
      onBlur={finishDraft}
      onKeyDown={(e) => {
        if (e.key !== 'Enter') return;
        // Enter finishes the color; it must not send the form around the picker.
        e.preventDefault();
        finishDraft();
      }}
      spellCheck={false}
      autoComplete="off"
      className="oui:min-w-0 oui:flex-1 oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-2 oui:py-1 oui:font-mono oui:text-xs oui:text-[var(--color-fg-base)]"
      aria-label={t.hex}
    />
  );
}

export const ColorPicker = forwardRef<HTMLButtonElement, ColorPickerProps>(function ColorPicker(
  {
    value: valueProp,
    onChange,
    presets = DEFAULT_PRESETS,
    label,
    className,
    id,
    name,
    disabled,
    'aria-invalid': ariaInvalid,
    invalid = ariaInvalid,
    'aria-describedby': ariaDescribedBy,
    'aria-labelledby': labelledBy,
    onBlur,
    onFocus,
  },
  ref,
) {
  // Form libraries give nothing for a field without a default value.
  const value = (valueProp as string | null | undefined) ?? '';
  const t = useMessages('colorPicker', colorPickerText);
  const ariaLabelledBy = useFieldLabel(id, labelledBy);
  const common = useMessages('common', commonText);
  const generatedId = useId();
  const triggerId = id ?? generatedId;
  const ownLabelId = useId();
  const labelId = label ? ownLabelId : ariaLabelledBy;
  return (
    <div className={cn('oui:flex oui:flex-col oui:gap-1.5', className)}>
      {label ? (
        <span id={labelId} className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">
          {label}
        </span>
      ) : null}
      <FormValue name={name} values={[value]} disabled={disabled} />
      <Popover
        sideOffset={4}
        className="oui:w-56 oui:p-3"
        trigger={
          <button
            type="button"
            ref={ref}
            id={triggerId}
            disabled={disabled}
            aria-describedby={ariaDescribedBy}
            aria-labelledby={labelId ? `${labelId} ${triggerId}` : undefined}
            onBlur={onBlur}
            onFocus={onFocus}
            className={cn(
              'oui:inline-flex oui:w-fit oui:items-center oui:gap-2 oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-base)] oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
              invalid && 'oui:border-[var(--color-danger)]',
              'oui:disabled:cursor-not-allowed oui:disabled:opacity-50',
            )}
            aria-label={t.current(value)}
          >
            <span
              className="oui:size-5 oui:rounded-full oui:border oui:border-[var(--color-border)]"
              style={{ backgroundColor: value }}
            />
            <span className="oui:font-mono oui:text-xs">{value}</span>
          </button>
        }
      >
        <div className="oui:grid oui:grid-cols-5 oui:gap-2">
          {presets.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={t.pick(c)}
              aria-pressed={c.toLowerCase() === value.toLowerCase()}
              onClick={() => onChange(c)}
              className={cn(
                'oui:size-6 oui:rounded-full oui:border-2 oui:transition-opacity oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:opacity-85',
                c.toLowerCase() === value.toLowerCase()
                  ? 'oui:border-[var(--color-fg-base)]'
                  : 'oui:border-transparent',
              )}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        <div className="oui:mt-3 oui:flex oui:items-center oui:gap-2">
          <input
            type="color"
            value={readHex(value, true) ?? '#000000'}
            onChange={(e) => onChange(e.target.value)}
            className="oui:size-8 oui:cursor-pointer oui:rounded oui:border oui:border-[var(--color-border)] oui:bg-transparent"
            aria-label={common.customColor}
          />
          <HexField value={value} onChange={onChange} />
        </div>
      </Popover>
    </div>
  );
});
