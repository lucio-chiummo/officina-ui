import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { ImageCropper, ImageLightbox, Player } from './index';

it('renders ImageCropper with its confirm button', () => {
  render(<ImageCropper src="photo.png" onCrop={vi.fn()} cropLabel="Use photo" />);
  expect(screen.getByRole('button', { name: 'Use photo' })).toBeInTheDocument();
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
