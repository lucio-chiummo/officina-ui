import { useMessages, useOfficina } from '@lib/i18n/context';
import { timePickerText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Clock } from 'lucide-react';

import { Button } from '../Button';
import { NumberInput } from '../NumberInput';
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

export function TimePicker({
  value,
  onChange,
  showSeconds,
  hour12,
  label: labelProp,
  disabled,
}: TimePickerProps) {
  const t = useMessages('timePicker', timePickerText);
  const label = labelProp ?? t.label;
  const { locale } = useOfficina();
  const isAfternoon = value.hours >= 12;
  const shownHours = hour12 ? value.hours % 12 || 12 : value.hours;
  const display = `${pad(shownHours)}:${pad(value.minutes)}${showSeconds ? `:${pad(value.seconds ?? 0)}` : ''}${hour12 ? ` ${periodName(value.hours, locale)}` : ''}`;
  return (
    <Popover
      trigger={
        <Button
          variant="secondary"
          aria-label={`${label}: ${display}`}
          className="oui:min-w-40 oui:justify-start oui:border-[var(--color-border-input)] oui:font-normal"
          {...(disabled !== undefined ? { disabled } : {})}
        >
          <Clock className="oui:size-4" />
          {display}
        </Button>
      }
      className="oui:w-[min(360px,94vw)]"
    >
      <div className="oui:space-y-3">
        <p className="oui:text-sm oui:font-medium oui:text-[var(--color-fg-base)]">{label}</p>
        {/* Hours come first in every language. */}
        <div
          dir="ltr"
          className={cn('oui:grid oui:gap-2', showSeconds ? 'oui:grid-cols-3' : 'oui:grid-cols-2')}
        >
          <NumberInput
            value={shownHours}
            onChange={(hours) =>
              onChange({
                ...value,
                hours: hour12 ? ((hours ?? 0) % 12) + (isAfternoon ? 12 : 0) : (hours ?? 0),
              })
            }
            min={hour12 ? 1 : 0}
            max={hour12 ? 12 : 23}
            ariaLabel={t.hours}
            showSteppers={false}
            {...(disabled !== undefined ? { disabled } : {})}
          />
          <NumberInput
            value={value.minutes}
            onChange={(minutes) => onChange({ ...value, minutes: minutes ?? 0 })}
            min={0}
            max={59}
            ariaLabel={t.minutes}
            showSteppers={false}
            {...(disabled !== undefined ? { disabled } : {})}
          />
          {showSeconds ? (
            <NumberInput
              value={value.seconds ?? 0}
              onChange={(seconds) => onChange({ ...value, seconds: seconds ?? 0 })}
              min={0}
              max={59}
              ariaLabel={t.seconds}
              showSteppers={false}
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
                pressed={isAfternoon === afternoon}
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
  );
}
