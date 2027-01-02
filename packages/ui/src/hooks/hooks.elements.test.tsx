import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { StrictMode, useRef, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  useClickOutside,
  useEventListener,
  useFocus,
  useHotkeys,
  useHover,
  useIdleTimeout,
  useInfiniteScroll,
  useIntersection,
  useKeyPress,
  useMeasure,
  useResizeObserver,
} from './index';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('an element that mounts after the component', () => {
  const observed: string[] = [];
  beforeEach(() => {
    observed.length = 0;
    const fake = (name: string) =>
      class {
        observe() {
          observed.push(`${name} on`);
        }
        disconnect() {
          observed.push(`${name} off`);
        }
      };
    vi.stubGlobal('ResizeObserver', fake('resize'));
    vi.stubGlobal('IntersectionObserver', fake('intersection'));
  });

  const show = (useIt: () => [RefObject<HTMLButtonElement | null>, string]) => {
    function App({ isShown }: { isShown: boolean }) {
      const [ref, state] = useIt();
      return (
        <>
          <output>{state}</output>
          {isShown && <button ref={ref}>late</button>}
        </>
      );
    }
    const { rerender } = render(<App isShown={false} />);
    rerender(<App isShown />);
    return { remove: () => rerender(<App isShown={false} />), button: screen.getByRole('button') };
  };

  it('is noticed by useHover, which ends with it', () => {
    const { button, remove } = show(() => {
      const [ref, hovered] = useHover<HTMLButtonElement>();
      return [ref, String(hovered)];
    });
    act(() => void button.dispatchEvent(new MouseEvent('mouseenter')));
    expect(screen.getByRole('status')).toHaveTextContent('true');
    remove();
    expect(screen.getByRole('status')).toHaveTextContent('false');
  });

  it('is noticed in strict mode, where effects run twice', () => {
    function App() {
      const [ref, hovered] = useHover<HTMLButtonElement>();
      return <button ref={ref}>{String(hovered)}</button>;
    }
    render(<App />, { wrapper: StrictMode });
    const button = screen.getByRole('button');
    act(() => void button.dispatchEvent(new MouseEvent('mouseenter')));
    expect(button).toHaveTextContent('true');
    act(() => void button.dispatchEvent(new MouseEvent('mouseleave')));
    expect(button).toHaveTextContent('false');
  });

  it('is noticed by useFocus', () => {
    const { button } = show(() => {
      const [ref, focused] = useFocus<HTMLButtonElement>();
      return [ref, String(focused)];
    });
    act(() => button.focus());
    expect(screen.getByRole('status')).toHaveTextContent('true');
  });

  it('is noticed by useEventListener', () => {
    const onClick = vi.fn();
    const { button } = show(() => {
      const ref = useRef<HTMLButtonElement>(null);
      useEventListener('click', onClick, ref as RefObject<HTMLElement>);
      return [ref, ''];
    });
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('is observed until it goes', () => {
    const { remove } = show(() => {
      const [ref] = useMeasure<HTMLButtonElement>();
      useResizeObserver(ref, () => {});
      useIntersection(ref);
      return [ref, ''];
    });
    expect(observed).toEqual(['resize on', 'resize on', 'intersection on']);
    remove();
    expect(observed.slice(3)).toEqual(['resize off', 'resize off', 'intersection off']);
  });
});

describe('useClickOutside', () => {
  it('knows an inside press that removes what was pressed', () => {
    const onOutside = vi.fn();
    function App() {
      const ref = useRef<HTMLDivElement>(null);
      const [count, setCount] = useState(0);
      useClickOutside(ref, onOutside);
      return (
        <div ref={ref}>
          <button key={count} onMouseDown={() => flushSync(() => setCount(count + 1))}>
            {count}
          </button>
        </div>
      );
    }
    render(<App />);
    fireEvent.mouseDown(screen.getByRole('button', { name: '0' }));
    expect(screen.getByRole('button', { name: '1' })).toBeInTheDocument();
    expect(onOutside).not.toHaveBeenCalled();
    fireEvent.mouseDown(document.body);
    expect(onOutside).toHaveBeenCalledOnce();
  });

  it('works in a shadow root', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const inside = document.createElement('button');
    const outside = document.createElement('button');
    host.attachShadow({ mode: 'open' }).append(inside, outside);
    const onOutside = vi.fn();
    renderHook(() => useClickOutside({ current: inside }, onOutside));
    const press = () => new MouseEvent('mousedown', { bubbles: true, composed: true });
    inside.dispatchEvent(press());
    expect(onOutside).not.toHaveBeenCalled();
    outside.dispatchEvent(press());
    expect(onOutside).toHaveBeenCalledOnce();
    host.remove();
  });
});

it('useHotkeys survives autofill, and leaves a composition alone', () => {
  const handler = vi.fn();
  renderHook(() => useHotkeys('enter', handler, { ignoreInputs: false }));
  const onError = vi.fn((event: ErrorEvent) => event.preventDefault());
  window.addEventListener('error', onError);
  window.dispatchEvent(new Event('keydown'));
  window.removeEventListener('error', onError);
  expect(onError).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { key: 'Enter', isComposing: true });
  expect(handler).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { key: 'Enter' });
  expect(handler).toHaveBeenCalledOnce();
});

it('useKeyPress does not hold the next key when its key changes', () => {
  const { result, rerender } = renderHook(({ target }) => useKeyPress(target), {
    initialProps: { target: 'a' },
  });
  fireEvent.keyDown(window, { key: 'a' });
  expect(result.current).toBe(true);
  rerender({ target: 'b' });
  expect(result.current).toBe(false);
});

describe('useIdleTimeout', () => {
  it('counts the wheel over a scroll area, whose scroll event the window does not get', () => {
    vi.useFakeTimers();
    const onIdle = vi.fn();
    renderHook(() => useIdleTimeout({ timeout: 1000, onIdle }));
    for (let i = 0; i < 4; i += 1) {
      vi.advanceTimersByTime(600);
      fireEvent.wheel(document.body);
    }
    expect(onIdle).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(onIdle).toHaveBeenCalledOnce();
  });

  it('does not take a new timeout for a user who is back', () => {
    vi.useFakeTimers();
    const onIdle = vi.fn();
    const onActive = vi.fn();
    const { rerender } = renderHook(
      ({ timeout }) => useIdleTimeout({ timeout, onIdle, onActive }),
      { initialProps: { timeout: 1000 } },
    );
    vi.advanceTimersByTime(1000);
    rerender({ timeout: 2000 });
    vi.advanceTimersByTime(5000);
    expect(onActive).not.toHaveBeenCalled();
    expect(onIdle).toHaveBeenCalledOnce();
    fireEvent.mouseMove(window);
    expect(onActive).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(2000);
    expect(onIdle).toHaveBeenCalledTimes(2);
  });
});

it('useInfiniteScroll loads when a busy page reports several changes at once', () => {
  let report: (entries: { isIntersecting: boolean }[]) => void = () => {};
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: typeof report) {
        report = callback;
      }
      observe() {}
      disconnect() {}
    },
  );
  const onLoadMore = vi.fn();
  const { result } = renderHook(() => useInfiniteScroll({ onLoadMore, hasMore: true }));
  act(() => result.current(document.createElement('div')));
  report([{ isIntersecting: false }, { isIntersecting: true }]);
  expect(onLoadMore).toHaveBeenCalledOnce();
});
