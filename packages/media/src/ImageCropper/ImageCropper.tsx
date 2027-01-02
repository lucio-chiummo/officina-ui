import { Button } from '@officina/ui/button';
import { useMessages, imageCropperText } from '@officina/ui/internal';
import { useEffect, useRef, useState } from 'react';
import 'react-image-crop/dist/ReactCrop.css';
import ReactCrop, { centerCrop, makeAspectCrop, type PercentCrop } from 'react-image-crop';

import { cropImage } from './cropImage';

export type ImageCropperProps = {
  /**
   * Source image URL or object URL to crop. An image from another origin needs CORS headers that
   * allow yours.
   */
  src: string;
  /** Fixed crop aspect ratio (width / height); free-form when omitted. */
  aspect?: number;
  /** Called with the selected part of the image, at full resolution, when the user confirms. */
  onCrop: (blob: Blob) => void;
  /** Called when the image cannot be cropped, for example because its server sends no CORS headers. */
  onError?: (error: Error) => void;
  /** File format of the cropped image. JPEG and WebP make smaller files for photos. */
  outputType?: 'image/png' | 'image/jpeg' | 'image/webp';
  /** Label for the confirm/crop button. */
  cropLabel?: string;
};

const INITIAL_CROP: PercentCrop = { unit: '%', x: 10, y: 10, width: 80, height: 80 };

/** A selection in the middle that has the asked shape, which depends on the shape of the image. */
const centered = (aspect: number, { width, height }: HTMLImageElement): PercentCrop =>
  centerCrop(makeAspectCrop({ unit: '%', width: 80 }, aspect, width, height), width, height);

export function ImageCropper({
  src,
  aspect,
  onCrop,
  onError,
  outputType = 'image/png',
  cropLabel: cropLabelProp,
}: ImageCropperProps) {
  const t = useMessages('imageCropper', imageCropperText);
  const cropLabel = cropLabelProp ?? t.crop;
  const imageRef = useRef<HTMLImageElement>(null);
  const [crop, setCrop] = useState<PercentCrop>(INITIAL_CROP);
  const [isCropping, setIsCropping] = useState(false);
  // Clicking outside the selection clears it.
  const isEmpty = crop.width === 0 || crop.height === 0;

  // The selection of the old shape stays on screen otherwise, and that is what would be cropped.
  useEffect(() => {
    const image = imageRef.current;
    if (aspect !== undefined && image && image.width > 0 && image.naturalWidth > 0) {
      setCrop(centered(aspect, image));
    }
  }, [aspect]);

  const confirm = async () => {
    const image = imageRef.current;
    if (!image) return;
    setIsCropping(true);
    let blob: Blob;
    try {
      if (image.naturalWidth === 0) throw new Error(`The image ${src} has not loaded.`);
      blob = await cropImage(image, crop, outputType);
    } catch (error) {
      onError?.(error instanceof Error ? error : new Error(String(error)));
      return;
    } finally {
      setIsCropping(false);
    }
    onCrop(blob);
  };

  return (
    <div className="oui:space-y-3">
      <ReactCrop
        crop={crop}
        ariaLabels={{
          cropArea: t.area,
          nDragHandle: t.top,
          sDragHandle: t.bottom,
          wDragHandle: t.left,
          eDragHandle: t.right,
          nwDragHandle: t.topLeft,
          neDragHandle: t.topRight,
          swDragHandle: t.bottomLeft,
          seDragHandle: t.bottomRight,
        }}
        onChange={(_, next) => setCrop(next)}
        {...(aspect !== undefined ? { aspect } : {})}
      >
        <img
          ref={imageRef}
          src={src}
          alt=""
          decoding="async"
          onLoad={({ currentTarget }) =>
            setCrop(aspect === undefined ? INITIAL_CROP : centered(aspect, currentTarget))
          }
          className="oui:max-h-96 oui:rounded-[var(--radius-lg)]"
        />
      </ReactCrop>
      <Button onClick={() => void confirm()} disabled={isEmpty} isLoading={isCropping}>
        {cropLabel}
      </Button>
    </div>
  );
}
