import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, expect, it, vi } from 'vitest';

import { useAsync } from './useAsync';
import { useCountdown } from './useCountdown';
import { useHotkeys } from './useHotkeys';
import { useInfiniteScroll } from './useInfiniteScroll';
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
