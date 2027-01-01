import { Ban, Check, Circle, Loader2, X } from 'lucide-react';

export type Status = 'pending' | 'running' | 'done' | 'error' | 'denied';

export function StatusIcon({ status }: { status: Status }) {
  if (status === 'running') {
    return (
      <Loader2
        className="oui:size-4 oui:shrink-0 oui:animate-spin oui:text-[var(--color-accent)] oui:motion-reduce:animate-none"
        aria-hidden="true"
      />
    );
  }
  if (status === 'done') {
    return (
      <Check
        className="oui:size-4 oui:shrink-0 oui:text-[var(--color-success)]"
        aria-hidden="true"
      />
    );
  }
  if (status === 'error') {
    return (
      <X className="oui:size-4 oui:shrink-0 oui:text-[var(--color-danger)]" aria-hidden="true" />
    );
  }
  if (status === 'denied') {
    return (
      <Ban
        className="oui:size-4 oui:shrink-0 oui:text-[var(--color-fg-muted)]"
        aria-hidden="true"
      />
    );
  }
  return (
    <Circle
      className="oui:size-4 oui:shrink-0 oui:text-[var(--color-fg-subtle)]"
      aria-hidden="true"
    />
  );
}
