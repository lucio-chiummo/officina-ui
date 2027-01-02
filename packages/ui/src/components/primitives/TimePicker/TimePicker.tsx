import { useFieldLabel } from '@lib/fieldLabel';
import { FormValue } from '@lib/FormValue';
import { useMessages, useOfficina } from '@lib/i18n/context';
import { timePickerText } from '@lib/i18n/messages';
import { LocalText } from '@lib/LocalText';
import { cn } from '@lib/utils/cn';
import { Clock } from 'lucide-react';
import { forwardRef, useId, useState, type FocusEventHandler } from 'react';

import { Button } from '../Button';
import { NumberInput, type NumberInputProps } from '../NumberInput';
import { Popover } from '../Popover';
import { ToggleButton } from '../ToggleButton';

/** `hours` is always 0 to 23, also with a 12-hour clock. */
export type TimeValue = { hours: number; minutes: number; seconds?: number };

export type TimePickerProps = {
  /** Selected time ({ hours, minutes, seconds? }). */
  value: TimeValue;
  /** Called with the new time on change. */
  onChange: (value: TimeValue) => void;
  /** Show a seconds field. */
  showSeconds?: boolean;
  /** Show a 12-hour clock with AM and PM. The value stays 0 to 23. */
  hour12?: boolean;
  /** Names the field for screen readers, and heads the popup. */
  label?: string;
  /** Disable the control. */
  disabled?: boolean;
  /** Id of the button, for a label on the page. */
  id?: string;
  /** Form field name. The form sends the time as `09:30`, or `09:30:00` with `showSeconds`. */
  name?: string;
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

function pad(value: number) {
  return String(value).padStart(2, '0');
}

/** "AM" or "PM" in the language of the app. */
function periodName(hours: number, locale = 'en-US') {
  return (
    new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
      .formatToParts(Date.UTC(2026, 0, 1, hours))
      .find((part) => part.type === 'dayPeriod')?.value ?? (hours < 12 ? 'AM' : 'PM')
  );
}

/** Empty while the user replaces its number. The time keeps the old one until there is a new one. */
function TimePart({
  value,
  onChange,
  ...props
}: Omit<NumberInputProps, 'value' | 'onChange'> & {
  value: number | null;
  onChange: (value: number) => void;
}) {
  const [isEmpty, setIsEmpty] = useState(false);
  return (
    <NumberInput
      {...props}
      showSteppers={false}
      value={isEmpty ? null : value}
      onChange={(next) => {
        setIsEmpty(next === null);
        if (next !== null) onChange(next);
      }}
      onBlur={() => setIsEmpty(false)}
    />
  );
}

/** The ref goes to the button. */
export const TimePicker = forwardRef<HTMLButtonElement, TimePickerProps>(function TimePicker(
  {
    value: valueProp,
    onChange,
    showSeconds,
    hour12,
    label: labelProp,
    disabled,
    id,
    name,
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
  const isEmpty = !(valueProp as TimeValue | null | undefined);
  const value = isEmpty ? { hours: 0, minutes: 0 } : valueProp;
  const ariaLabelledBy = useFieldLabel(id, labelledBy);
  const t = useMessages('timePicker', timePickerText);
  const label = labelProp ?? t.label;
  const { locale } = useOfficina();
  const valueId = useId();
  const isAfternoon = value.hours >= 12;
  const shownHours = hour12 ? value.hours % 12 || 12 : value.hours;
  const display = isEmpty
    ? `--:--${showSeconds ? ':--' : ''}`
    : `${pad(shownHours)}:${pad(value.minutes)}${showSeconds ? `:${pad(value.seconds ?? 0)}` : ''}${hour12 ? ` ${periodName(value.hours, locale)}` : ''}`;
  return (
    <>
      <FormValue
        name={name}
        values={[
          isEmpty
            ? ''
            : `${pad(value.hours)}:${pad(value.minutes)}${showSeconds ? `:${pad(value.seconds ?? 0)}` : ''}`,
        ]}
        disabled={disabled}
      />
      <Popover
        trigger={
          <Button
            ref={ref}
            variant="secondary"
            id={id}
            aria-label={`${label}: ${display}`}
            aria-labelledby={
              !labelProp && ariaLabelledBy ? `${ariaLabelledBy} ${valueId}` : undefined
            }
            aria-describedby={ariaDescribedBy}
            onBlur={onBlur}
            onFocus={onFocus}
            className={cn(
              'oui:min-w-40 oui:justify-start oui:border-[var(--color-border-input)] oui:font-normal',
              invalid && 'oui:border-[var(--color-danger)]',
            )}
            {...(disabled !== undefined ? { disabled } : {})}
          >
            <Clock className="oui:size-4" />
            <LocalText id={valueId}>{display}</LocalText>
          </Button>
        }
        className="oui:w-[min(360px,94vw)]"
      >
        <div className="oui:space-y-3">
          <p className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">{label}</p>
          {/* Hours come first in every language. */}
          <div
            dir="ltr"
            className={cn(
              'oui:grid oui:gap-2',
              showSeconds ? 'oui:grid-cols-3' : 'oui:grid-cols-2',
            )}
          >
            <TimePart
              value={isEmpty ? null : shownHours}
              onChange={(hours) =>
                onChange({
                  ...value,
                  hours: hour12 ? (hours % 12) + (isAfternoon ? 12 : 0) : hours,
                })
              }
              min={hour12 ? 1 : 0}
              max={hour12 ? 12 : 23}
              ariaLabel={t.hours}
              {...(disabled !== undefined ? { disabled } : {})}
            />
            <TimePart
              value={isEmpty ? null : value.minutes}
              onChange={(minutes) => onChange({ ...value, minutes })}
              min={0}
              max={59}
              ariaLabel={t.minutes}
              {...(disabled !== undefined ? { disabled } : {})}
            />
            {showSeconds ? (
              <TimePart
                value={isEmpty ? null : (value.seconds ?? 0)}
                onChange={(seconds) => onChange({ ...value, seconds })}
                min={0}
                max={59}
                ariaLabel={t.seconds}
                {...(disabled !== undefined ? { disabled } : {})}
              />
            ) : null}
          </div>
          {hour12 ? (
            <div role="group" aria-label={t.period} className="oui:flex oui:gap-2">
              {[false, true].map((afternoon) => (
                <ToggleButton
                  key={String(afternoon)}
                  size="sm"
                  pressed={!isEmpty && isAfternoon === afternoon}
                  onPressedChange={() =>
                    onChange({ ...value, hours: (value.hours % 12) + (afternoon ? 12 : 0) })
                  }
                  {...(disabled !== undefined ? { disabled } : {})}
                >
                  {periodName(afternoon ? 12 : 0, locale)}
                </ToggleButton>
              ))}
            </div>
          ) : null}
        </div>
      </Popover>
    </>
  );
});
