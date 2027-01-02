import type { PercentCrop } from 'react-image-crop';

/** Loads `src` so that a canvas may read it: other origins must allow that with CORS headers. */
function loadReadable(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(new Error(`Cannot read ${src}. Its server must allow this origin with CORS headers.`));
    image.src = src;
  });
}

function draw(image: HTMLImageElement, crop: PercentCrop, type: string): Promise<Blob> {
  const width = Math.max(1, Math.round((crop.width / 100) * image.naturalWidth));
  const height = Math.max(1, Math.round((crop.height / 100) * image.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return Promise.reject(new Error('This browser cannot draw on a canvas.'));
  if (type === 'image/jpeg') {
    // JPEG has no transparency: what is see-through in a logo would become black.
    context.fillStyle = '#fff';
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(
    image,
    Math.round((crop.x / 100) * image.naturalWidth),
    Math.round((crop.y / 100) * image.naturalHeight),
    width,
    height,
    0,
    0,
    width,
    height,
  );
  return new Promise((resolve, reject) => {
    // Throws a SecurityError for an image from another origin, which rejects the promise.
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('The browser could not encode the cropped image.')),
      type,
    );
  });
}

/** The part of `image` inside `crop`, at the image's full resolution. */
export async function cropImage(
  image: HTMLImageElement,
  crop: PercentCrop,
  type: string,
): Promise<Blob> {
  try {
    return await draw(image, crop, type);
  } catch (error) {
    if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
    return draw(await loadReadable(image.currentSrc || image.src), crop, type);
  }
}
