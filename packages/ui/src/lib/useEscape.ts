import { useEffect, useRef } from 'react';

type Layer = { onEscape: () => void };

/** The open layers, the last one opened at the end. */
const layers: Layer[] = [];

function onKeyDown(event: KeyboardEvent) {
  // Composing text, such as Japanese, uses Escape itself.
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
  const layer = layers.at(-1);
  if (!layer) return;
  // Headless UI dialogs listen on the window, and must not close as well.
  event.preventDefault();
  event.stopPropagation();
  layer.onEscape();
}

/** Calls `onEscape` when Escape is pressed and no layer was opened on top of this one. */
export function useEscape(open: boolean, onEscape: () => void): void {
  const latest = useRef(onEscape);
  useEffect(() => {
    latest.current = onEscape;
  });
  useEffect(() => {
    if (!open) return undefined;
    const layer: Layer = { onEscape: () => latest.current() };
    if (layers.length === 0) document.addEventListener('keydown', onKeyDown);
    layers.push(layer);
    return () => {
      layers.splice(layers.indexOf(layer), 1);
      if (layers.length === 0) document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
}
