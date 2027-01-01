import type { CSSProperties, ReactNode } from 'react';

import { cn } from '@lib/utils/cn';

export type MarqueeProps = {
  /** The items that scroll past. */
  children: ReactNode;
  /** Seconds for one full pass. Higher is slower. Defaults to 24. */
  speedSeconds?: number;
  /** Stop the movement, for example from a pause button next to the strip. */
  paused?: boolean;
  /** Extra classes for the strip. */
  className?: string;
};

const GROUP =
  'officina-marquee oui:flex oui:min-w-full oui:shrink-0 oui:items-center oui:justify-around oui:gap-6 oui:pe-6 oui:[--officina-marquee-to:-100%] oui:rtl:[--officina-marquee-to:100%]';

export function Marquee({ children, speedSeconds = 24, paused, className }: MarqueeProps) {
  return (
    <div
      data-paused={paused ? '' : undefined}
      className={cn(
        'officina-marquee-strip oui:flex oui:overflow-hidden oui:whitespace-nowrap',
        className,
      )}
      style={{ '--officina-marquee-speed': `${speedSeconds}s` } as CSSProperties}
    >
      <div className={GROUP}>{children}</div>
      {/* The copy that fills the gap at the end: only for the eye. */}
      <div
        aria-hidden="true"
        // Set here because React 18 and 19 disagree on the value of `inert`.
        ref={(node) => {
          node?.toggleAttribute('inert', true);
        }}
        className={GROUP}
      >
        {children}
      </div>
    </div>
  );
}
