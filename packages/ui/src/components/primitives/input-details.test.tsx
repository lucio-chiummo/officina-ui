import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it, vi } from 'vitest';

import { ColorPicker } from './ColorPicker';
import { FileUpload } from './FileUpload';
import { NotificationCenter } from './NotificationCenter';
import { RangeSlider, Slider } from './Slider';

it('ColorPicker reports only complete colors, and sends its value with a form', async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  function Field() {
    const [color, setColor] = useState('#2563eb');
    return (
      <form>
        <ColorPicker
          label="Brand"
          name="brand"
          value={color}
          onChange={(hex) => {
            onChange(hex);
            setColor(hex);
          }}
        />
      </form>
    );
  }
  const { container } = render(<Field />);
  await user.click(screen.getByRole('button', { name: 'Brand Color: #2563eb' }));
  const field = screen.getByRole('textbox', { name: 'Hex value' });

  await user.clear(field);
  await user.type(field, '#DC26');
  expect(onChange).not.toHaveBeenCalled();
  await user.type(field, '26');
  expect(onChange.mock.calls).toEqual([['#dc2626']]);
  expect(new FormData(container.querySelector('form')!).get('brand')).toBe('#dc2626');

  await user.clear(field);
  await user.type(field, 'abc{Enter}');
  expect(onChange).toHaveBeenLastCalledWith('#aabbcc');

  await user.clear(field);
  await user.type(field, 'nope');
  await user.keyboard('{Escape}');
  await user.click(screen.getByRole('button', { name: 'Brand Color: #aabbcc' }));
  expect(screen.getByRole('textbox', { name: 'Hex value' })).toHaveValue('#aabbcc');
  expect(onChange).toHaveBeenCalledTimes(2);
});

it('sliders read the formatted value, and their label focuses them', async () => {
  const user = userEvent.setup();
  const euros = (n: number) => `${n} euros`;
  render(
    <>
      <Slider label="Budget" value={[5]} onValueChange={vi.fn()} formatValue={euros} />
      <RangeSlider label="Price" value={[2, 8]} onValueChange={vi.fn()} formatValue={euros} />
    </>,
  );
  const budget = screen.getByRole('slider', { name: 'Budget' });
  expect(budget).toHaveAttribute('aria-valuetext', '5 euros');
  expect(screen.getByRole('slider', { name: 'Price maximum' })).toHaveAttribute(
    'aria-valuetext',
    '8 euros',
  );
  await user.click(screen.getByText('Budget'));
  expect(budget).toHaveFocus();
});

it('FileUpload stays quiet when every file is rejected, and reads its hint', async () => {
  const onFiles = vi.fn();
  const onDropRejected = vi.fn();
  const { container, rerender } = render(
    <FileUpload
      hint="PNG only"
      accept={{ 'image/png': ['.png'] }}
      onFiles={onFiles}
      onDropRejected={onDropRejected}
    />,
  );
  const zone = screen.getByRole('button');
  expect(zone).toHaveAccessibleDescription('PNG only');
  const input = container.querySelector('input')!;
  const drop = (file: File) => fireEvent.change(input, { target: { files: [file] } });

  drop(new File(['x'], 'notes.txt', { type: 'text/plain' }));
  await waitFor(() => expect(onDropRejected).toHaveBeenCalled());
  expect(onFiles).not.toHaveBeenCalled();

  const picture = new File(['x'], 'a.png', { type: 'image/png' });
  drop(picture);
  await waitFor(() => expect(onFiles).toHaveBeenCalledWith([picture]));

  rerender(<FileUpload disabled onFiles={onFiles} />);
  expect(screen.getByRole('button')).toHaveAttribute('aria-disabled', 'true');
});

it('NotificationCenter shows the rest when there is no page for all of them', async () => {
  const user = userEvent.setup();
  const notifications = Array.from({ length: 5 }, (_, i) => ({ id: `${i}`, title: `Item ${i}` }));
  render(<NotificationCenter notifications={notifications} maxVisible={2} />);
  await user.click(screen.getByRole('button', { name: 'Notifications' }));
  expect(screen.getAllByRole('listitem')).toHaveLength(2);
  await user.click(screen.getByRole('button', { name: 'See all 5 notifications' }));
  expect(screen.getAllByRole('listitem')).toHaveLength(5);
  expect(screen.getByRole('dialog')).toHaveFocus();
});
