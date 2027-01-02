import type { ReactNode } from 'react';

import { useMessages } from '@lib/i18n/context';
import { errorStateText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';

type ErrorStateProps = {
  /** Heading. Defaults to "Something went wrong", in the language of `OfficinaProvider`. */
  title?: string;
  message?: string;
  retry?: ReactNode;
  className?: string;
};

export function ErrorState({ title: titleProp, message, retry, className }: ErrorStateProps) {
  const t = useMessages('errorState', errorStateText);
  const title = titleProp ?? t.title;
  return (
    <div
      role="alert"
      className={cn(
        'oui:flex oui:flex-col oui:items-center oui:justify-center oui:gap-3 oui:rounded-lg oui:border oui:border-[var(--color-danger-border)] oui:bg-[var(--color-danger-bg)] oui:p-8 oui:text-center',
        className,
      )}
    >
      <h3 className="oui:max-w-full oui:text-sm oui:font-semibold oui:text-[var(--color-danger-fg)]">
        {title}
      </h3>
      {message ? (
        <p className="oui:w-full oui:max-w-md oui:text-sm oui:text-[var(--color-danger-fg)]">
          {message}
        </p>
      ) : null}
      {retry}
    </div>
  );
}
