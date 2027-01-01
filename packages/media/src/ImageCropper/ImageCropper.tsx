import { Button } from '@officina/ui/button';
import { useMessages, imageCropperText } from '@officina/ui/internal';
import { useState } from 'react';
import 'react-image-crop/dist/ReactCrop.css';
import ReactCrop, { type Crop } from 'react-image-crop';

export type ImageCropperProps = {
  /** Source image URL or object URL to crop. */
  src: string;
  /** Fixed crop aspect ratio (width / height); free-form when omitted. */
  aspect?: number;
  /** Called with the cropped image as a `Blob` when the user confirms. */
  onCrop: (blob: Blob) => void;
  /** Label for the confirm/crop button. */
  cropLabel?: string;
};

export function ImageCropper({ src, aspect, onCrop, cropLabel: cropLabelProp }: ImageCropperProps) {
  const t = useMessages('imageCropper', imageCropperText);
  const cropLabel = cropLabelProp ?? t.crop;
  const [crop, setCrop] = useState<Crop>({ unit: '%', x: 10, y: 10, width: 80, height: 80 });
  return (
    <div className="oui:space-y-3">
      <ReactCrop
        crop={crop}
        onChange={(next) => setCrop(next)}
        {...(aspect !== undefined ? { aspect } : {})}
      >
        <img
          src={src}
          alt=""
          decoding="async"
          className="oui:max-h-96 oui:rounded-[var(--radius-lg)]"
        />
      </ReactCrop>
      <Button
        onClick={() => {
          fetch(src)
            .then((response) => response.blob())
            .then(onCrop)
            .catch(() => undefined);
        }}
      >
        {cropLabel}
      </Button>
    </div>
  );
}
