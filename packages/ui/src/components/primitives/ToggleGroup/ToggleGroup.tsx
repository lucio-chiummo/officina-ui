import type { KeyboardEvent, ReactNode } from 'react';

import { directionOf } from '@lib/useDirection';
import { cn } from '@lib/utils/cn';

export type ToggleOption<T extends string = string> = {
  value: T;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
};

export type ToggleGroupProps<T extends string = string> =
  | {
      /** Single-select mode — only one option active at a time. */
      type: 'single';
      /** The active option value (controlled). */
      value: T;
      /** Called with the newly selected value. */
      onChange: (value: T) => void;
      /** Toggle options to render. */
      options: ToggleOption<T>[];
      /** Extra classes for the toggle container. */
      className?: string;
      /** Accessible label for the group (maps to `aria-label`). */
      ariaLabel?: string;
    }
  | {
      /** Multi-select mode — any number of options active. */
      type: 'multiple';
      /** The active option values (controlled). */
      value: T[];
      /** Called with the next array of active values when any toggle flips. */
      onChange: (value: T[]) => void;
      /** Toggle options to render. */
      options: ToggleOption<T>[];
      /** Extra classes for the toggle container. */
      className?: string;
      /** Accessible label for the group (maps to `aria-label`). */
      ariaLabel?: string;
    };

export function ToggleGroup<T extends string = string>(props: ToggleGroupProps<T>) {
  const active = (value: T) =>
    props.type === 'single' ? props.value === value : props.value.includes(value);
  const toggle = (value: T) => {
    if (props.type === 'single') props.onChange(value);
    else
      props.onChange(
        active(value) ? props.value.filter((item) => item !== value) : [...props.value, value],
      );
  };
  // A radio group is one tab stop: the checked option, or the first when none is.
  const enabled = props.options.filter((option) => !option.disabled);
  const tabStop = (enabled.find((option) => active(option.value)) ?? enabled[0])?.value;
  /** As in a native radio group, the arrow keys move and select. */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (props.type !== 'single') return;
    const rtl = directionOf(event.currentTarget) === 'rtl';
    const step = {
      ArrowDown: 1,
      ArrowUp: -1,
      ArrowRight: rtl ? -1 : 1,
      ArrowLeft: rtl ? 1 : -1,
    }[event.key];
    if (step === undefined) return;
    const radios = [
      ...event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]:enabled'),
    ];
    const index = radios.findIndex((radio) => radio === event.target);
    const next = enabled[(index + step + enabled.length) % enabled.length];
    if (index === -1 || !next) return;
    event.preventDefault();
    radios[enabled.indexOf(next)]?.focus();
    props.onChange(next.value);
  };
  return (
    <div
      onKeyDown={onKeyDown}
      role={props.type === 'single' ? 'radiogroup' : 'group'}
      aria-label={props.ariaLabel}
      className={cn(
        'oui:inline-flex oui:overflow-hidden oui:rounded-[var(--radius-md)] oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)]',
        props.className,
      )}
    >
      {props.options.map((option) => (
        <button
          key={option.value}
          type="button"
          disabled={option.disabled}
          tabIndex={props.type === 'single' && option.value !== tabStop ? -1 : undefined}
          aria-pressed={props.type === 'multiple' ? active(option.value) : undefined}
          aria-checked={props.type === 'single' ? active(option.value) : undefined}
          role={props.type === 'single' ? 'radio' : undefined}
          onClick={() => toggle(option.value)}
          className={cn(
            'oui:inline-flex oui:h-9 oui:items-center oui:gap-2 oui:border-e oui:border-[var(--color-border)] oui:px-3 oui:text-sm oui:font-medium oui:text-[var(--color-fg-muted)] oui:last:border-e-0',
            'oui:transition-[background-color,color] oui:duration-[var(--motion-fast)] oui:ease-[var(--ease-standard)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)] oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none oui:disabled:opacity-45',
            active(option.value) &&
              'oui:bg-[var(--color-accent)] oui:text-[var(--color-accent-contrast)] oui:hover:bg-[var(--color-accent-hover)] oui:hover:text-[var(--color-accent-contrast)]',
          )}
        >
          {option.icon}
          {option.label}
        </button>
      ))}
    </div>
  );
}
