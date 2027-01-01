import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';

import { useLocalStorage } from './useLocalStorage';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

it('shares a value between components with the same key', () => {
  const first = renderHook(() => useLocalStorage('shared', 1));
  const second = renderHook(() => useLocalStorage('shared', 1));
  act(() => first.result.current[1](2));
  expect(second.result.current[0]).toBe(2);
});

it('follows other tabs', () => {
  const { result } = renderHook(() => useLocalStorage('tab', 'a'));
  act(() => {
    localStorage.setItem('tab', '"b"');
    window.dispatchEvent(new StorageEvent('storage', { key: 'tab' }));
  });
  expect(result.current[0]).toBe('b');
});

it('reads the new key when the key changes', () => {
  localStorage.setItem('one', '1');
  localStorage.setItem('two', '2');
  const { result, rerender } = renderHook(({ name }) => useLocalStorage(name, 0), {
    initialProps: { name: 'one' },
  });
  rerender({ name: 'two' });
  expect(result.current[0]).toBe(2);
});

it('keeps the same object between renders', () => {
  const { result, rerender } = renderHook(() => useLocalStorage('object', { a: 1 }));
  const before = result.current[0];
  rerender();
  expect(result.current[0]).toBe(before);
});

it('applies several updates in a row', () => {
  const { result } = renderHook(() => useLocalStorage('count', 0));
  act(() => {
    result.current[1]((n) => n + 1);
    result.current[1]((n) => n + 1);
  });
  expect(result.current[0]).toBe(2);
});

it('keeps working when the browser refuses to store', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('QuotaExceededError');
  });
  const { result } = renderHook(() => useLocalStorage('full', 'old'));
  act(() => result.current[1]('new'));
  expect(result.current[0]).toBe('new');
  act(() => result.current[2]());
  expect(result.current[0]).toBe('old');
});

it('renders the default on the server', () => {
  localStorage.setItem('ssr', '"stored"');
  function Value() {
    return <p>{useLocalStorage('ssr', 'default')[0]}</p>;
  }
  expect(renderToString(<Value />)).toBe('<p>default</p>');
});
