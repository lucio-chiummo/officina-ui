import { Popover, PopoverButton, PopoverPanel } from '@headlessui/react';
import { useMessages } from '@lib/i18n/context';
import { colorPickerText, commonText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { forwardRef, type FocusEventHandler } from 'react';

export type ColorPickerProps = {
  /** Selected color as a hex string (controlled). */
  value: string;
  /** Called with the new hex value when the color changes. */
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
  /** Marks the field invalid for validation styling and `aria-invalid`. */
  invalid?: boolean;
  /** Id(s) of element(s) describing the field (helper/error text). */
  'aria-describedby'?: string;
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

export const ColorPicker = forwardRef<HTMLButtonElement, ColorPickerProps>(function ColorPicker(
  {
    value,
    onChange,
    presets = DEFAULT_PRESETS,
    label,
    className,
    id,
    name,
    disabled,
    invalid,
    'aria-describedby': ariaDescribedBy,
    onBlur,
    onFocus,
  },
  ref,
) {
  const t = useMessages('colorPicker', colorPickerText);
  const common = useMessages('common', commonText);
  return (
    <div className={cn('oui:flex oui:flex-col oui:gap-1.5', className)}>
      {label ? (
        <span className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">{label}</span>
      ) : null}
      <Popover className="oui:relative">
        <PopoverButton
          ref={ref}
          id={id}
          name={name}
          {...(disabled !== undefined ? { disabled } : {})}
          aria-describedby={ariaDescribedBy}
          onBlur={onBlur}
          onFocus={onFocus}
          className={cn(
            'oui:inline-flex oui:items-center oui:gap-2 oui:rounded-md oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:py-2 oui:text-sm oui:text-[var(--color-fg-base)] oui:transition-[border-color,box-shadow] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)]',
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
        </PopoverButton>
        <PopoverPanel
          anchor="bottom start"
          className="oui:z-[9997] oui:mt-1 oui:w-56 oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-strong)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:shadow-[var(--shadow-xl)] oui:transition-opacity oui:duration-[var(--motion-base)] oui:ease-[var(--ease-standard)]"
        >
          <div className="oui:grid oui:grid-cols-5 oui:gap-2">
            {presets.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={t.pick(c)}
                onClick={() => onChange(c)}
                className={cn(
                  'oui:size-6 oui:rounded-full oui:border-2 oui:transition-opacity oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:opacity-85',
                  c === value ? 'oui:border-[var(--color-fg-base)]' : 'oui:border-transparent',
                )}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
          <div className="oui:mt-3 oui:flex oui:items-center oui:gap-2">
            <input
              type="color"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              className="oui:size-8 oui:cursor-pointer oui:rounded oui:border oui:border-[var(--color-border)] oui:bg-transparent"
              aria-label={common.customColor}
            />
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              pattern="^#[0-9a-fA-F]{6}$"
              className="oui:flex-1 oui:rounded-md oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:px-2 oui:py-1 oui:font-mono oui:text-xs oui:text-[var(--color-fg-base)]"
              aria-label={t.hex}
            />
          </div>
        </PopoverPanel>
      </Popover>
    </div>
  );
});
