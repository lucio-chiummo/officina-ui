import { useMessages } from '@lib/i18n/context';
import { mapText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import { MapPin } from 'lucide-react';

export interface MapMarker {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface MapProps {
  /** Pins to render on the map. */
  markers?: MapMarker[];
  /** Map height in px. */
  height?: number;
  /** Extra classes for the map container. */
  className?: string;
}

export function Map({ markers = [], height = 320, className }: MapProps) {
  const t = useMessages('map', mapText);
  return (
    <div
      className={cn(
        'oui:relative oui:w-full oui:overflow-hidden oui:rounded-lg oui:border oui:border-[var(--color-border)] oui:bg-[linear-gradient(135deg,var(--color-bg-muted)_25%,transparent_25%),linear-gradient(225deg,var(--color-bg-muted)_25%,transparent_25%),linear-gradient(45deg,var(--color-bg-muted)_25%,transparent_25%),linear-gradient(315deg,var(--color-bg-muted)_25%,var(--color-bg-base)_25%)] oui:bg-[length:32px_32px] oui:bg-[position:16px_0,16px_0,0_0,0_0]',
        className,
      )}
      style={{ height }}
      // A list, so that screen readers get the names of the markers.
      role={markers.length > 0 ? 'list' : 'img'}
      aria-label={t.label}
    >
      {markers.map((marker) => (
        <span
          key={marker.id}
          role="listitem"
          className="oui:absolute oui:flex oui:-translate-x-1/2 oui:-translate-y-full oui:items-center oui:gap-1 oui:rounded-full oui:bg-[var(--color-accent)] oui:px-2 oui:py-1 oui:text-xs oui:font-medium oui:text-[var(--color-accent-contrast)] oui:shadow-[var(--shadow-md)]"
          style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
        >
          <span
            aria-hidden="true"
            className="oui:absolute oui:top-full oui:left-1/2 oui:size-5 oui:-translate-x-1/2 oui:-translate-y-1/2 oui:animate-ping oui:rounded-full oui:bg-[var(--color-accent)]/30"
          />
          <MapPin className="oui:size-3" aria-hidden />
          {marker.label}
        </span>
      ))}
    </div>
  );
}
