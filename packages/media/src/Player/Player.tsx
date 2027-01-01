import { cn } from '@officina/ui/internal';
import { lazy, Suspense } from 'react';

const ReactPlayer = lazy(() => import('react-player'));

type PlayerProps = {
  /** Media source URL. */
  src: string;
  /** Poster image shown before playback. */
  poster?: string;
  /** Show native playback controls. Defaults to `true`. */
  controls?: boolean;
  /** Extra classes for the player element. */
  className?: string;
};

export function Player({ src, poster, controls = true, className }: PlayerProps) {
  return (
    <div
      className={cn(
        'oui:aspect-video oui:w-full oui:overflow-hidden oui:rounded-lg oui:bg-black',
        // Around the player: an outline of the video itself is cut off here.
        'oui:has-focus-visible:outline-2 oui:has-focus-visible:outline-offset-2 oui:has-focus-visible:outline-[var(--color-accent)]',
        className,
      )}
    >
      <Suspense fallback={null}>
        <ReactPlayer
          src={src}
          playing={false}
          controls={controls}
          width="100%"
          height="100%"
          poster={poster}
        />
      </Suspense>
    </div>
  );
}
