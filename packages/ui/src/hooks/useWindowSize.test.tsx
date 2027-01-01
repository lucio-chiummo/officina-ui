import { act, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { expect, it } from 'vitest';

import { useWindowSize } from './useWindowSize';

function Show() {
  const { width, height } = useWindowSize();
  return <p>{`${width}x${height}`}</p>;
}

it('follows the window, and renders the same on the server as while hydrating', () => {
  expect(renderToString(<Show />)).toBe('<p>0x0</p>');
  const { container } = render(<Show />);
  act(() => {
    window.innerWidth = 320;
    window.innerHeight = 480;
    window.dispatchEvent(new Event('resize'));
  });
  expect(container).toHaveTextContent('320x480');
});
