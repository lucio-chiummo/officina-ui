import { useScrollLock } from '@hooks/useScrollLock';
import { useMessages } from '@lib/i18n/context';
import { commonText, spotlightText } from '@lib/i18n/messages';
import { useDialogFocus } from '@lib/useDialogFocus';
import { useEscape } from '@lib/useEscape';
import { cn } from '@lib/utils/cn';
import { SearchInput } from '@primitives/SearchInput';
import { useState } from 'react';

export interface SpotlightProps {
  /** Whether the spotlight overlay is open. */
  open: boolean;
  /** Called when the open state changes (Esc, overlay click). */
  onOpenChange: (open: boolean) => void;
  /** Current search query. */
  value: string;
  /** Called with the new query on input. */
  onChange: (value: string) => void;
  /** Result list rendered below the input. */
  children?: React.ReactNode;
  /** Placeholder text for the search input. */
  placeholder?: string;
}

export function Spotlight({
  open,
  onOpenChange,
  value,
  onChange,
  children,
  placeholder: placeholderProp,
}: SpotlightProps) {
  const t = useMessages('spotlight', spotlightText);
  const common = useMessages('common', commonText);
  const placeholder = placeholderProp ?? common.search;
  const [dialog, setDialog] = useState<HTMLDivElement | null>(null);
  useDialogFocus(dialog, open);
  useEscape(open, () => onOpenChange(false));
  useScrollLock(open);

  if (!open) return null;
  return (
    <div
      className="oui:fixed oui:inset-0 oui:z-50 oui:bg-black/40 oui:p-4"
      ref={setDialog}
      role="dialog"
      aria-modal="true"
      aria-label={common.search}
      data-officina-modal=""
      tabIndex={-1}
    >
      <button
        aria-label={t.close}
        // Escape does the same with the keyboard, and focus starts in the search field.
        tabIndex={-1}
        className="oui:absolute oui:inset-0 oui:cursor-default"
        onClick={() => onOpenChange(false)}
      />
      <div
        className={cn(
          'oui:relative oui:mx-auto oui:mt-[10vh] oui:max-w-2xl oui:rounded-xl oui:border oui:border-[var(--color-border)] oui:bg-[var(--color-bg-base)] oui:p-3 oui:shadow-[var(--shadow-xl)]',
        )}
      >
        <SearchInput value={value} onChange={onChange} placeholder={placeholder} />
        <div className="oui:mt-3 oui:max-h-[55vh] oui:overflow-auto">{children}</div>
      </div>
    </div>
  );
}
