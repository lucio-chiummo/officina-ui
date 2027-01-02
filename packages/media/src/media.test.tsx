import { OfficinaProvider } from '@officina/ui/officina-provider';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ImageCropper, ImageLightbox, Player } from './index';

it('renders ImageCropper with its confirm button', () => {
  render(<ImageCropper src="photo.png" onCrop={vi.fn()} cropLabel="Use photo" />);
  expect(screen.getByRole('button', { name: 'Use photo' })).toBeInTheDocument();
});

describe('ImageCropper output', () => {
  afterEach(() => vi.restoreAllMocks());

  /** jsdom has no canvas and loads no images: fake a 1000 x 500 image shown at 400 x 200. */
  function setup(props: Partial<Parameters<typeof ImageCropper>[0]> = {}) {
    const drawImage = vi.fn();
    const sizes: number[][] = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
      fillRect: vi.fn(),
    } as unknown as ReturnType<HTMLCanvasElement['getContext']>);
    const toBlob = vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
      this: HTMLCanvasElement,
      callback,
      type,
    ) {
      sizes.push([this.width, this.height]);
      callback(new Blob(['cropped'], { type: type ?? '' }));
    });
    const onCrop = vi.fn();
    const { container } = render(<ImageCropper src="photo.png" onCrop={onCrop} {...props} />);
    const image = container.querySelector('img');
    if (!image) throw new Error('no image');
    for (const [name, value] of Object.entries({
      naturalWidth: 1000,
      naturalHeight: 500,
      width: 400,
      height: 200,
    })) {
      Object.defineProperty(image, name, { value, configurable: true });
    }
    fireEvent.load(image);
    return { drawImage, onCrop, sizes, toBlob };
  }

  it('returns only the selected part, at full resolution', async () => {
    const { drawImage, onCrop, sizes } = setup();
    await userEvent.click(screen.getByRole('button', { name: 'Crop' }));
    await waitFor(() => expect(onCrop).toHaveBeenCalledOnce());
    expect(drawImage.mock.calls[0].slice(1)).toEqual([100, 50, 800, 400, 0, 0, 800, 400]);
    expect(sizes).toEqual([[800, 400]]);
    expect(onCrop.mock.calls[0][0]).toMatchObject({ type: 'image/png' });
  });

  it('starts with a selection of the asked shape, in the asked format', async () => {
    const { onCrop, sizes } = setup({ aspect: 1, outputType: 'image/jpeg' });
    await userEvent.click(screen.getByRole('button', { name: 'Crop' }));
    await waitFor(() => expect(onCrop).toHaveBeenCalledOnce());
    expect(sizes[0][0]).toBe(sizes[0][1]);
    expect(onCrop.mock.calls[0][0]).toMatchObject({ type: 'image/jpeg' });
  });

  it('reports an image it cannot read', async () => {
    const onError = vi.fn();
    const { onCrop, toBlob } = setup({ onError });
    toBlob.mockImplementation(() => {
      throw new Error('encoding failed');
    });
    await userEvent.click(screen.getByRole('button', { name: 'Crop' }));
    await waitFor(() => expect(onError).toHaveBeenCalledOnce());
    expect(onError.mock.calls[0][0]).toMatchObject({ message: 'encoding failed' });
    expect(onCrop).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Crop' })).toBeEnabled();
  });
});

it('opens ImageLightbox on the given slide', async () => {
  render(<ImageLightbox open onClose={vi.fn()} slides={[{ src: 'a.png', alt: 'First' }]} />);
  expect(await screen.findAllByAltText('First')).not.toHaveLength(0);
});

it('lets a class passed to Player replace its own', () => {
  const { container } = render(<Player src="video.mp4" className="oui:rounded-none" />);
  expect(container.firstChild).toHaveClass('oui:rounded-none');
  expect(container.firstChild).not.toHaveClass('oui:rounded-lg');
});

it('ImageCropper names its handles in the language of the app', () => {
  render(
    <OfficinaProvider messages={{ imageCropper: { topLeft: 'Obere linke Ecke' } }}>
      <ImageCropper src="photo.png" onCrop={vi.fn()} />
    </OfficinaProvider>,
  );
  expect(screen.getByLabelText(/^Obere linke Ecke/)).toBeInTheDocument();
  expect(screen.getByLabelText(/^Selected part/)).toBeInTheDocument();
});

it('ImageLightbox speaks the language of the provider', async () => {
  render(
    <OfficinaProvider
      messages={{
        lightbox: {
          close: 'Schließen',
          next: 'Weiter',
          position: (index, total) => `${index} von ${total}`,
        },
      }}
    >
      <ImageLightbox open onClose={vi.fn()} slides={[{ src: 'a.png' }, { src: 'b.png' }]} />
    </OfficinaProvider>,
  );
  expect(await screen.findByRole('button', { name: 'Schließen' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Weiter' })).toBeInTheDocument();
  expect(screen.getByRole('group', { name: '1 von 2' })).toBeInTheDocument();
});

it('ImageLightbox stays on its slide when the page around it renders again', async () => {
  const gallery = (count: number, startIndex = 0) => (
    <ImageLightbox
      open
      onClose={vi.fn()}
      startIndex={startIndex}
      slides={Array.from({ length: count }, (_, index) => ({ src: `${index}.png` }))}
    />
  );
  const current = () =>
    document.querySelector('.yarl__slide_current img')?.getAttribute('src') ?? '';
  const { rerender } = render(gallery(3));
  await userEvent.click(await screen.findByRole('button', { name: 'Next' }));
  await waitFor(() => expect(current()).toBe('1.png'));
  rerender(gallery(3));
  expect(current()).toBe('1.png');
  rerender(gallery(4));
  expect(current()).toBe('1.png');
  rerender(gallery(4, 2));
  expect(current()).toBe('2.png');
});
