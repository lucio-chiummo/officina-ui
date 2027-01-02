import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useEffect, useState } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import { CircularProgress } from './CircularProgress';
import { CopyButton } from './CopyButton';
import { Popper } from './Popper';
import { Portal } from './Portal';
import { SignaturePad } from './SignaturePad';
import { SortableList } from './SortableList';
import { TextareaAutosize } from './TextareaAutosize';
import { ToggleButton } from './ToggleButton';
import { Tooltip } from './Tooltip';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('SignaturePad reports after each stroke, draws dots, and reports nothing when cleared', async () => {
  // jsdom has no pointer events here.
  vi.stubGlobal(
    'PointerEvent',
    class extends MouseEvent {
      pointerId: number;
      isPrimary: boolean;
      constructor(type: string, init: PointerEventInit = {}) {
        super(type, init);
        this.pointerId = init.pointerId ?? 0;
        this.isPrimary = init.isPrimary ?? false;
      }
    },
  );
  const user = userEvent.setup();
  const ctx = {
    beginPath: vi.fn(),
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    stroke: vi.fn(),
    fillStyle: '',
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never);
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,x');
  const onChange = vi.fn();
  render(<SignaturePad onChange={onChange} />);
  const pad = screen.getByRole('img', { name: 'Signature' });
  pad.setPointerCapture = vi.fn();
  const at = (x: number) => ({ clientX: x, clientY: 5, pointerId: 1, isPrimary: true, button: 0 });

  fireEvent.pointerDown(pad, at(5));
  expect(ctx.stroke).toHaveBeenCalledTimes(1);
  fireEvent.pointerMove(pad, at(9));
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.pointerUp(pad, at(9));
  expect(onChange.mock.calls).toEqual([['data:image/png;base64,x']]);
  // The picture has dark ink, whatever the theme.
  expect(ctx.fillStyle).toBe('black');

  fireEvent.pointerDown(pad, { ...at(5), button: 2 });
  fireEvent.pointerUp(pad, { ...at(5), button: 2 });
  expect(onChange).toHaveBeenCalledTimes(1);

  await user.click(screen.getByRole('button', { name: 'Clear' }));
  expect(onChange).toHaveBeenLastCalledWith('');
});

it('Tooltip keeps the description its trigger already has', () => {
  render(
    <>
      <Tooltip content="More">
        <button type="button" aria-describedby="error">
          Save
        </button>
      </Tooltip>
      <p id="error">Name is missing.</p>
    </>,
  );
  const button = screen.getByRole('button');
  expect(button).toHaveAccessibleDescription('Name is missing.');
  act(() => button.focus());
  expect(button).toHaveAccessibleDescription('Name is missing. More');
});

it('Tooltip shows no empty bubble', () => {
  render(
    <Tooltip content="">
      <button type="button">Save</button>
    </Tooltip>,
  );
  act(() => screen.getByRole('button').focus());
  expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
});

it('Portal mounts its children once', () => {
  const mounted = vi.fn();
  function Child() {
    useEffect(() => {
      mounted();
    }, []);
    return <p>child</p>;
  }
  render(
    <Portal>
      <Child />
    </Portal>,
  );
  expect(screen.getByText('child')).toBeInTheDocument();
  expect(mounted).toHaveBeenCalledTimes(1);
});

it('Popper stays in the modal of its anchor', () => {
  function Example() {
    const [anchor, setAnchor] = useState<HTMLElement | null>(null);
    return (
      <div role="dialog" data-officina-modal="" aria-label="Edit">
        <button type="button" ref={setAnchor}>
          Anchor
        </button>
        <Popper open anchor={anchor}>
          Floating
        </Popper>
      </div>
    );
  }
  render(<Example />);
  expect(screen.getByRole('dialog')).toContainElement(screen.getByText('Floating'));
});

it('buttons pass on their ref', () => {
  const toggle = createRef<HTMLButtonElement>();
  const copy = createRef<HTMLButtonElement>();
  render(
    <>
      <ToggleButton ref={toggle} pressed={false} onPressedChange={vi.fn()}>
        Bold
      </ToggleButton>
      <CopyButton ref={copy} value="x" />
    </>,
  );
  expect(toggle.current).toBe(screen.getByRole('button', { name: 'Bold' }));
  expect(copy.current).toBe(screen.getByRole('button', { name: 'Copy' }));
});

it('CircularProgress survives a maximum of zero', () => {
  render(<CircularProgress value={0} max={0} label="Files" />);
  expect(screen.getByRole('progressbar')).toHaveTextContent('0%');
});

it('the handle of a SortableList does not scroll the page on a touch screen', () => {
  render(<SortableList items={[{ id: 'a' }]} onChange={vi.fn()} renderItem={(item) => item.id} />);
  expect(screen.getByRole('button')).toHaveClass('oui:touch-none');
});

it('TextareaAutosize counts its border and padding', () => {
  let scrollHeight = 76;
  vi.spyOn(HTMLTextAreaElement.prototype, 'scrollHeight', 'get').mockImplementation(
    () => scrollHeight,
  );
  const style = { lineHeight: '20px', padding: '8px', border: '1px solid' };
  const { rerender } = render(
    <TextareaAutosize aria-label="Notes" maxRows={4} style={style} value="a" readOnly />,
  );
  const field = screen.getByRole('textbox');
  expect(field.style.height).toBe('78px');
  expect(field.style.overflowY).toBe('hidden');

  scrollHeight = 216;
  rerender(<TextareaAutosize aria-label="Notes" maxRows={4} style={style} value="b" readOnly />);
  // Four lines of 20, padding of 16, border of 2.
  expect(field.style.height).toBe('98px');
  expect(field.style.overflowY).toBe('auto');
});
