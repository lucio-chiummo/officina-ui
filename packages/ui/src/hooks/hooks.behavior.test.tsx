import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import { useAsync } from './useAsync';
import { useClickOutside } from './useClickOutside';
import { useCountdown } from './useCountdown';
import { useDisclosure } from './useDisclosure';
import { useHotkeys } from './useHotkeys';
import { useInfiniteScroll } from './useInfiniteScroll';
import { useIntersection } from './useIntersection';
import { useKeyPress } from './useKeyPress';
import { useList } from './useList';
import { usePagination } from './usePagination';
import { useScrollLock } from './useScrollLock';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
});

it('useScrollLock unlocks the page after the last lock, in any order', () => {
  document.body.style.overflow = 'auto';
  const first = renderHook(() => useScrollLock(true));
  const second = renderHook(() => useScrollLock(true));
  first.unmount();
  expect(document.body.style.overflow).toBe('hidden');
  second.unmount();
  expect(document.body.style.overflow).toBe('auto');
  document.body.style.overflow = '';
});

it('useCountdown completes once in strict mode', () => {
  vi.useFakeTimers();
  const onComplete = vi.fn();
  const { result } = renderHook(() => useCountdown(1, { onComplete }), { wrapper: StrictMode });
  act(() => result.current.start());
  act(() => void vi.advanceTimersByTime(3000));
  expect(onComplete).toHaveBeenCalledTimes(1);
  expect(result.current.seconds).toBe(0);
});

it('useAsync keeps the result of the last call', async () => {
  const answers: ((value: string) => void)[] = [];
  const { result } = renderHook(() =>
    useAsync(() => new Promise<string>((resolve) => answers.push(resolve))),
  );
  act(() => {
    void result.current.execute();
    void result.current.execute();
  });
  await act(() => {
    answers[1]!('second');
    return Promise.resolve();
  });
  await act(() => {
    answers[0]!('first');
    return Promise.resolve();
  });
  expect(result.current.data).toBe('second');
});

it('useHotkeys finds signs typed with Shift, and leaves editors alone', () => {
  const handler = vi.fn();
  renderHook(() => useHotkeys(['?', 'ctrl+space', 'k'], handler));
  const press = (target: EventTarget, init: KeyboardEventInit) =>
    target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }));

  press(window, { key: '?', shiftKey: true });
  press(window, { key: ' ', ctrlKey: true });
  expect(handler).toHaveBeenCalledTimes(2);
  press(window, { key: 'K', shiftKey: true });
  expect(handler).toHaveBeenCalledTimes(2);

  document.body.innerHTML = '<div contenteditable="true"><p>text</p></div>';
  press(document.querySelector('p')!, { key: 'k' });
  expect(handler).toHaveBeenCalledTimes(2);
});

it('useInfiniteScroll loads again when a page does not fill the screen', () => {
  const observe = vi.fn();
  let report: IntersectionObserverCallback = () => {};
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        report = callback;
      }
      observe = observe;
      disconnect = vi.fn();
    },
  );
  const onLoadMore = vi.fn();
  const { result, rerender } = renderHook(
    ({ loading }) => useInfiniteScroll({ onLoadMore, hasMore: true, loading }),
    { initialProps: { loading: false } },
  );
  act(() => result.current(document.createElement('div')));
  const visible = [{ isIntersecting: true }] as IntersectionObserverEntry[];
  report(visible, {} as IntersectionObserver);
  expect(onLoadMore).toHaveBeenCalledTimes(1);

  rerender({ loading: true });
  report(visible, {} as IntersectionObserver);
  expect(onLoadMore).toHaveBeenCalledTimes(1);

  observe.mockClear();
  rerender({ loading: false });
  // A new observation reports the element even when it did not move.
  expect(observe).toHaveBeenCalledTimes(1);
});

it('useClickOutside runs once for a tap, and again for a later click', () => {
  const handler = vi.fn();
  const inside = document.createElement('div');
  document.body.append(inside);
  renderHook(() => useClickOutside({ current: inside }, handler));
  const send = (type: string, timeStamp: number) => {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, 'timeStamp', { value: timeStamp });
    document.body.dispatchEvent(event);
  };
  send('touchstart', 5000);
  send('mousedown', 5300);
  expect(handler).toHaveBeenCalledTimes(1);
  send('mousedown', 9000);
  expect(handler).toHaveBeenCalledTimes(2);
});

it('useDisclosure calls back once in strict mode', () => {
  const onOpen = vi.fn();
  const onClose = vi.fn();
  const { result } = renderHook(() => useDisclosure({ onOpen, onClose }), { wrapper: StrictMode });
  act(() => result.current.toggle());
  expect(result.current.isOpen).toBe(true);
  act(() => result.current.toggle());
  expect(result.current.isOpen).toBe(false);
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(onClose).toHaveBeenCalledTimes(1);
});

it('useList moves only items that exist', () => {
  const { result } = renderHook(() => useList(['a', 'b', 'c']));
  act(() => result.current.move(-1, 0));
  expect(result.current.list).toEqual(['a', 'b', 'c']);
  act(() => result.current.move(0, 2));
  expect(result.current.list).toEqual(['b', 'c', 'a']);
});

it('useClickOutside runs once for a tap when the handler is new after each render', () => {
  const inside = document.createElement('div');
  document.body.append(inside);
  const ref = { current: inside };
  const handler = vi.fn();
  const { rerender } = renderHook(() => useClickOutside(ref, () => void handler()));
  const send = (type: string, timeStamp: number) => {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, 'timeStamp', { value: timeStamp });
    document.body.dispatchEvent(event);
  };
  send('touchstart', 5000);
  rerender();
  send('mousedown', 5100);
  expect(handler).toHaveBeenCalledTimes(1);
});

it('usePagination steps from the page on screen after the list became shorter', () => {
  const { result, rerender } = renderHook(
    ({ total }) => usePagination({ total, initialPage: 10 }),
    {
      initialProps: { total: 100 },
    },
  );
  rerender({ total: 30 });
  expect(result.current.page).toBe(3);
  act(() => result.current.prev());
  expect(result.current.page).toBe(2);
});

it('useKeyPress notices the release of a key after Shift', () => {
  const { result } = renderHook(() => useKeyPress('?'));
  const send = (type: string, key: string, code: string) =>
    act(() => void window.dispatchEvent(new KeyboardEvent(type, { key, code })));
  send('keydown', '?', 'Slash');
  expect(result.current).toBe(true);
  send('keyup', 'Shift', 'ShiftLeft');
  expect(result.current).toBe(true);
  send('keyup', '/', 'Slash');
  expect(result.current).toBe(false);
});

it('useIntersection takes the last of several changes', () => {
  let report: (entries: unknown[]) => void = () => {};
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
  const ref = { current: document.createElement('div') };
  const { result } = renderHook(() => useIntersection(ref));
  act(() => report([{ isIntersecting: true }, { isIntersecting: false }]));
  expect(result.current?.isIntersecting).toBe(false);
});
