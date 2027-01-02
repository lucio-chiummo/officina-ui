import { lightboxText, useMessages } from '@officina/ui/internal';
import { useState } from 'react';
import Lightbox, { type SlideImage } from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';

type ImageLightboxProps = {
  /** Whether the lightbox is open (controlled). */
  open: boolean;
  /** Called when the lightbox is dismissed. */
  onClose: () => void;
  /** Images to display in the gallery. */
  slides: SlideImage[];
  /** Zero-based index of the slide shown first. Defaults to `0`. */
  startIndex?: number;
};

export function ImageLightbox({ open, onClose, slides, startIndex = 0 }: ImageLightboxProps) {
  const t = useMessages('lightbox', lightboxText);
  // The library goes to `index` whenever it gets a new list, such as one written in the JSX of a
  // page that renders again. So it must be the slide that people are looking at.
  const [index, setIndex] = useState(startIndex);
  const [shown, setShown] = useState({ open, startIndex });
  if (shown.open !== open || shown.startIndex !== startIndex) {
    setShown({ open, startIndex });
    setIndex(startIndex);
  }
  return (
    <Lightbox
      open={open}
      close={onClose}
      slides={slides}
      index={Math.max(0, Math.min(index, slides.length - 1))}
      on={{ view: ({ index: viewed }) => setIndex(viewed) }}
      labels={{
        Previous: t.previous,
        Next: t.next,
        Close: t.close,
        Slide: t.slide,
        Carousel: t.carousel,
        Lightbox: t.label,
        'Photo gallery': t.gallery,
        // The library fills in both numbers.
        '{index} of {total}': t.position('{index}', '{total}'),
      }}
    />
  );
}
