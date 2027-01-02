import { cn } from '@officina/ui/internal';
import { lazy, Suspense, useCallback, useMemo } from 'react';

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
  // react-player does not pass the poster on.
  const setPoster = useCallback(
    (media: HTMLElement | null) => {
      if (poster) media?.setAttribute('poster', poster);
      else media?.removeAttribute('poster');
    },
    [poster],
  );
  // react-player sets volume and speed back whenever it renders, so it must not do that with the
  // page around it. Nor does it get `playing`, which would pause what the user has started.
  const player = useMemo(
    () => <ReactPlayer ref={setPoster} src={src} controls={controls} width="100%" height="100%" />,
    [controls, setPoster, src],
  );
  return (
    <div
      className={cn(
        'oui:aspect-video oui:w-full oui:overflow-hidden oui:rounded-lg oui:bg-black',
        // Around the player: an outline of the video itself is cut off here.
        'oui:has-focus-visible:outline-2 oui:has-focus-visible:outline-offset-2 oui:has-focus-visible:outline-[var(--color-accent)]',
        className,
      )}
    >
      <Suspense fallback={null}>{player}</Suspense>
    </div>
  );
}
