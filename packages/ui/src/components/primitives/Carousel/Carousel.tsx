import { useMessages } from '@lib/i18n/context';
import { carouselText } from '@lib/i18n/messages';
import { cn } from '@lib/utils/cn';
import useEmblaCarousel, { type UseEmblaCarouselType } from 'embla-carousel-react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';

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
  const [emblaRef, emblaApi]: UseEmblaCarouselType = useEmblaCarousel({ loop: true, ...options });
  const [selected, setSelected] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelected(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    onSelect();
  }, [emblaApi, onSelect]);

  return (
    <div className={cn('oui:relative', className)}>
      <div ref={emblaRef} className="oui:overflow-hidden">
        <div className="oui:flex">
          {children.map((child, i) => (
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
            onClick={() => emblaApi?.scrollPrev()}
            className="oui:absolute oui:start-2 oui:top-1/2 oui:-translate-y-1/2 oui:rounded-full oui:bg-[var(--color-bg-base)]/80 oui:p-2 oui:text-[var(--color-fg-muted)] oui:shadow oui:hover:bg-[var(--color-bg-base)]/80 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label={t.next}
            onClick={() => emblaApi?.scrollNext()}
            className="oui:absolute oui:end-2 oui:top-1/2 oui:-translate-y-1/2 oui:rounded-full oui:bg-[var(--color-bg-base)]/80 oui:p-2 oui:text-[var(--color-fg-muted)] oui:shadow oui:hover:bg-[var(--color-bg-base)]/80 oui:focus-visible:ring-2 oui:focus-visible:ring-[var(--color-accent)] oui:focus-visible:outline-none"
          >
            ›
          </button>
        </>
      ) : null}

      {showDots ? (
        <div className="oui:mt-2 oui:flex oui:justify-center">
          {children.map((_, i) => (
            <button
              // eslint-disable-next-line react/no-array-index-key -- dot index matches slide index
              key={i}
              type="button"
              aria-label={t.goTo(i + 1)}
              aria-current={i === selected ? 'true' : undefined}
              onClick={() => emblaApi?.scrollTo(i)}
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
