import { useMessages } from '@lib/i18n/context';
import { passwordInputText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useMemo, useState, type InputHTMLAttributes } from 'react';

import { Progress } from '../Progress';

export type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  /** Show a live password-strength meter below the field. */
  showStrength?: boolean;
  /** Accessible label for the reveal toggle (show state). */
  revealLabel?: string;
  /** Accessible label for the reveal toggle (hide state). */
  hideLabel?: string;
  /** Mark the field invalid for validation styling. */
  invalid?: boolean;
};

function scorePassword(value: string) {
  let score = 0;
  if (value.length >= 8) score += 25;
  if (/[A-Z]/.test(value)) score += 25;
  if (/[0-9]/.test(value)) score += 25;
  if (/[^A-Za-z0-9]/.test(value)) score += 25;
  return score;
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    {
      showStrength,
      revealLabel: revealLabelProp,
      hideLabel: hideLabelProp,
      value,
      className,
      'aria-invalid': ariaInvalid,
      invalid = ariaInvalid === true || ariaInvalid === 'true',
      ...props
    },
    ref,
  ) {
    const t = useMessages('passwordInput', passwordInputText);
    const revealLabel = revealLabelProp ?? t.show;
    const hideLabel = hideLabelProp ?? t.hide;
    const [visible, setVisible] = useState(false);
    const score = useMemo(() => scorePassword(String(value ?? '')), [value]);
    return (
      <div className={className}>
        <div className="oui:relative">
          <input
            ref={ref}
            type={visible ? 'text' : 'password'}
            value={value}
            aria-invalid={invalid ? true : undefined}
            className={cn(
              'oui:block oui:h-9 oui:w-full oui:rounded-md oui:border oui:border-[var(--color-border-input)] oui:bg-[var(--color-bg-base)] oui:px-3 oui:pe-10 oui:text-sm oui:outline-none oui:focus:border-[var(--color-accent)] oui:focus:ring-3 oui:focus:ring-[var(--color-accent)]/15',
              invalid &&
                'oui:border-[var(--color-danger)] oui:focus:border-[var(--color-danger)] oui:focus:ring-2 oui:focus:ring-[var(--color-danger)]',
            )}
            {...props}
          />
          <button
            type="button"
            aria-label={visible ? hideLabel : revealLabel}
            onClick={() => setVisible((next) => !next)}
            className="oui:absolute oui:end-2 oui:top-1/2 oui:-translate-y-1/2 oui:rounded oui:p-1 oui:text-[var(--color-fg-subtle)] oui:hover:bg-[var(--color-bg-muted)] oui:hover:text-[var(--color-fg-base)]"
          >
            {visible ? <EyeOff className="oui:size-4" /> : <Eye className="oui:size-4" />}
          </button>
        </div>
        {showStrength ? (
          <Progress
            className="oui:mt-2"
            value={score}
            size="sm"
            variant={score > 70 ? 'success' : score > 40 ? 'warning' : 'danger'}
            showValue
            ariaLabel={t.strength}
          />
        ) : null}
      </div>
    );
  },
);
