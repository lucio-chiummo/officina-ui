import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

import { OfficinaProvider } from './OfficinaProvider';
import { PhoneInput } from './PhoneInput';
import { PinInput } from './PinInput';
import { Rating } from './Rating';
import { Scrollbar } from './Scrollbar';

it('PhoneInput draws its flags without asking a server', async () => {
  const { container } = render(
    <PhoneInput value="" onChange={() => {}} defaultCountry="it" aria-label="Phone" />,
  );
  await userEvent.click(screen.getByRole('combobox'));
  const images = [...container.querySelectorAll('img')];
  expect(images.length).toBeGreaterThan(200);
  expect(images.filter((image) => !image.src.startsWith('data:image/svg+xml,'))).toEqual([]);
  expect(decodeURIComponent(images[0]!.src)).toContain('>🇮🇹</text>');
});

it('PinInput adds no style tag, which a strict content security policy would block', () => {
  render(<PinInput value="" onChange={() => {}} />);
  const marker = document.getElementById('input-otp-style');
  expect(marker?.tagName).not.toBe('STYLE');
  expect(document.querySelectorAll('style')).toHaveLength(0);
  expect(renderToString(<PinInput value="" onChange={() => {}} />)).not.toContain('<style');
});

it('puts the nonce of OfficinaProvider on the style tag Scrollbar inserts', async () => {
  const nonces = new Set<string>();
  const observer = new MutationObserver((records) => {
    for (const node of records.flatMap((record) => [...record.addedNodes])) {
      if (node instanceof Element)
        for (const style of node.querySelectorAll('style')) nonces.add(style.nonce);
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  render(
    <OfficinaProvider nonce="r4nd0m">
      <Scrollbar>Text</Scrollbar>
    </OfficinaProvider>,
  );
  await vi.waitFor(() => expect([...nonces]).toEqual(['r4nd0m']));
  observer.disconnect();
});

it('Rating holds no controls inside its slider, and a click leaves the keyboard on it', async () => {
  const onBlur = vi.fn();
  function Example() {
    const [value, setValue] = useState(2);
    return <Rating value={value} onChange={setValue} label="Score" onBlur={onBlur} />;
  }
  const { container } = render(<Example />);
  expect(await axe(container)).toHaveNoViolations();
  const slider = screen.getByRole('slider');
  await userEvent.click(container.querySelectorAll('[data-fill]')[3]!);
  expect(slider).toHaveAttribute('aria-valuenow', '4');
  expect(slider).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  expect(slider).toHaveAttribute('aria-valuenow', '5');
  await userEvent.click(container.querySelectorAll('[data-fill]')[0]!);
  expect(onBlur).not.toHaveBeenCalled();
});

it('a click on a read-only Rating takes no focus', () => {
  const { container } = render(<Rating value={2} readOnly />);
  fireEvent.mouseDown(container.querySelectorAll('[data-fill]')[3]!);
  expect(screen.getByRole('slider')).not.toHaveFocus();
});
