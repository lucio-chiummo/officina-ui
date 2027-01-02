import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';

import { ImageCropper, Player } from './index';

afterEach(() => vi.restoreAllMocks());

async function findVideo(container: HTMLElement) {
  return waitFor(() => {
    const video = container.querySelector('video');
    if (!video) throw new Error('no video yet');
    return video;
  });
}

it('Player goes on, as loud and fast as before, when the page around it renders again', async () => {
  const pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  const { container, rerender } = render(<Player src="a.mp4" className="one" />);
  const video = await findVideo(container);
  Object.defineProperty(video, 'paused', { value: false });
  video.volume = 0.3;
  video.playbackRate = 1.5;
  pause.mockClear();
  rerender(<Player src="a.mp4" className="two" />);
  expect(container.firstChild).toHaveClass('two');
  expect(pause).not.toHaveBeenCalled();
  expect(video.volume).toBe(0.3);
  expect(video.playbackRate).toBe(1.5);
});

it('Player shows its poster, and a new one', async () => {
  const { container, rerender } = render(<Player src="a.mp4" poster="one.jpg" />);
  const video = await findVideo(container);
  expect(video).toHaveAttribute('poster', 'one.jpg');
  rerender(<Player src="a.mp4" poster="two.jpg" />);
  expect(video).toHaveAttribute('poster', 'two.jpg');
  rerender(<Player src="a.mp4" />);
  expect(video).not.toHaveAttribute('poster');
});

/** jsdom has no canvas and loads no images: fakes a 1000 x 500 image shown at 400 x 200. */
function fakeImage(container: HTMLElement) {
  const sizes: number[][] = [];
  const calls: string[] = [];
  const context = {
    fillStyle: '',
    fillRect: () => calls.push(`fill ${context.fillStyle}`),
    drawImage: () => calls.push('draw'),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as ReturnType<HTMLCanvasElement['getContext']>,
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function (
    this: HTMLCanvasElement,
    callback,
  ) {
    sizes.push([this.width, this.height]);
    callback(new Blob(['cropped']));
  });
  const image = container.querySelector('img');
  if (!image) throw new Error('no image');
  const size = { naturalWidth: 1000, naturalHeight: 500, width: 400, height: 200 };
  for (const [name, value] of Object.entries(size)) Object.defineProperty(image, name, { value });
  fireEvent.load(image);
  return { sizes, calls };
}

it('ImageCropper crops in the new shape when the aspect changes', async () => {
  const onCrop = vi.fn();
  const { container, rerender } = render(<ImageCropper src="a.png" aspect={1} onCrop={onCrop} />);
  const { sizes } = fakeImage(container);
  rerender(<ImageCropper src="a.png" aspect={4} onCrop={onCrop} />);
  await userEvent.click(screen.getByRole('button', { name: 'Crop' }));
  await waitFor(() => expect(onCrop).toHaveBeenCalledOnce());
  expect(sizes).toEqual([[800, 200]]);
});

it('ImageCropper puts white behind a JPEG, which cannot be transparent', async () => {
  const onCrop = vi.fn();
  const { container, rerender } = render(
    <ImageCropper src="a.png" outputType="image/jpeg" onCrop={onCrop} />,
  );
  const { calls } = fakeImage(container);
  await userEvent.click(screen.getByRole('button', { name: 'Crop' }));
  await waitFor(() => expect(onCrop).toHaveBeenCalledOnce());
  expect(calls).toEqual(['fill #fff', 'draw']);

  rerender(<ImageCropper src="a.png" onCrop={onCrop} />);
  await userEvent.click(screen.getByRole('button', { name: 'Crop' }));
  await waitFor(() => expect(onCrop).toHaveBeenCalledTimes(2));
  expect(calls).toEqual(['fill #fff', 'draw', 'draw']);
});
