import { useMessages } from '@lib/i18n/context';
import { carouselText } from '@lib/i18n/messages';
import { useDirection } from '@lib/useDirection';
import { cn } from '@lib/utils/cn';
import useEmblaCarousel, { type UseEmblaCarouselType } from 'embla-carousel-react';
import { Children, useEffect, useRef, useState, type ReactNode } from 'react';

type CarouselProps = {
  /** Slides to render, one per child. */
  children: ReactNode[];
  /** Embla carousel options (loop, align, drag, etc.). */
  options?: Parameters<typeof useEmblaCarousel>[0];
  /** Extra classes for the carousel container. */
  className?: string;
  /** Show the dot pagination indicators. */
  showDots?: boolean;
  /** Show the previous/next arrow controls. */
  showArrows?: boolean;
};

export function Carousel({
  children,
  options,
  className,
  showDots = true,
  showArrows = true,
}: CarouselProps) {
  const t = useMessages('carousel', carouselText);
  // Without `false` and `null`, which would be empty slides.
  const slides = Children.toArray(children);
  const rootRef = useRef<HTMLDivElement>(null);
  const direction = useDirection(rootRef);
  const [emblaRef, emblaApi]: UseEmblaCarouselType = useEmblaCarousel({
    loop: true,
    direction,
    ...options,
  });
  const [selected, setSelected] = useState(0);
  /** Fewer than the slides when `options` scroll several at a time. */
  const [stops, setStops] = useState(slides.length);

  /** Whether the user chose the slide. Slides that change by themselves are not announced. */
  const [isChosen, setIsChosen] = useState(false);

  useEffect(() => {
    if (!emblaApi) return undefined;
    const onSelect = () => {
      const index = emblaApi.selectedScrollSnap();
      setSelected(index);
      setStops(emblaApi.scrollSnapList().length);
      // Links in the slides that do not show must not be reachable.
      const shown = emblaApi.internalEngine().slideRegistry[index] ?? [index];
      emblaApi.slideNodes().forEach((slide, i) => {
        slide.toggleAttribute('inert', !shown.includes(i));
      });
    };
    emblaApi.on('select', onSelect).on('reInit', onSelect);
    onSelect();
    return () => {
      emblaApi.off('select', onSelect).off('reInit', onSelect);
    };
  }, [emblaApi]);

  const choose = (scroll: () => void) => {
    setIsChosen(true);
    scroll();
  };

  return (
    <div ref={rootRef} className={cn('oui:relative', className)}>
      <div role="status" className="oui:sr-only">
        {isChosen ? t.position(selected + 1, stops) : null}
      </div>
      <div ref={emblaRef} className="oui:overflow-hidden">
        <div className="oui:flex">
          {slides.map((child, i) => (
            // eslint-disable-next-line react/no-array-index-key -- carousel slide order is stable per parent
            <div key={i} className="oui:min-w-0 oui:shrink-0 oui:grow oui:basis-full">
              {child}
            </div>
          ))}
        </div>
      </div>

      {showArrows ? (
        <>
          <button
            type="button"
            aria-label={t.previous}
            onClick={() => choose(() => emblaApi?.scrollPrev())}
            className="oui:absolute oui:start-2 oui:top-1/2 oui:-translate-y-1/2 oui:rounded-full oui:bg-[var(--color-bg-base)]/80 oui:p-2 oui:text-[var(--color-fg-muted)] oui:shadow oui:hover:bg-[var(--color-bg-base)]/80 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
          >
            <span className="oui:inline-block oui:rtl:-scale-x-100">‹</span>
          </button>
          <button
            type="button"
            aria-label={t.next}
            onClick={() => choose(() => emblaApi?.scrollNext())}
            className="oui:absolute oui:end-2 oui:top-1/2 oui:-translate-y-1/2 oui:rounded-full oui:bg-[var(--color-bg-base)]/80 oui:p-2 oui:text-[var(--color-fg-muted)] oui:shadow oui:hover:bg-[var(--color-bg-base)]/80 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
          >
            <span className="oui:inline-block oui:rtl:-scale-x-100">›</span>
          </button>
        </>
      ) : null}

      {showDots ? (
        <div className="oui:mt-2 oui:flex oui:flex-wrap oui:justify-center">
          {Array.from({ length: stops }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={t.goTo(i + 1)}
              aria-current={i === selected ? 'true' : undefined}
              onClick={() => choose(() => emblaApi?.scrollTo(i))}
              // A 24px target around the 8px dot (WCAG 2.5.8).
              className="oui:inline-flex oui:size-6 oui:items-center oui:justify-center oui:rounded-full oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'oui:size-2 oui:rounded-full oui:transition-colors',
                  i === selected
                    ? 'oui:bg-[var(--color-accent)]'
                    : 'oui:bg-[var(--color-border-strong)]',
                )}
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
